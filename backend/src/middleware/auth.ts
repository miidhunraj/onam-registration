import { Request, Response, NextFunction } from "express";
import { readSession, getAdminById } from "../auth/authService";
import { env } from "../config/env";
import { Role } from "../types/domain";

export interface AuthedRequest extends Request {
  admin?: { adminId: string; name: string; email: string; role: Role };
}

/**
 * Populates req.admin if a valid session cookie is present. Does not reject
 * the request — use requireAuth/requireRole for that. Kept separate so
 * public routes can optionally know "is someone logged in" without forcing it.
 */
export async function attachAdmin(req: AuthedRequest, _res: Response, next: NextFunction) {
  const sessionId = req.cookies?.[env.COOKIE_NAME];
  const session = readSession(sessionId);
  if (session) {
    const admin = await getAdminById(session.adminId);
    if (admin && admin.active) {
      req.admin = { adminId: admin.adminId, name: admin.name, email: admin.email, role: admin.role };
    }
  }
  next();
}

export function requireAuth(req: AuthedRequest, res: Response, next: NextFunction) {
  if (!req.admin) {
    return res.status(401).json({ error: "Authentication required." });
  }
  next();
}

/**
 * requireRole("ADMIN", "SUPER_ADMIN") allows either role.
 * requireRole("SUPER_ADMIN") allows only SUPER_ADMIN.
 * This is the ONLY place role checks happen — never trust frontend state.
 */
export function requireRole(...roles: Role[]) {
  return (req: AuthedRequest, res: Response, next: NextFunction) => {
    if (!req.admin) {
      return res.status(401).json({ error: "Authentication required." });
    }
    if (!roles.includes(req.admin.role)) {
      return res.status(403).json({ error: "You are not authorized to perform this action." });
    }
    next();
  };
}
