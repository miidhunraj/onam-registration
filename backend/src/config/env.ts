import dotenv from "dotenv";

dotenv.config();

function required(name: string, fallback?: string): string {
  const v = process.env[name] ?? fallback;

  if (v === undefined) {
    if (process.env.NODE_ENV === "production") {
      throw new Error(`Missing required environment variable: ${name}`);
    }

    return "";
  }

  return v;
}

export const env = {
  NODE_ENV: process.env.NODE_ENV ?? "development",

  PORT: Number(process.env.PORT ?? 4000),

  FRONTEND_URL:
    process.env.FRONTEND_URL ?? "http://localhost:5173",

  SESSION_SECRET: required("SESSION_SECRET"),

  STORAGE_DRIVER:
    (process.env.STORAGE_DRIVER as
      | "local"
      | "google"
      | "supabase") ?? "local",

  GOOGLE_SHEET_ID:
    process.env.GOOGLE_SHEET_ID ?? "",

  GOOGLE_CLIENT_EMAIL:
    process.env.GOOGLE_CLIENT_EMAIL ?? "",

  GOOGLE_PRIVATE_KEY:
    (process.env.GOOGLE_PRIVATE_KEY ?? "").replace(
      /\\n/g,
      "\n"
    ),

  SUPABASE_URL:
    process.env.SUPABASE_URL ?? "",

  SUPABASE_SECRET_KEY:
    process.env.SUPABASE_SECRET_KEY ?? "",

  SUPABASE_STORAGE_BUCKET:
    process.env.SUPABASE_STORAGE_BUCKET ?? "",

  COOKIE_NAME: "onam_session",

  COOKIE_SECURE:
    process.env.NODE_ENV === "production",

  UPLOAD_MAX_BYTES:
    Number(
      process.env.UPLOAD_MAX_BYTES ??
        5 * 1024 * 1024
    ),
};

export function assertProductionReadiness(): void {
  if (env.NODE_ENV !== "production") {
    return;
  }

  if (env.STORAGE_DRIVER === "google") {
    const missing = [
      "GOOGLE_SHEET_ID",
      "GOOGLE_CLIENT_EMAIL",
      "GOOGLE_PRIVATE_KEY",
    ].filter((k) => !(env as any)[k]);

    if (missing.length) {
      throw new Error(
        `Production requires Google Sheets env vars: ${missing.join(
          ", "
        )}`
      );
    }
  }

  if (env.STORAGE_DRIVER === "supabase") {
    const missing = [
      "SUPABASE_URL",
      "SUPABASE_SECRET_KEY",
      "SUPABASE_STORAGE_BUCKET",
    ].filter((k) => !(env as any)[k]);

    if (missing.length) {
      throw new Error(
        `Production requires Supabase env vars: ${missing.join(
          ", "
        )}`
      );
    }
  }
}