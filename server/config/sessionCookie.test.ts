import express from "express";
import session from "express-session";
import request from "supertest";
import { describe, expect, it } from "vitest";
import {
  resolveTrustProxyHops,
  shouldTrustSessionProxy,
  shouldUseSecureSessionCookie,
} from "./sessionCookie";

describe("session cookie security", () => {
  it("keeps cookies secure in production by default", () => {
    expect(shouldUseSecureSessionCookie({ nodeEnv: "production", appUrl: "https://app.example" })).toBe(true);
  });

  it("allows the explicit insecure-cookie override only for loopback HTTP", () => {
    expect(shouldUseSecureSessionCookie({
      nodeEnv: "production",
      secureOverride: "false",
      appUrl: "http://localhost:5001",
    })).toBe(false);
  });

  it("ignores the insecure-cookie override for non-loopback production origins", () => {
    expect(shouldUseSecureSessionCookie({
      nodeEnv: "production",
      secureOverride: "false",
      appUrl: "http://app.example",
    })).toBe(true);
  });

  it("does not mark development cookies secure", () => {
    expect(shouldUseSecureSessionCookie({ nodeEnv: "development", appUrl: "https://app.example" })).toBe(false);
  });
});

describe("proxy trust resolution", () => {
  it("defaults to 1 hop on Render or Vercel when TRUST_PROXY_HOPS is unset", () => {
    expect(resolveTrustProxyHops({ RENDER: "true" })).toBe(1);
    expect(resolveTrustProxyHops({ RENDER_SERVICE_ID: "srv-123" })).toBe(1);
    expect(resolveTrustProxyHops({ VERCEL: "1" })).toBe(1);
    expect(resolveTrustProxyHops({})).toBe(0);
  });

  it("honors explicit TRUST_PROXY_HOPS and validates integers", () => {
    expect(resolveTrustProxyHops({ RENDER: "true", TRUST_PROXY_HOPS: "2" })).toBe(2);
    expect(() => resolveTrustProxyHops({ TRUST_PROXY_HOPS: "abc" })).toThrow();
  });

  it("trusts X-Forwarded-Proto in production so express-session emits secure cookies behind proxies", async () => {
    expect(shouldTrustSessionProxy({ nodeEnv: "production", trustProxyHops: 0 })).toBe(true);
    expect(shouldTrustSessionProxy({ nodeEnv: "development", trustProxyHops: 0 })).toBe(false);

    const app = express();
    app.set("trust proxy", 0);
    app.use(
      session({
        secret: "test-secret",
        resave: false,
        saveUninitialized: false,
        proxy: shouldTrustSessionProxy({ nodeEnv: "production", trustProxyHops: 0 }),
        cookie: {
          httpOnly: true,
          secure: true,
          sameSite: "lax",
        },
      }),
    );
    app.post("/login", (req, res) => {
      (req.session as any).user = { id: "u1" };
      req.session.save(() => res.json({ ok: true }));
    });
    app.get("/me", (req, res) => {
      res.json({ user: (req.session as any).user ?? null });
    });

    const loginRes = await request(app)
      .post("/login")
      .set("X-Forwarded-Proto", "https");
    const cookies = loginRes.headers["set-cookie"];
    expect(cookies).toBeDefined();
    expect(cookies[0]).toContain("connect.sid=");
    expect(cookies[0]).toContain("Secure");

    const meRes = await request(app)
      .get("/me")
      .set("X-Forwarded-Proto", "https")
      .set("Cookie", cookies[0].split(";")[0]);
    expect(meRes.body).toEqual({ user: { id: "u1" } });
  });
});
