import argon2 from "argon2";
import crypto from "crypto";
import { Tables } from "../repositories/tables";
import { AdminRecord, Role } from "../types/domain";

// In-process session store (sessionId -> adminId + expiry). This is fine for
// a single-process deployment (see DEPLOYMENT.md). If horizontally scaling,
// replace with a shared store (e.g. Redis) — the interface below is the
// only thing that would need to change.
interface Session {
  adminId: string;
  role: Role;
  expiresAt: number;
}
const sessions = new Map<string, Session>();

const SESSION_TTL_MS = 12 * 60 * 60 * 1000; // 12 hours

export async function hashPassword(plain: string): Promise<string> {
  return argon2.hash(plain, { type: argon2.argon2id });
}

export async function verifyPassword(hash: string, plain: string): Promise<boolean> {
  try {
    return await argon2.verify(hash, plain);
  } catch {
    return false;
  }
}

export function createSession(admin: AdminRecord): string {
  const sessionId = crypto.randomBytes(32).toString("base64url");
  sessions.set(sessionId, {
    adminId: admin.adminId,
    role: admin.role,
    expiresAt: Date.now() + SESSION_TTL_MS,
  });
  return sessionId;
}

export function destroySession(sessionId: string): void {
  sessions.delete(sessionId);
}

export function readSession(sessionId: string | undefined): Session | null {
  if (!sessionId) return null;
  const session = sessions.get(sessionId);
  if (!session) return null;
  if (session.expiresAt < Date.now()) {
    sessions.delete(sessionId);
    return null;
  }
  return session;
}

export async function authenticateAdmin(
  email: string,
  password: string
): Promise<{ admin: AdminRecord } | { error: string }> {
  const admin = await Tables.admins.findOne(
    (a) => a.email.toLowerCase() === email.toLowerCase()
  );
  if (!admin) return { error: "Invalid email or password." };
  if (!admin.active) return { error: "This account has been disabled." };
  const ok = await verifyPassword(admin.passwordHash, password);
  if (!ok) return { error: "Invalid email or password." };
  return { admin };
}

export async function getAdminById(adminId: string): Promise<AdminRecord | undefined> {
  return Tables.admins.findOne((a) => a.adminId === adminId);
}
