import { NextFunction, Request, Response } from "express";
import { readSession, getAdminById } from "../auth/authService";
import { Role } from "../types/domain";
import { AppError } from "./errorHandler";
import { env } from "../config/env";

export interface AuthedRequest extends Request {
  admin?: {
    adminId: string;
    name: string;
    email: string;
    role: Role;
  };
}

/**
 * Populates req.admin if a valid session cookie is present.
 * Does not reject unauthenticated requests by itself.
 */
export async function attachAdmin(
  req: AuthedRequest,
  _res: Response,
  next: NextFunction
) {
  try {
    const sessionId = req.cookies?.[env.COOKIE_NAME];

    if (!sessionId) {
      return next();
    }

    const session = await readSession(sessionId);

    if (!session) {
      return next();
    }

    const admin = await getAdminById(session.adminId);

    if (admin && admin.active) {
      req.admin = {
        adminId: admin.adminId,
        name: admin.name,
        email: admin.email,
        role: admin.role,
      };
    }

    return next();
  } catch (error) {
    return next(error);
  }
}

export function requireAuth(
  req: AuthedRequest,
  _res: Response,
  next: NextFunction
) {
  if (!req.admin) {
    return next(new AppError("Authentication required.", 401));
  }

  return next();
}

/**
 * requireRole("ADMIN", "SUPER_ADMIN") allows either role.
 * requireRole("SUPER_ADMIN") allows only SUPER_ADMIN.
 */
export function requireRole(...roles: Role[]) {
  return (
    req: AuthedRequest,
    _res: Response,
    next: NextFunction
  ) => {
    if (!req.admin) {
      return next(new AppError("Authentication required.", 401));
    }

    if (!roles.includes(req.admin.role)) {
      return next(new AppError("Insufficient permissions.", 403));
    }

    return next();
  };
}