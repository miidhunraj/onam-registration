import { GoogleSheetsTableStore } from "../repositories/googleSheetsTableStore";
import { SupabaseTableStore } from "../repositories/supabaseTableStore";
import { env } from "../config/env";
import { EventRecord, AttendeeRecord, RegistrationRecord, PaymentRecord, TicketRecord, AdminRecord, ScannerRecord, CheckInRecord, ScheduleRecord, RuleRecord, FaqRecord, HighlightRecord, SettingRecord } from "../types/domain";

const mappings: Array<[string, any]> = [
  ["EVENTS", {} as EventRecord], ["ATTENDEES", {} as AttendeeRecord], ["REGISTRATIONS", {} as RegistrationRecord],
  ["PAYMENTS", {} as PaymentRecord], ["TICKETS", {} as TicketRecord], ["ADMINS", {} as AdminRecord],
  ["SCANNERS", {} as ScannerRecord], ["CHECKINS", {} as CheckInRecord], ["SCHEDULE", {} as ScheduleRecord],
  ["RULES", {} as RuleRecord], ["FAQ", {} as FaqRecord], ["HIGHLIGHTS", {} as HighlightRecord], ["SETTINGS", {} as SettingRecord],
];

async function main() {
  if (!env.GOOGLE_SHEET_ID || !env.GOOGLE_CLIENT_EMAIL || !env.GOOGLE_PRIVATE_KEY) throw new Error("Google credentials are missing; migration needs the existing Google Sheet.");
  if (!env.SUPABASE_URL || !env.SUPABASE_SECRET_KEY) throw new Error("Supabase credentials are missing.");
  for (const [name] of mappings) {
    const source = new GoogleSheetsTableStore<any>(name);
    const target = new SupabaseTableStore<any>(name);
    const rows = await source.list();
    await target.replaceAll(rows);
    console.log(`Migrated ${name}: ${rows.length} rows`);
  }
  console.log("Google -> Supabase migration complete.");
}

main().catch((err) => { console.error("Migration failed:", err); process.exit(1); });
