import dotenv from "dotenv";
dotenv.config();

function required(name: string, fallback?: string): string {
  const v = process.env[name] ?? fallback;
  if (v === undefined) {
    // Only throw in production; local/dev can run on the JSON store without
    // Google credentials.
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
  FRONTEND_URL: process.env.FRONTEND_URL ?? "http://localhost:5173",
  SESSION_SECRET: required("SESSION_SECRET", "dev-insecure-secret-change-me"),

  // STORAGE_DRIVER: "local" (JSON files, for dev/sandbox) | "google" (real Sheets, production)
  STORAGE_DRIVER: (process.env.STORAGE_DRIVER as "local" | "google") ?? "local",

  GOOGLE_SHEET_ID: process.env.GOOGLE_SHEET_ID ?? "",
  GOOGLE_CLIENT_EMAIL: process.env.GOOGLE_CLIENT_EMAIL ?? "",
  GOOGLE_PRIVATE_KEY: (process.env.GOOGLE_PRIVATE_KEY ?? "").replace(/\\n/g, "\n"),

  COOKIE_NAME: "onam_session",
  COOKIE_SECURE: process.env.NODE_ENV === "production",

  UPLOAD_MAX_BYTES: Number(process.env.UPLOAD_MAX_BYTES ?? 5 * 1024 * 1024), // 5MB
};

export function assertProductionReadiness(): void {
  if (env.NODE_ENV === "production" && env.STORAGE_DRIVER === "google") {
    const missing = ["GOOGLE_SHEET_ID", "GOOGLE_CLIENT_EMAIL", "GOOGLE_PRIVATE_KEY"].filter(
      (k) => !(env as any)[k]
    );
    if (missing.length) {
      throw new Error(`Production requires Google Sheets env vars: ${missing.join(", ")}`);
    }
  }
}
