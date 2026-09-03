import { promises as fs } from "fs";
import path from "path";
import crypto from "crypto";

const UPLOAD_DIR = path.join(__dirname, "..", "data", "uploads");
const ALLOWED_MIME = new Set(["image/png", "image/jpeg", "image/webp"]);
const ALLOWED_EXT = new Set([".png", ".jpg", ".jpeg", ".webp"]);

export interface StoredFile {
  proofReference: string; // opaque reference stored in PAYMENTS.proofReference
}

/**
 * Storage abstraction: swap this implementation for S3/Cloud Storage/etc in
 * production without touching payment submission logic. Files are written
 * outside any publicly-served static directory and are only ever served
 * back through an authenticated Admin-only route (see routes/admin.ts).
 */
export async function storePaymentProof(file: {
  buffer: Buffer;
  mimetype: string;
  originalname: string;
}): Promise<StoredFile> {
  const ext = path.extname(file.originalname).toLowerCase();
  if (!ALLOWED_MIME.has(file.mimetype) || !ALLOWED_EXT.has(ext)) {
    throw new Error("Unsupported file type. Use PNG, JPG, or WEBP.");
  }
  await fs.mkdir(UPLOAD_DIR, { recursive: true });
  const safeName = `${crypto.randomBytes(16).toString("hex")}${ext}`;
  const fullPath = path.join(UPLOAD_DIR, safeName);
  // Path stays within UPLOAD_DIR by construction (safeName is fully generated,
  // never derived from user input) — this prevents path traversal.
  await fs.writeFile(fullPath, file.buffer);
  return { proofReference: safeName };
}

export async function readPaymentProof(proofReference: string): Promise<Buffer | null> {
  // Reject anything that isn't a bare filename we generated ourselves.
  if (!/^[a-f0-9]{32}\.(png|jpe?g|webp)$/i.test(proofReference)) return null;
  const fullPath = path.join(UPLOAD_DIR, proofReference);
  try {
    return await fs.readFile(fullPath);
  } catch {
    return null;
  }
}
