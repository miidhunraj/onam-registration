import { Router } from "express";
import {
  asyncHandler,
  AppError,
} from "../middleware/errorHandler";
import {
  authenticateAdmin,
  createSession,
  destroySession,
} from "../auth/authService";
import { loginSchema } from "../validators/schemas";
import { env } from "../config/env";
import {
  AuthedRequest,
  attachAdmin,
  requireAuth,
} from "../middleware/auth";
import { recordAudit } from "../services/auditService";

const router = Router();

router.post(
  "/login",
  asyncHandler(async (req, res) => {
    const { email, password } =
      loginSchema.parse(req.body);

    const result = await authenticateAdmin(
      email,
      password
    );

    if ("error" in result) {
      throw new AppError(
        result.error,
        401
      );
    }

    const sessionId = await createSession(
      result.admin
    );

    res.cookie(
      env.COOKIE_NAME,
      sessionId,
      {
        httpOnly: true,
        secure: env.COOKIE_SECURE,
        sameSite: "lax",
        maxAge: 12 * 60 * 60 * 1000,
      }
    );

    await recordAudit({
      adminId: result.admin.adminId,
      role: result.admin.role,
      action: "ADMIN_LOGIN",
      entityType: "ADMIN",
      entityId: result.admin.adminId,
    });

    res.json({
      admin: {
        adminId: result.admin.adminId,
        name: result.admin.name,
        email: result.admin.email,
        role: result.admin.role,
      },
    });
  })
);

router.post(
  "/logout",
  attachAdmin,
  asyncHandler(
    async (
      req: AuthedRequest,
      res
    ) => {
      const sessionId =
        req.cookies?.[env.COOKIE_NAME];

      if (sessionId) {
        await destroySession(sessionId);
      }

      res.clearCookie(env.COOKIE_NAME);

      res.json({
        ok: true,
      });
    }
  )
);

router.get(
  "/me",
  attachAdmin,
  requireAuth,
  asyncHandler(
    async (
      req: AuthedRequest,
      res
    ) => {
      res.json({
        admin: req.admin,
      });
    }
  )
);

export default router;