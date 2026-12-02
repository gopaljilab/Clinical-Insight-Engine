import passport from "passport";
import { Strategy as OAuth2Strategy } from "passport-oauth2";
import { Router, type Request, type Response } from "express";
import crypto from "crypto";
import bcrypt from "bcrypt";
import { eq } from "drizzle-orm";
import { users } from "@shared/schema";
import { getDb } from "../db";
import { logger } from "../logger";

const OAUTH2_AUTH_URL = process.env.OAUTH2_AUTH_URL;
const OAUTH2_TOKEN_URL = process.env.OAUTH2_TOKEN_URL;
const OAUTH2_CLIENT_ID = process.env.OAUTH2_CLIENT_ID;
const OAUTH2_CLIENT_SECRET = process.env.OAUTH2_CLIENT_SECRET;
const OAUTH2_CALLBACK_URL = process.env.OAUTH2_CALLBACK_URL;

if (
  OAUTH2_AUTH_URL &&
  OAUTH2_TOKEN_URL &&
  OAUTH2_CLIENT_ID &&
  OAUTH2_CLIENT_SECRET &&
  OAUTH2_CALLBACK_URL
) {
  passport.use(
    new OAuth2Strategy(
      {
        authorizationURL: OAUTH2_AUTH_URL,
        tokenURL: OAUTH2_TOKEN_URL,
        clientID: OAUTH2_CLIENT_ID,
        clientSecret: OAUTH2_CLIENT_SECRET,
        callbackURL: OAUTH2_CALLBACK_URL,
      },
      (_accessToken: string, _refreshToken: string, _profile: any, cb: any) => {
        // OAuth2 user lookup is not yet implemented.
        // Do NOT replace this with a hardcoded identity — every OAuth2 user would
        // share the same account and see all other users' patient records.
        // Implement a real DB lookup (e.g. by profile.emails[0].value) before enabling.
        return (cb as any)(new Error("OAuth2 authentication is not yet configured for this application."));
      },
    ),
  );
}

const GOOGLE_AUTH_URL = "https://accounts.google.com/o/oauth2/v2/auth";
const GOOGLE_TOKEN_URL = "https://oauth2.googleapis.com/token";
const GOOGLE_USERINFO_URL = "https://www.googleapis.com/oauth2/v2/userinfo";

function getGoogleCredentials() {
  const clientId = process.env.GOOGLE_CLIENT_ID?.trim();
  const clientSecret = process.env.GOOGLE_CLIENT_SECRET?.trim();
  return clientId && clientSecret ? { clientId, clientSecret } : null;
}

function getAppOrigin(req: Request): string {
  const configured = process.env.APP_URL?.trim().replace(/\/+$/, "");
  if (configured) {
    return configured;
  }
  return `${req.protocol}://${req.get("host")}`;
}

function getAllowedProxyOrigins(): string[] {
  const origins = new Set<string>();
  const appUrl = process.env.APP_URL?.trim();
  if (appUrl) {
    origins.add(appUrl.replace(/\/+$/, ""));
  }
  const corsOrigins = process.env.CORS_ORIGINS?.split(",") ?? [];
  for (const origin of corsOrigins) {
    const trimmed = origin.trim().replace(/\/+$/, "");
    if (trimmed) {
      origins.add(trimmed);
    }
  }
  return Array.from(origins);
}

function getGoogleRedirectUri(req: Request): string {
  const explicit = process.env.GOOGLE_REDIRECT_URI?.trim();
  if (explicit) {
    return explicit;
  }

  const forwardedHost = req.get("x-forwarded-host")?.split(",")[0]?.trim();
  if (forwardedHost) {
    const forwardedProto =
      req.get("x-forwarded-proto")?.split(",")[0]?.trim() || req.protocol || "https";
    const candidateOrigin = `${forwardedProto}://${forwardedHost}`;
    if (getAllowedProxyOrigins().includes(candidateOrigin)) {
      return `${candidateOrigin}/api/auth/oauth2/google/callback`;
    }
  }

  return `${req.protocol}://${req.get("host")}/api/auth/oauth2/google/callback`;
}

