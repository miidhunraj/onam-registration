import { Tables } from "../repositories/tables";
import { ScannerRecord } from "../types/domain";
import { AppError } from "../middleware/errorHandler";
import { generateId } from "../utils/crypto";
import { recordAudit } from "./auditService";

export async function listScanners(): Promise<ScannerRecord[]> {
  return Tables.scanners.list();
}

export async function listAssignedScanners(adminId: string): Promise<ScannerRecord[]> {
  const all = await Tables.scanners.list();
  // An admin can use any active scanner assigned to them, OR any active
  // unassigned scanner (shared gate device) — but never a scanner assigned
  // to a different admin.
  return all.filter((s) => s.active && (s.assignedAdminId === adminId || !s.assignedAdminId));
}

export async function createScanner(
  input: { name: string; gateName: string; deviceIdentifier: string; assignedAdminId?: string },
  actor: { adminId: string; role: string }
): Promise<ScannerRecord> {
  const now = new Date().toISOString();
  const scanner: ScannerRecord = {
    scannerId: generateId("scn"),
    name: input.name,
    gateName: input.gateName,
    deviceIdentifier: input.deviceIdentifier,
    active: true,
    assignedAdminId: input.assignedAdminId ?? "",
    lastSeenAt: "",
    createdAt: now,
    updatedAt: now,
  };
  await Tables.scanners.insert(scanner);
  await recordAudit({
    adminId: actor.adminId,
    role: actor.role,
    action: "SCANNER_CREATED",
    entityType: "SCANNER",
    entityId: scanner.scannerId,
    newValue: scanner,
  });
  return scanner;
}

export async function updateScanner(
  scannerId: string,
  patch: Partial<Pick<ScannerRecord, "name" | "gateName" | "deviceIdentifier" | "active" | "assignedAdminId">>,
  actor: { adminId: string; role: string }
): Promise<ScannerRecord> {
  const before = await Tables.scanners.findOne((s) => s.scannerId === scannerId);
  const updated = await Tables.scanners.update((s) => s.scannerId === scannerId, {
    ...patch,
    updatedAt: new Date().toISOString(),
  });
  if (!updated) throw new AppError("Scanner not found.", 404);
  await recordAudit({
    adminId: actor.adminId,
    role: actor.role,
    action:
      patch.active === false
        ? "SCANNER_DISABLED"
        : patch.active === true
        ? "SCANNER_ENABLED"
        : patch.assignedAdminId !== undefined
        ? "SCANNER_REASSIGNED"
        : "SCANNER_UPDATED",
    entityType: "SCANNER",
    entityId: scannerId,
    previousValue: before,
    newValue: updated,
  });
  return updated;
}

export async function touchScannerHeartbeat(scannerId: string): Promise<void> {
  await Tables.scanners.update((s) => s.scannerId === scannerId, {
    lastSeenAt: new Date().toISOString(),
  });
}
