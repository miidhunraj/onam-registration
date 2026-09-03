import { Tables } from "../repositories/tables";
import { AdminRecord, Role } from "../types/domain";
import { AppError } from "../middleware/errorHandler";
import { generateId } from "../utils/crypto";
import { hashPassword } from "../auth/authService";
import { recordAudit } from "./auditService";
import crypto from "crypto";

export async function listAdmins(): Promise<Omit<AdminRecord, "passwordHash">[]> {
  const rows = await Tables.admins.list();
  return rows.map(({ passwordHash, ...rest }) => rest);
}

export async function createAdmin(
  input: { name: string; email: string; role: Role; password?: string },
  actor: { adminId: string; role: string }
): Promise<{ admin: Omit<AdminRecord, "passwordHash">; temporaryPassword: string }> {
  const existing = await Tables.admins.findOne((a) => a.email.toLowerCase() === input.email.toLowerCase());
  if (existing) throw new AppError("An account with this email already exists.", 409);

  const temporaryPassword = input.password ?? crypto.randomBytes(9).toString("base64url");
  const now = new Date().toISOString();
  const admin: AdminRecord = {
    adminId: generateId("adm"),
    name: input.name,
    email: input.email,
    passwordHash: await hashPassword(temporaryPassword),
    role: input.role,
    active: true,
    createdAt: now,
    updatedAt: now,
  };
  await Tables.admins.insert(admin);
  await recordAudit({
    adminId: actor.adminId,
    role: actor.role,
    action: "ADMIN_CREATED",
    entityType: "ADMIN",
    entityId: admin.adminId,
    newValue: { name: admin.name, email: admin.email, role: admin.role },
  });
  const { passwordHash, ...safe } = admin;
  return { admin: safe, temporaryPassword };
}

export async function setAdminActive(
  adminId: string,
  active: boolean,
  actor: { adminId: string; role: string }
): Promise<Omit<AdminRecord, "passwordHash">> {
  const updated = await Tables.admins.update((a) => a.adminId === adminId, {
    active,
    updatedAt: new Date().toISOString(),
  });
  if (!updated) throw new AppError("Admin not found.", 404);
  await recordAudit({
    adminId: actor.adminId,
    role: actor.role,
    action: active ? "ADMIN_ENABLED" : "ADMIN_DISABLED",
    entityType: "ADMIN",
    entityId: adminId,
    newValue: { active },
  });
  const { passwordHash, ...safe } = updated;
  return safe;
}

export async function updateAdminProfile(
  adminId: string,
  patch: { name?: string; email?: string },
  actor: { adminId: string; role: string }
): Promise<Omit<AdminRecord, "passwordHash">> {
  const updated = await Tables.admins.update((a) => a.adminId === adminId, {
    ...patch,
    updatedAt: new Date().toISOString(),
  });
  if (!updated) throw new AppError("Admin not found.", 404);
  await recordAudit({
    adminId: actor.adminId,
    role: actor.role,
    action: "ADMIN_UPDATED",
    entityType: "ADMIN",
    entityId: adminId,
    newValue: patch,
  });
  const { passwordHash, ...safe } = updated;
  return safe;
}

export async function resetAdminPassword(
  adminId: string,
  actor: { adminId: string; role: string }
): Promise<{ temporaryPassword: string }> {
  const temporaryPassword = crypto.randomBytes(9).toString("base64url");
  const updated = await Tables.admins.update((a) => a.adminId === adminId, {
    passwordHash: await hashPassword(temporaryPassword),
    updatedAt: new Date().toISOString(),
  });
  if (!updated) throw new AppError("Admin not found.", 404);
  await recordAudit({
    adminId: actor.adminId,
    role: actor.role,
    action: "ADMIN_PASSWORD_RESET",
    entityType: "ADMIN",
    entityId: adminId,
  });
  return { temporaryPassword };
}
