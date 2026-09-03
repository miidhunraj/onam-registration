import { api } from "../api/client";
import { AdminSession } from "../types";

export async function login(email: string, password: string): Promise<{ admin: AdminSession }> {
  return api.post("/auth/login", { email, password });
}

export async function logout(): Promise<void> {
  await api.post("/auth/logout");
}

export async function fetchMe(): Promise<{ admin: AdminSession }> {
  return api.get("/auth/me");
}
