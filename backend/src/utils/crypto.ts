import crypto from "crypto";
import { customAlphabet } from "nanoid";

// Unambiguous alphabet (no 0/O, 1/I/L) for human-facing codes.
const humanAlphabet = "23456789ABCDEFGHJKMNPQRSTUVWXYZ";
const humanId = customAlphabet(humanAlphabet, 6);

export function generateRegistrationNumber(prefix = "ONAM26"): string {
  return `${prefix}-R${humanId()}`;
}

export function generateTicketNumber(prefix = "ONAM26"): string {
  return `${prefix}-K${humanId()}`;
}

/** Cryptographically secure opaque credential (never contains PII). */
export function generateSecureCredential(bytes = 32): string {
  return crypto.randomBytes(bytes).toString("base64url");
}

export function sha256(value: string): string {
  return crypto.createHash("sha256").update(value).digest("hex");
}

export function generateId(prefix: string): string {
  return `${prefix}_${crypto.randomBytes(12).toString("hex")}`;
}

export function timingSafeEqualHex(a: string, b: string): boolean {
  const bufA = Buffer.from(a, "hex");
  const bufB = Buffer.from(b, "hex");
  if (bufA.length !== bufB.length) return false;
  return crypto.timingSafeEqual(bufA, bufB);
}
