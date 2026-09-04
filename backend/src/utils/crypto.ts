import crypto from "crypto";
import { customAlphabet } from "nanoid";
import { env } from "../config/env";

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


/** Encrypt a status token for authorized admin recovery without storing it in plaintext. */
export function encryptStatusToken(token: string): string {
  const key = crypto.createHash("sha256").update(env.SESSION_SECRET).digest();
  const iv = crypto.randomBytes(12);
  const cipher = crypto.createCipheriv("aes-256-gcm", key, iv);
  const ciphertext = Buffer.concat([cipher.update(token, "utf8"), cipher.final()]);
  const tag = cipher.getAuthTag();
  return `${iv.toString("base64url")}.${tag.toString("base64url")}.${ciphertext.toString("base64url")}`;
}

/** Decrypt a status token previously stored by encryptStatusToken. */
export function decryptStatusToken(payload: string): string | null {
  try {
    const [ivPart, tagPart, ciphertextPart] = payload.split(".");
    if (!ivPart || !tagPart || !ciphertextPart) return null;
    const key = crypto.createHash("sha256").update(env.SESSION_SECRET).digest();
    const decipher = crypto.createDecipheriv("aes-256-gcm", key, Buffer.from(ivPart, "base64url"));
    decipher.setAuthTag(Buffer.from(tagPart, "base64url"));
    const plaintext = Buffer.concat([
      decipher.update(Buffer.from(ciphertextPart, "base64url")),
      decipher.final(),
    ]);
    return plaintext.toString("utf8");
  } catch {
    return null;
  }
}
