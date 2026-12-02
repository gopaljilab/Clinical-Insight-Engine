import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";
import express from "express";
import session from "express-session";
import request from "supertest";

const mockDb = {
  select: vi.fn(),
  insert: vi.fn(),
  update: vi.fn(),
};

vi.mock("../db", () => ({
  getDb: () => mockDb,
  getPool: vi.fn(),
  verifyDatabaseConnection: vi.fn(),
  closePool: vi.fn(),
}));

vi.mock("../storage", () => ({
  storage: {
    recordLoginAudit: vi.fn().mockResolvedValue(undefined),
  },
}));

vi.mock("../email", () => ({
  sendVerificationEmail: vi.fn().mockResolvedValue(true),
  sendPasswordResetEmail: vi.fn().mockResolvedValue(true),
}));

vi.mock("express-rate-limit", () => {
  const rateLimit = () => (_req: any, _res: any, next: any) => next();
  return { rateLimit, ipKeyGenerator: (ip: string) => ip, default: rateLimit };
});

import { createAuthRouter } from "../auth";

function createTestApp() {
  const app = express();
  app.use(express.json());
  app.use(
    session({
      secret: "oauth2-test-secret",
      resave: false,
      saveUninitialized: false,
    }),
  );
  app.use("/api/auth", createAuthRouter());
  return app;
}

