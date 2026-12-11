import type { Request, Response, NextFunction } from "express";
import { withRlsTransaction } from "../db-rls";

const rollbackResponse = Symbol("roll back request transaction");

export async function rlsContextMiddleware(req: Request, res: Response, next: NextFunction) {
  const user = req.jwtUser ?? req.session?.user;
  if (!user) return next();
  res.setHeader("Cache-Control", "private, no-store");

  const identity = {
    userId: "sub" in user ? user.sub : user.id,
    email: user.email,
    role: user.role ?? "PROVIDER",
  };
  const end = res.end;
  let sendResponse: (() => void) | undefined;
  let onClose: (() => void) | undefined;

  try {
    await withRlsTransaction(identity, () => new Promise<void>((resolve, reject) => {
      if (res.destroyed) {
        reject(rollbackResponse);
        return;
      }

      // Commit before sending a successful response. A failed or abandoned
      // request rolls back before the connection returns to the pool.
      onClose = () => reject(rollbackResponse);
      res.once("close", onClose);
      res.end = ((...args: Parameters<Response["end"]>) => {
        if (!sendResponse) {
          sendResponse = () => { Reflect.apply(end, res, args); };
          if (res.statusCode >= 400) reject(rollbackResponse);
          else resolve();
        }
        return res;
      }) as Response["end"];

      next();
    }));
  } catch (error) {
    if (error !== rollbackResponse) {
      res.end = end;
      if (!res.destroyed) {
        if (res.headersSent) res.destroy();
        else {
          // The route may already have prepared headers for its success body.
          res.removeHeader("Content-Length");
          res.removeHeader("Content-Type");
          res.removeHeader("ETag");
          next(error);
        }
      }
      return;
    }
  } finally {
    res.end = end;
    if (onClose) res.off("close", onClose);
  }

  if (!res.destroyed) sendResponse?.();
}