/**
 * Generates a cryptographically random state string for CSRF protection.
 */
function generateState(): string {
  return crypto.randomBytes(32).toString("hex");
}

/**
 * Exchanges an authorization code for access and ID tokens from Google.
 */
async function exchangeCodeForTokens(
  code: string,
  redirectUri: string,
  clientId: string,
  clientSecret: string,
) {
  const body = new URLSearchParams({
    grant_type: "authorization_code",
    code,
    redirect_uri: redirectUri,
    client_id: clientId,
    client_secret: clientSecret,
  });

  const response = await fetch(GOOGLE_TOKEN_URL, {
    method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded" },
    body,
  });

  if (!response.ok) {
    const text = await response.text();
    throw new Error(`Token exchange failed: ${response.status} — ${text}`);
  }

  return response.json() as Promise<{
    access_token: string;
    refresh_token?: string;
    id_token?: string;
    expires_in: number;
    token_type: string;
  }>;
}

/**
 * Fetches the user's Google profile using the access token.
 */
async function fetchGoogleUserProfile(accessToken: string) {
  const response = await fetch(GOOGLE_USERINFO_URL, {
    headers: { Authorization: `Bearer ${accessToken}` },
  });

  if (!response.ok) {
    const text = await response.text();
    throw new Error(`Profile fetch failed: ${response.status} — ${text}`);
  }

  return response.json() as Promise<{
    id: string;
    email: string;
    verified_email: boolean;
    name: string;
    picture?: string;
  }>;
}

/**
 * Creates or updates a local user record based on Google profile data.
 * Returns the user object suitable for session establishment.
 */
async function upsertLocalUser(profile: {
  id: string;
  email: string;
  verified_email: boolean;
  name: string;
}) {
  const db = getDb();
  const normalizedEmail = profile.email.trim().toLowerCase();
  const [existingUser] = await db
    .select()
    .from(users)
    .where(eq(users.email, normalizedEmail))
    .limit(1);

  if (existingUser) {
    if (existingUser.isActive === false) {
      throw Object.assign(new Error("Account has been deactivated."), { statusCode: 403 });
    }
    if (!existingUser.emailVerified && profile.verified_email) {
      const [verifiedUser] = await db
        .update(users)
        .set({
          emailVerified: true,
          emailVerifiedAt: new Date(),
          updatedAt: new Date(),
        })
        .where(eq(users.id, existingUser.id))
        .returning();
      return verifiedUser ?? { ...existingUser, emailVerified: true };
    }
    return existingUser;
  }

  // Generate a random placeholder for medical license and password hash.
  // These are required by the schema but irrelevant for OAuth-only users.
  const randomPassword = crypto.randomBytes(32).toString("hex");
  const passwordHash = await bcrypt.hash(randomPassword, 12);
  const placeholderLicense = `OAUTH-PLACEHOLDER-${crypto.randomUUID()}`;

  const [newUser] = await db
    .insert(users)
    .values({
      fullName: profile.name?.trim() || normalizedEmail.split("@")[0],
      email: normalizedEmail,
      medicalLicenseNumber: placeholderLicense,
      passwordHash,
      emailVerified: true,
      emailVerifiedAt: new Date(),
      role: "provider",
    })
    .returning();

  return newUser;
}

/**
 * Creates an Express router for Google OAuth2 authentication.
 */
