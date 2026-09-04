import { env } from "../config/env";
import { LocalJsonTableStore } from "./localJsonTableStore";
import { GoogleSheetsTableStore } from "./googleSheetsTableStore";
import { SupabaseTableStore } from "./supabaseTableStore";
import { TableStore } from "./tableStore";
import {
  EventRecord,
  AttendeeRecord,
  RegistrationRecord,
  PaymentRecord,
  TicketRecord,
  AdminRecord,
  ScannerRecord,
  CheckInRecord,
  AuditLogRecord,
  ScheduleRecord,
  RuleRecord,
  FaqRecord,
  HighlightRecord,
  SettingRecord,
} from "../types/domain";

function makeStore<T extends Record<string, any>>(tableName: string): TableStore<T> {
  if (env.STORAGE_DRIVER === "supabase") {
    return new SupabaseTableStore<T>(tableName);
  }

  if (env.STORAGE_DRIVER === "google") {
    return new GoogleSheetsTableStore<T>(tableName);
  }

  return new LocalJsonTableStore<T>(tableName);
}

export const Tables = {
  events: makeStore<EventRecord>("EVENTS"),
  attendees: makeStore<AttendeeRecord>("ATTENDEES"),
  registrations: makeStore<RegistrationRecord>("REGISTRATIONS"),
  payments: makeStore<PaymentRecord>("PAYMENTS"),
  tickets: makeStore<TicketRecord>("TICKETS"),
  admins: makeStore<AdminRecord>("ADMINS"),
  scanners: makeStore<ScannerRecord>("SCANNERS"),
  checkins: makeStore<CheckInRecord>("CHECKINS"),
  auditLogs: makeStore<AuditLogRecord>("AUDIT_LOGS"),
  schedule: makeStore<ScheduleRecord>("SCHEDULE"),
  rules: makeStore<RuleRecord>("RULES"),
  faq: makeStore<FaqRecord>("FAQ"),
  highlights: makeStore<HighlightRecord>("HIGHLIGHTS"),
  settings: makeStore<SettingRecord>("SETTINGS"),
};
