
import { api } from "../api/client";

export interface EventRecord {
  eventId: string;
  name: string;
  description: string;
  tagline: string;
  venue: string;
  eventDate: string;
  startTime: string;
  endTime: string;
  ticketPricePaise: number;
  maxTickets: number;
  registrationOpen: boolean;
  collegeName: string;
  contactEmail: string;
  contactPhone: string;
  status: string;
}

export async function fetchSuperAdminEvent(): Promise<{ event: EventRecord }> {
  return api.get("/super-admin/event");
}

export async function updateEvent(patch: Partial<EventRecord>) {
  return api.patch("/super-admin/event", patch);
}

export async function updateTicketPrice(ticketPricePaise: number) {
  return api.patch("/super-admin/event/price", { ticketPricePaise });
}

export async function updateMaxTickets(maxTickets: number) {
  return api.patch("/super-admin/event/max-tickets", { maxTickets });
}

export async function setRegistrationOpen(open: boolean) {
  return api.patch("/super-admin/event/registration-open", { open });
}

export async function fetchSettings(): Promise<{
  settings: Record<string, string>;
}> {
  return api.get("/super-admin/settings");
}

export async function patchSettings(patch: Record<string, string>) {
  return api.patch("/super-admin/settings", patch);
}

export interface AdminAccount {
  adminId: string;
  name: string;
  email: string;
  role: "ADMIN" | "SUPER_ADMIN";
  active: boolean;
}

export async function fetchAdmins(): Promise<{
  admins: AdminAccount[];
}> {
  return api.get("/super-admin/admins");
}

export async function createAdminAccount(input: {
  name: string;
  email: string;
  role: "ADMIN" | "SUPER_ADMIN";
  password?: string;
}) {
  return api.post<{
    admin: AdminAccount;
    temporaryPassword: string;
  }>("/super-admin/admins", input);
}

export async function setAdminActive(
  adminId: string,
  active: boolean
) {
  return api.patch(`/super-admin/admins/${adminId}`, { active });
}

export async function resetAdminPassword(adminId: string) {
  return api.post<{
    temporaryPassword: string;
  }>(`/super-admin/admins/${adminId}/reset-password`);
}

export interface ScannerAccount {
  scannerId: string;
  name: string;
  gateName: string;
  deviceIdentifier: string;
  active: boolean;
  assignedAdminId: string;
}

export async function fetchScanners(): Promise<{
  scanners: ScannerAccount[];
}> {
  return api.get("/super-admin/scanners");
}

export async function createScannerAccount(input: {
  name: string;
  gateName: string;
  deviceIdentifier: string;
}) {
  return api.post<{
    scanner: ScannerAccount;
  }>("/super-admin/scanners", input);
}

export async function updateScannerAccount(
  scannerId: string,
  patch: Partial<ScannerAccount>
) {
  return api.patch(`/super-admin/scanners/${scannerId}`, patch);
}

export interface AuditLogEntry {
  auditId: string;
  adminId: string;
  role: string;
  action: string;
  entityType: string;
  entityId: string;
  previousValue: string;
  newValue: string;
  createdAt: string;
}

export async function fetchAuditLogs(): Promise<{
  logs: AuditLogEntry[];
}> {
  return api.get("/super-admin/audit-logs");
}