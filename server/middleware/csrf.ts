import crypto from "crypto";
import { Request, Response, NextFunction } from "express";
import { secureSessionCookie } from "../config/sessionCookie";

const CSRF_COOKIE = "csrf-token";
const CSRF_HEADER = "x-csrf-token";

export function setCsrfToken(req: Request, res: Response): void {
  const token = crypto.randomBytes(32).toString("hex");
  res.cookie(CSRF_COOKIE, token, {
    httpOnly: false,
    secure: secureSessionCookie(),
    sameSite: "strict",
    maxAge: 24 * 60 * 60 * 1000,
  });
  res.locals.csrfToken = token;
}

export function requireCsrfToken(req: Request, res: Response, next: NextFunction): void {
  if (req.headers["x-api-key"]) {
    return next();
  }
  return requireSessionCsrfToken(req, res, next);
}

export function requireSessionCsrfToken(req: Request, res: Response, next: NextFunction): void {
  if (["GET", "HEAD", "OPTIONS"].includes(req.method)) {
    return next();
  }

  const cookieToken = req.cookies?.[CSRF_COOKIE];
  const headerToken = req.headers[CSRF_HEADER];

  if (typeof cookieToken !== "string" || typeof headerToken !== "string" || !cookieToken || !headerToken) {
    res.status(403).json({
      message: "CSRF token missing. Reload the page and try again.",
    });
    return;
  }

  const cookieBytes = Buffer.from(cookieToken);
  const headerBytes = Buffer.from(headerToken);
  if (cookieBytes.length !== headerBytes.length || !crypto.timingSafeEqual(cookieBytes, headerBytes)) {
    res.status(403).json({
      message: "CSRF token mismatch. Possible cross-site request forgery.",
    });
    return;
  }

  next();
}
