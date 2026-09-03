import { Tables } from "../repositories/tables";
import { recordAudit } from "./auditService";

export async function getAllSettings(): Promise<Record<string, string>> {
  const rows = await Tables.settings.list();
  const map: Record<string, string> = {};
  for (const row of rows) map[row.key] = row.value;
  return map;
}

export async function getSetting(key: string): Promise<string | undefined> {
  const row = await Tables.settings.findOne((s) => s.key === key);
  return row?.value;
}

export async function setSetting(
  key: string,
  value: string,
  actor: { adminId: string; role: string }
): Promise<void> {
  const existing = await Tables.settings.findOne((s) => s.key === key);
  const now = new Date().toISOString();
  if (existing) {
    await Tables.settings.update((s) => s.key === key, { value, updatedBy: actor.adminId, updatedAt: now });
  } else {
    await Tables.settings.insert({ key, value, updatedBy: actor.adminId, updatedAt: now });
  }
  await recordAudit({
    adminId: actor.adminId,
    role: actor.role,
    action: key.startsWith("payment.") ? "PAYMENT_SETTINGS_CHANGED" : "WEBSITE_CONTENT_CHANGED",
    entityType: "SETTING",
    entityId: key,
    previousValue: existing?.value ?? null,
    newValue: value,
  });
}

export async function setManySettings(
  entries: Record<string, string>,
  actor: { adminId: string; role: string }
): Promise<void> {
  for (const [key, value] of Object.entries(entries)) {
    await setSetting(key, value, actor);
  }
}
