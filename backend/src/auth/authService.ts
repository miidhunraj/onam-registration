import argon2 from "argon2";
import crypto from "crypto";
import { Tables } from "../repositories/tables";
import { AdminRecord, Role } from "../types/domain";
import { env } from "../config/env";

export interface Session {
  adminId: string;
  role: Role;
  expiresAt: number;
}

const SESSION_TTL_MS = 12 * 60 * 60 * 1000; // 12 hours

function sessionsApiUrl() {
  return `${env.SUPABASE_URL.replace(/\/$/, "")}/rest/v1/onam_sessions`;
}

function sessionHeaders() {
  return {
    apikey: env.SUPABASE_SECRET_KEY,
    Authorization: `Bearer ${env.SUPABASE_SECRET_KEY}`,
    "Content-Type": "application/json",
  };
}

function hashSessionId(sessionId: string): string {
  return crypto
    .createHash("sha256")
    .update(sessionId)
    .digest("hex");
}

async function sessionRequest<T>(
  url: string,
  init?: RequestInit
): Promise<T> {
  const response = await fetch(url, {
    ...init,
    headers: {
      ...sessionHeaders(),
      ...(init?.headers || {}),
    },
  });

  const text = await response.text();

  let data: any = undefined;

  try {
    data = text ? JSON.parse(text) : undefined;
  } catch {
    data = text;
  }

  if (!response.ok) {
    throw new Error(
      `Supabase session ${response.status}: ${
        typeof data === "string"
          ? data
          : JSON.stringify(data)
      }`
    );
  }

  return data as T;
}

export async function hashPassword(
  plain: string
): Promise<string> {
  return argon2.hash(plain, {
    type: argon2.argon2id,
  });
}

export async function verifyPassword(
  hash: string,
  plain: string
): Promise<boolean> {
  try {
    return await argon2.verify(hash, plain);
  } catch {
    return false;
  }
}

/**
 * Creates a cryptographically random session ID and stores
 * only its SHA-256 hash in Supabase.
 *
 * The raw session ID is returned to the browser as the cookie.
 */
export async function createSession(
  admin: AdminRecord
): Promise<string> {
  const sessionId = crypto
    .randomBytes(32)
    .toString("base64url");

  const expiresAt = Date.now() + SESSION_TTL_MS;

  await sessionRequest(
    sessionsApiUrl(),
    {
      method: "POST",
      headers: {
        Prefer: "return=minimal",
      },
      body: JSON.stringify({
        session_id_hash: hashSessionId(sessionId),
        admin_id: admin.adminId,
        role: admin.role,
        expires_at: new Date(expiresAt).toISOString(),
      }),
    }
  );

  return sessionId;
}

/**
 * Permanently removes a session from Supabase.
 */
export async function destroySession(
  sessionId: string
): Promise<void> {
  const hash = hashSessionId(sessionId);

  await sessionRequest(
    `${sessionsApiUrl()}?session_id_hash=eq.${encodeURIComponent(hash)}`,
    {
      method: "DELETE",
      headers: {
        Prefer: "return=minimal",
      },
    }
  );
}

/**
 * Reads a session from Supabase.
 *
 * Expired sessions are deleted automatically.
 */
export async function readSession(
  sessionId: string | undefined
): Promise<Session | null> {
  if (!sessionId) {
    return null;
  }

  const hash = hashSessionId(sessionId);

  const rows = await sessionRequest<
    Array<{
      session_id_hash: string;
      admin_id: string;
      role: Role;
      expires_at: string;
    }>
  >(
    `${sessionsApiUrl()}?session_id_hash=eq.${encodeURIComponent(
      hash
    )}&select=session_id_hash,admin_id,role,expires_at&limit=1`
  );

  if (!rows.length) {
    return null;
  }

  const row = rows[0];

  const expiresAt = new Date(
    row.expires_at
  ).getTime();

  if (!Number.isFinite(expiresAt) || expiresAt <= Date.now()) {
    await destroySession(sessionId);
    return null;
  }

  return {
    adminId: row.admin_id,
    role: row.role,
    expiresAt,
  };
}

export async function authenticateAdmin(
  email: string,
  password: string
): Promise<
  { admin: AdminRecord } | { error: string }
> {
  const admin = await Tables.admins.findOne(
    (a) =>
      a.email.toLowerCase() ===
      email.toLowerCase()
  );

  if (!admin) {
    return {
      error: "Invalid email or password.",
    };
  }

  if (!admin.active) {
    return {
      error: "This account has been disabled.",
    };
  }

  const ok = await verifyPassword(
    admin.passwordHash,
    password
  );

  if (!ok) {
    return {
      error: "Invalid email or password.",
    };
  }

  return { admin };
}

export async function getAdminById(
  adminId: string
): Promise<AdminRecord | undefined> {
  return Tables.admins.findOne(
    (a) => a.adminId === adminId
  );
}