describe("Google OAuth2 routes mounted under /api/auth/oauth2", () => {
  const originalEnv = { ...process.env };

  beforeEach(() => {
    vi.clearAllMocks();
    process.env.GOOGLE_CLIENT_ID = "test-google-client-id";
    process.env.GOOGLE_CLIENT_SECRET = "test-google-client-secret";
    process.env.APP_URL = "http://localhost:5001";
  });

  afterEach(() => {
    process.env = { ...originalEnv };
    vi.unstubAllGlobals();
  });

  it("returns 503 when Google OAuth credentials are not configured", async () => {
    delete process.env.GOOGLE_CLIENT_ID;
    delete process.env.GOOGLE_CLIENT_SECRET;

    const app = createTestApp();
    const res = await request(app).get("/api/auth/oauth2/google");

    expect(res.status).toBe(503);
    expect(res.body.error).toContain("Google OAuth is not configured");
  });

  it("redirects GET /api/auth/oauth2/google to Google consent screen with state and callback URI", async () => {
    const app = createTestApp();
    const res = await request(app)
      .get("/api/auth/oauth2/google")
      .set("Host", "localhost:5001");

    expect(res.status).toBe(302);
    const location = new URL(res.headers.location);
    expect(location.origin + location.pathname).toBe("https://accounts.google.com/o/oauth2/v2/auth");
    expect(location.searchParams.get("client_id")).toBe("test-google-client-id");
    expect(location.searchParams.get("redirect_uri")).toBe("http://localhost:5001/api/auth/oauth2/google/callback");
    expect(location.searchParams.get("response_type")).toBe("code");
    expect(location.searchParams.get("scope")).toBe("openid email profile");
    expect(location.searchParams.get("state")).toMatch(/^[0-9a-f]{64}$/);
    expect(res.headers["set-cookie"]).toBeDefined();
  });

  it("rejects GET /api/auth/oauth2/google/callback with 403 when state is missing or mismatched", async () => {
    const app = createTestApp();
    const res = await request(app).get("/api/auth/oauth2/google/callback?code=abc&state=invalid");

    expect(res.status).toBe(403);
    expect(res.body.message).toContain("Invalid or missing OAuth state");
  });

  it("redirects to /login?error=access_denied when Google returns an OAuth error", async () => {
    const app = createTestApp();
    const res = await request(app).get("/api/auth/oauth2/google/callback?error=access_denied");

    expect(res.status).toBe(302);
    expect(res.headers.location).toBe("http://localhost:5001/login?error=access_denied");
  });

  it("exchanges code, verifies existing unverified user, establishes session, and redirects to /dashboard", async () => {
    const mockUser = {
      id: "user-oauth-1",
      email: "clinician@example.com",
      fullName: "Dr. Jane Doe",
      role: "DOCTOR",
      isActive: true,
      emailVerified: false,
    };
    const verifiedUser = { ...mockUser, emailVerified: true };

    mockDb.select.mockReturnValue({
      from: () => ({
        where: () => ({
          limit: vi.fn().mockResolvedValue([mockUser]),
        }),
      }),
    });
    mockDb.update.mockReturnValue({
      set: () => ({
        where: () => ({
          returning: vi.fn().mockResolvedValue([verifiedUser]),
        }),
      }),
    });

    const fetchMock = vi.fn(async (url: string | URL) => {
      const target = String(url);
      if (target.includes("oauth2.googleapis.com/token")) {
        return new Response(
          JSON.stringify({ access_token: "google-access-token", expires_in: 3600, token_type: "Bearer" }),
          { status: 200, headers: { "Content-Type": "application/json" } },
        );
      }
      if (target.includes("googleapis.com/oauth2/v2/userinfo")) {
        return new Response(
          JSON.stringify({
            id: "google-sub-1",
            email: "Clinician@Example.com",
            verified_email: true,
            name: "Dr. Jane Doe",
          }),
          { status: 200, headers: { "Content-Type": "application/json" } },
        );
      }
      throw new Error(`Unexpected fetch URL: ${target}`);
    });
    vi.stubGlobal("fetch", fetchMock);

    const app = createTestApp();
    const agent = request.agent(app);

    const startRes = await agent
      .get("/api/auth/oauth2/google")
      .set("Host", "localhost:5001");
    expect(startRes.status).toBe(302);
    const state = new URL(startRes.headers.location).searchParams.get("state");
    expect(state).toBeTruthy();

    const callbackRes = await agent
      .get(`/api/auth/oauth2/google/callback?code=auth-code-123&state=${state}`)
      .set("Host", "localhost:5001");

    expect(callbackRes.status).toBe(302);
    expect(callbackRes.headers.location).toBe("http://localhost:5001/dashboard");

    const meRes = await agent.get("/api/auth/me");
    expect(meRes.status).toBe(200);
    expect(meRes.body.user).toMatchObject({
      id: "user-oauth-1",
      email: "clinician@example.com",
      name: "Dr. Jane Doe",
      emailVerified: true,
    });
  });

  it("rejects deactivated accounts with 403", async () => {
    mockDb.select.mockReturnValue({
      from: () => ({
        where: () => ({
          limit: vi.fn().mockResolvedValue([
            {
              id: "user-disabled",
              email: "disabled@example.com",
              fullName: "Disabled User",
              role: "DOCTOR",
              isActive: false,
              emailVerified: true,
            },
          ]),
        }),
      }),
    });

    vi.stubGlobal(
      "fetch",
      vi.fn(async (url: string | URL) => {
        const target = String(url);
        if (target.includes("oauth2.googleapis.com/token")) {
          return new Response(
            JSON.stringify({ access_token: "token", expires_in: 3600, token_type: "Bearer" }),
            { status: 200, headers: { "Content-Type": "application/json" } },
          );
        }
        return new Response(
          JSON.stringify({
            id: "g-disabled",
            email: "disabled@example.com",
            verified_email: true,
            name: "Disabled User",
          }),
          { status: 200, headers: { "Content-Type": "application/json" } },
        );
      }),
    );

    const app = createTestApp();
    const agent = request.agent(app);

    const startRes = await agent.get("/api/auth/oauth2/google").set("Host", "localhost:5001");
    const state = new URL(startRes.headers.location).searchParams.get("state");

    const callbackRes = await agent
      .get(`/api/auth/oauth2/google/callback?code=auth-code-123&state=${state}`)
      .set("Host", "localhost:5001");

    expect(callbackRes.status).toBe(403);
    expect(callbackRes.body.message).toContain("deactivated");
  });

  it("uses trusted x-forwarded-host matching APP_URL for redirect_uri behind Vercel proxy", async () => {
    process.env.APP_URL = "https://clinical-insight-engine.vercel.app";

    const app = createTestApp();
    const res = await request(app)
      .get("/api/auth/oauth2/google")
      .set("Host", "clinical-insight-engine.onrender.com")
      .set("X-Forwarded-Host", "clinical-insight-engine.vercel.app")
      .set("X-Forwarded-Proto", "https");

    expect(res.status).toBe(302);
    const location = new URL(res.headers.location);
    expect(location.searchParams.get("redirect_uri")).toBe(
      "https://clinical-insight-engine.vercel.app/api/auth/oauth2/google/callback",
    );
  });

  it("ignores untrusted x-forwarded-host not listed in APP_URL or CORS_ORIGINS", async () => {
    process.env.APP_URL = "https://clinical-insight-engine.vercel.app";
    process.env.CORS_ORIGINS = "https://clinical-insight-engine.vercel.app";

    const app = createTestApp();
    const res = await request(app)
      .get("/api/auth/oauth2/google")
      .set("Host", "clinical-insight-engine.onrender.com")
      .set("X-Forwarded-Host", "evil.example.com")
      .set("X-Forwarded-Proto", "https");

    expect(res.status).toBe(302);
    const location = new URL(res.headers.location);
    expect(location.searchParams.get("redirect_uri")).toBe(
      "http://clinical-insight-engine.onrender.com/api/auth/oauth2/google/callback",
    );
  });
});