export function createOAuth2Router(): Router {
  const router = Router();

  /**
   * GET /api/auth/oauth2/google
   * Redirects the user to the Google consent screen.
   */
  router.get("/google", (req: Request, res: Response) => {
    const creds = getGoogleCredentials();
    if (!creds) {
      return res.status(503).json({
        error: "Google OAuth is not configured on this server.",
      });
    }

    const state = generateState();
    req.session.oauthState = {
      value: state,
      createdAt: Date.now(),
    };

    const redirectUri = getGoogleRedirectUri(req);
    const params = new URLSearchParams({
      client_id: creds.clientId,
      redirect_uri: redirectUri,
      response_type: "code",
      scope: "openid email profile",
      state,
    });

    req.session.save((saveErr) => {
      if (saveErr) {
        logger.error({ err: saveErr }, "Failed to save OAuth state to session");
        return res.status(500).json({ message: "Failed to initiate Google authentication." });
      }
      return res.redirect(`${GOOGLE_AUTH_URL}?${params.toString()}`);
    });
  });

  /**
   * GET /api/auth/oauth2/google/callback
   * Validates the state param, exchanges code for tokens, upserts the user,
   * establishes a session, records the login audit, and redirects to the app.
   */
  router.get("/google/callback", async (req: Request, res: Response) => {
    const creds = getGoogleCredentials();
    if (!creds) {
      return res.status(503).json({
        error: "Google OAuth is not configured on this server.",
      });
    }

    if (req.query.error) {
      const appOrigin = getAppOrigin(req);
      return res.redirect(
        `${appOrigin}/login?error=${encodeURIComponent(String(req.query.error))}`,
      );
    }

    const { code, state } = req.query;

    // State CSRF validation
    const storedState = req.session?.oauthState;
    if (!storedState || storedState.value !== (state as string)) {
      return res
        .status(403)
        .json({ message: "Invalid or missing OAuth state parameter." });
    }
    // Clean up state after single use
    delete req.session.oauthState;
    // Validate state TTL (10 minutes)
    if (Date.now() - storedState.createdAt > 10 * 60 * 1000) {
      return res.status(403).json({ message: "OAuth state has expired." });
    }

    if (!code || typeof code !== "string") {
      return res
        .status(400)
        .json({ message: "Missing authorization code from Google." });
    }

    const redirectUri = getGoogleRedirectUri(req);
    const appOrigin = getAppOrigin(req);

    try {
      // 1. Exchange authorization code for tokens
      const tokenData = await exchangeCodeForTokens(
        code,
        redirectUri,
        creds.clientId,
        creds.clientSecret,
      );
      const accessToken = tokenData.access_token;

      // 2. Fetch user profile from Google
      const profile = await fetchGoogleUserProfile(accessToken);

      if (!profile.verified_email) {
        return res.status(403).json({
          message: "Google email is not verified.",
        });
      }

      // 3. Find or create local user
      const user = await upsertLocalUser(profile);

      // 4. Establish session
      req.session.regenerate((err) => {
        if (err) {
          return res.status(500).json({ message: "Failed to establish session." });
        }

        const isVerified = Boolean(user.emailVerified);
        req.session.user = {
          id: user.id,
          email: user.email,
          name: user.fullName,
          role: user.role ?? "provider",
          emailVerified: isVerified,
          verified: isVerified,
        };

        req.session.save((saveErr) => {
          if (saveErr) {
            return res.status(500).json({ message: "Failed to save session." });
          }

          // Record login audit (best-effort)
          import("../storage")
            .then(({ storage }) =>
              storage.recordLoginAudit({
                userId: user.id,
                ipAddress: req.ip,
                userAgent: req.headers["user-agent"],
                loginStatus: "oauth_google",
              }),
            )
            .catch((auditErr) => {
              logger.warn({ err: auditErr }, "Failed to record Google OAuth login audit");
            });

          return res.redirect(`${appOrigin}/dashboard`);
        });
      });
    } catch (err: any) {
      if (err?.statusCode === 403) {
        return res.status(403).json({ message: err.message });
      }
      logger.error({ err }, "OAuth callback error");
      return res.status(500).json({
        message: "OAuth2 authentication failed. Please try again.",
      });
    }
  });

  return router;
}
