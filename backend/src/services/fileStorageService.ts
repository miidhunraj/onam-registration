import crypto from "crypto";
import { createClient } from "@supabase/supabase-js";
import { env } from "../config/env";

const ALLOWED_MIME = new Set([
  "image/png",
  "image/jpeg",
  "image/webp",
]);

const ALLOWED_EXT = new Set([
  ".png",
  ".jpg",
  ".jpeg",
  ".webp",
]);

function getSupabaseStorage() {
  if (!env.SUPABASE_URL || !env.SUPABASE_SECRET_KEY) {
    throw new Error("Supabase Storage is not configured.");
  }

  if (!env.SUPABASE_STORAGE_BUCKET) {
    throw new Error("SUPABASE_STORAGE_BUCKET is not configured.");
  }

  const supabase = createClient(
    env.SUPABASE_URL,
    env.SUPABASE_SECRET_KEY,
    {
      auth: {
        autoRefreshToken: false,
        persistSession: false,
      },
    }
  );

  return supabase.storage.from(env.SUPABASE_STORAGE_BUCKET);
}

export interface StoredFile {
  proofReference: string;
}

function validateFile(file: {
  mimetype: string;
  originalname: string;
}) {
  const ext = pathExtension(file.originalname);

  if (!ALLOWED_MIME.has(file.mimetype) || !ALLOWED_EXT.has(ext)) {
    throw new Error("Unsupported file type. Use PNG, JPG, or WEBP.");
  }

  return ext;
}

function pathExtension(filename: string): string {
  const lastDot = filename.lastIndexOf(".");

  if (lastDot === -1) {
    return "";
  }

  return filename.slice(lastDot).toLowerCase();
}

/**
 * Stores payment proof in Supabase Storage.
 *
 * The bucket is private. Only the backend uses the Supabase
 * secret key to upload/read these files.
 */
export async function storePaymentProof(file: {
  buffer: Buffer;
  mimetype: string;
  originalname: string;
}): Promise<StoredFile> {
  const ext = validateFile(file);

  const safeName = `${crypto.randomBytes(16).toString("hex")}${ext}`;

  const storage = getSupabaseStorage();

  const { error } = await storage.upload(safeName, file.buffer, {
    contentType: file.mimetype,
    upsert: false,
  });

  if (error) {
    throw new Error(`Could not store payment proof: ${error.message}`);
  }

  return {
    proofReference: safeName,
  };
}

/**
 * Reads a payment proof from private Supabase Storage.
 */
export async function readPaymentProof(
  proofReference: string
): Promise<Buffer | null> {
  if (
    !/^[a-f0-9]{32}\.(png|jpe?g|webp)$/i.test(
      proofReference
    )
  ) {
    return null;
  }

  try {
    const storage = getSupabaseStorage();

    const { data, error } = await storage.download(
      proofReference
    );

    if (error || !data) {
      return null;
    }

    const arrayBuffer = await data.arrayBuffer();

    return Buffer.from(arrayBuffer);
  } catch {
    return null;
  }
}