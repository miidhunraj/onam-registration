import { withLock } from "../locks/mutex";
import { env } from "../config/env";
import { TableStore } from "./tableStore";

const API_BASE = () => `${env.SUPABASE_URL.replace(/\/$/, "")}/rest/v1/onam_rows`;

function headers() {
  return {
    apikey: env.SUPABASE_SECRET_KEY,
    Authorization: `Bearer ${env.SUPABASE_SECRET_KEY}`,
    "Content-Type": "application/json",
  };
}

function keyFor(table: string, row: Record<string, any>): string {
  const keys: Record<string, string> = {
    EVENTS: "eventId", ATTENDEES: "attendeeId", REGISTRATIONS: "registrationId",
    PAYMENTS: "paymentId", TICKETS: "ticketId", ADMINS: "adminId", SCANNERS: "scannerId",
    CHECKINS: "checkInId", SCHEDULE: "scheduleId", RULES: "ruleId", FAQ: "faqId",
    HIGHLIGHTS: "highlightId", SETTINGS: "key",
  };
  const field = keys[table] || Object.keys(row).find((k) => /Id$/.test(k)) || Object.keys(row)[0];
  return String(row[field]);
}

async function request<T>(url: string, init?: RequestInit): Promise<T> {
  const response = await fetch(url, { ...init, headers: { ...headers(), ...(init?.headers || {}) } });
  const text = await response.text();
  let data: any = undefined;
  try { data = text ? JSON.parse(text) : undefined; } catch { data = text; }
  if (!response.ok) {
    throw new Error(`Supabase ${response.status}: ${typeof data === "string" ? data : JSON.stringify(data)}`);
  }
  return data as T;
}

/**
 * Supabase-backed TableStore. Rows are kept as JSONB so the existing domain
 * services can keep their current TableStore interface without a risky rewrite.
 */
export class SupabaseTableStore<T extends Record<string, any>> implements TableStore<T> {
  constructor(private readonly tableName: string) {}

  async list(): Promise<T[]> {
    const url = `${API_BASE()}?storage_table=eq.${encodeURIComponent(this.tableName)}&select=row_key,data&order=row_key.asc`;
    const rows = await request<Array<{ row_key: string; data: T }>>(url);
    return rows.map((r) => r.data);
  }

  async findOne(predicate: (row: T) => boolean): Promise<T | undefined> {
    return (await this.list()).find(predicate);
  }

  async findMany(predicate: (row: T) => boolean): Promise<T[]> {
    return (await this.list()).filter(predicate);
  }

  async insert(row: T): Promise<T> {
    await request(API_BASE(), {
      method: "POST",
      headers: { Prefer: "return=minimal" },
      body: JSON.stringify({ storage_table: this.tableName, row_key: keyFor(this.tableName, row), data: row }),
    });
    return row;
  }

  async update(predicate: (row: T) => boolean, patch: Partial<T>): Promise<T | undefined> {
    return withLock(`supabase:${this.tableName}`, async () => {
      const rows = await this.list();
      const idx = rows.findIndex(predicate);
      if (idx === -1) return undefined;
      const next = { ...rows[idx], ...patch } as T;
      await request(`${API_BASE()}?storage_table=eq.${encodeURIComponent(this.tableName)}&row_key=eq.${encodeURIComponent(keyFor(this.tableName, rows[idx]))}`, {
        method: "PATCH",
        headers: { Prefer: "return=minimal" },
        body: JSON.stringify({ data: next, updated_at: new Date().toISOString() }),
      });
      return next;
    });
  }

  async replaceAll(rows: T[]): Promise<void> {
    return withLock(`supabase:${this.tableName}`, async () => {
      await request(`${API_BASE()}?storage_table=eq.${encodeURIComponent(this.tableName)}`, { method: "DELETE" });
      if (!rows.length) return;
      await request(API_BASE(), {
        method: "POST",
        headers: { Prefer: "return=minimal" },
        body: JSON.stringify(rows.map((row) => ({ storage_table: this.tableName, row_key: keyFor(this.tableName, row), data: row }))),
      });
    });
  }

  async transact<R>(predicate: (row: T) => boolean, mutator: (row: T | undefined) => { row: T | null; result: R }): Promise<R> {
    return withLock(`supabase:${this.tableName}`, async () => {
      const rows = await this.list();
      const idx = rows.findIndex(predicate);
      const current = idx === -1 ? undefined : rows[idx];
      const { row: next, result } = mutator(current);
      if (next !== null) {
        if (idx === -1) {
          await this.insert(next);
        } else {
          const oldKey = keyFor(this.tableName, rows[idx]);
          const newKey = keyFor(this.tableName, next);
          if (oldKey === newKey) {
            await request(`${API_BASE()}?storage_table=eq.${encodeURIComponent(this.tableName)}&row_key=eq.${encodeURIComponent(oldKey)}`, {
              method: "PATCH", headers: { Prefer: "return=minimal" }, body: JSON.stringify({ data: next, updated_at: new Date().toISOString() })
            });
          } else {
            await request(`${API_BASE()}?storage_table=eq.${encodeURIComponent(this.tableName)}&row_key=eq.${encodeURIComponent(oldKey)}`, { method: "DELETE" });
            await this.insert(next);
          }
        }
      }
      return result;
    });
  }
}
