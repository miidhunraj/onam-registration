import { google, sheets_v4 } from "googleapis";
import { withLock } from "../locks/mutex";
import { TableStore } from "./tableStore";
import { env } from "../config/env";

let sheetsClient: sheets_v4.Sheets | null = null;

function getClient(): sheets_v4.Sheets {
  if (sheetsClient) return sheetsClient;
  const auth = new google.auth.JWT({
    email: env.GOOGLE_CLIENT_EMAIL,
    key: env.GOOGLE_PRIVATE_KEY,
    scopes: ["https://www.googleapis.com/auth/spreadsheets"],
  });
  sheetsClient = google.sheets({ version: "v4", auth });
  return sheetsClient;
}

function toRowArray<T extends Record<string, any>>(headers: string[], row: T): any[] {
  return headers.map((h) => {
    const v = row[h];
    if (v === undefined || v === null) return "";
    if (typeof v === "boolean") return v ? "TRUE" : "FALSE";
    return v;
  });
}

function fromRowArray<T extends Record<string, any>>(headers: string[], values: any[]): T {
  const obj: Record<string, any> = {};
  headers.forEach((h, i) => {
    const raw = values[i];
    if (raw === "TRUE") obj[h] = true;
    else if (raw === "FALSE") obj[h] = false;
    else if (raw !== undefined && raw !== "" && !Number.isNaN(Number(raw)) && /^-?\d+$/.test(String(raw))) {
      // Only coerce fields that look like plain integers to avoid mangling
      // things like registration numbers ("ONAM26-R8K4P2") or emails.
      obj[h] = raw;
    } else {
      obj[h] = raw ?? "";
    }
  });
  return obj as T;
}

/**
 * Production persistence: each "table" is a tab in a single Google
 * Spreadsheet, row 1 = headers matching the domain type's keys exactly.
 * Because Sheets has no transactions, every table's tab is treated as a
 * single mutable resource and all writes to it are serialized through the
 * in-process mutex (see locks/mutex.ts). This is safe as long as the
 * backend runs as a single process (documented in DEPLOYMENT.md).
 */
export class GoogleSheetsTableStore<T extends Record<string, any>> implements TableStore<T> {
  private sheetName: string;
  private lockKey: string;
  private headersCache: string[] | null = null;

  constructor(sheetName: string) {
    this.sheetName = sheetName;
    this.lockKey = `table:${sheetName}`;
  }

  private async getHeaders(): Promise<string[]> {
    if (this.headersCache) return this.headersCache;
    const client = getClient();
    const res = await client.spreadsheets.values.get({
      spreadsheetId: env.GOOGLE_SHEET_ID,
      range: `${this.sheetName}!1:1`,
    });
    const headers = (res.data.values?.[0] as string[]) ?? [];
    this.headersCache = headers;
    return headers;
  }

  async list(): Promise<T[]> {
    const client = getClient();
    const headers = await this.getHeaders();
    const res = await client.spreadsheets.values.get({
      spreadsheetId: env.GOOGLE_SHEET_ID,
      range: `${this.sheetName}!A2:ZZ`,
    });
    const rows = res.data.values ?? [];
    return rows.map((r) => fromRowArray<T>(headers, r));
  }

  async findOne(predicate: (row: T) => boolean): Promise<T | undefined> {
    const rows = await this.list();
    return rows.find(predicate);
  }

  async findMany(predicate: (row: T) => boolean): Promise<T[]> {
    const rows = await this.list();
    return rows.filter(predicate);
  }

  async insert(row: T): Promise<T> {
    return withLock(this.lockKey, async () => {
      const client = getClient();
      const headers = await this.getHeaders();
      await client.spreadsheets.values.append({
        spreadsheetId: env.GOOGLE_SHEET_ID,
        range: `${this.sheetName}!A1`,
        valueInputOption: "RAW",
        insertDataOption: "INSERT_ROWS",
        requestBody: { values: [toRowArray(headers, row)] },
      });
      return row;
    });
  }

  private async writeAllRows(headers: string[], rows: T[]): Promise<void> {
    const client = getClient();
    // Clear existing data rows then rewrite. Acceptable for ~600 attendees
    // scale; for much larger datasets a targeted row update would be used
    // instead (tracked by row index).
    await client.spreadsheets.values.clear({
      spreadsheetId: env.GOOGLE_SHEET_ID,
      range: `${this.sheetName}!A2:ZZ`,
    });
    if (rows.length === 0) return;
    await client.spreadsheets.values.update({
      spreadsheetId: env.GOOGLE_SHEET_ID,
      range: `${this.sheetName}!A2`,
      valueInputOption: "RAW",
      requestBody: { values: rows.map((r) => toRowArray(headers, r)) },
    });
  }

  async update(predicate: (row: T) => boolean, patch: Partial<T>): Promise<T | undefined> {
    return withLock(this.lockKey, async () => {
      const headers = await this.getHeaders();
      const rows = await this.list();
      const idx = rows.findIndex(predicate);
      if (idx === -1) return undefined;
      rows[idx] = { ...rows[idx], ...patch };
      await this.writeAllRows(headers, rows);
      return rows[idx];
    });
  }

  async replaceAll(rows: T[]): Promise<void> {
    return withLock(this.lockKey, async () => {
      const headers = await this.getHeaders();
      await this.writeAllRows(headers, rows);
    });
  }

  async transact<R>(
    predicate: (row: T) => boolean,
    mutator: (row: T | undefined) => { row: T | null; result: R }
  ): Promise<R> {
    return withLock(this.lockKey, async () => {
      const headers = await this.getHeaders();
      const rows = await this.list();
      const idx = rows.findIndex(predicate);
      const current = idx === -1 ? undefined : rows[idx];
      const { row: newRow, result } = mutator(current);
      if (newRow !== null) {
        if (idx === -1) {
          rows.push(newRow);
        } else {
          rows[idx] = newRow;
        }
        await this.writeAllRows(headers, rows);
      }
      return result;
    });
  }
}
