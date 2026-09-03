import { promises as fs } from "fs";
import path from "path";
import { withLock } from "../locks/mutex";
import { TableStore } from "./tableStore";

const DATA_DIR = process.env.LOCAL_DATA_DIR
  ? path.resolve(process.env.LOCAL_DATA_DIR)
  : path.join(__dirname, "..", "data");

async function ensureFile(filePath: string): Promise<void> {
  try {
    await fs.access(filePath);
  } catch {
    await fs.mkdir(path.dirname(filePath), { recursive: true });
    await fs.writeFile(filePath, "[]", "utf-8");
  }
}

async function readAll<T>(filePath: string): Promise<T[]> {
  await ensureFile(filePath);
  const raw = await fs.readFile(filePath, "utf-8");
  if (!raw.trim()) return [];
  return JSON.parse(raw) as T[];
}

async function writeAll<T>(filePath: string, rows: T[]): Promise<void> {
  await fs.writeFile(filePath, JSON.stringify(rows, null, 2), "utf-8");
}

/**
 * Development/sandbox persistence: a JSON file per "sheet tab".
 * Implements the exact same TableStore contract as the production Google
 * Sheets adapter, including lock-serialized transact() for concurrency
 * safety, so switching STORAGE_DRIVER=google in production changes nothing
 * about business logic correctness.
 */
export class LocalJsonTableStore<T extends Record<string, any>> implements TableStore<T> {
  private filePath: string;
  private lockKey: string;

  constructor(tableName: string) {
    this.filePath = path.join(DATA_DIR, `${tableName}.json`);
    this.lockKey = `table:${tableName}`;
  }

  async list(): Promise<T[]> {
    return readAll<T>(this.filePath);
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
      const rows = await readAll<T>(this.filePath);
      rows.push(row);
      await writeAll(this.filePath, rows);
      return row;
    });
  }

  async update(predicate: (row: T) => boolean, patch: Partial<T>): Promise<T | undefined> {
    return withLock(this.lockKey, async () => {
      const rows = await readAll<T>(this.filePath);
      const idx = rows.findIndex(predicate);
      if (idx === -1) return undefined;
      rows[idx] = { ...rows[idx], ...patch };
      await writeAll(this.filePath, rows);
      return rows[idx];
    });
  }

  async replaceAll(rows: T[]): Promise<void> {
    return withLock(this.lockKey, async () => {
      await writeAll(this.filePath, rows);
    });
  }

  async transact<R>(
    predicate: (row: T) => boolean,
    mutator: (row: T | undefined) => { row: T | null; result: R }
  ): Promise<R> {
    return withLock(this.lockKey, async () => {
      const rows = await readAll<T>(this.filePath);
      const idx = rows.findIndex(predicate);
      const current = idx === -1 ? undefined : rows[idx];
      const { row: newRow, result } = mutator(current);
      if (newRow !== null) {
        if (idx === -1) {
          rows.push(newRow);
        } else {
          rows[idx] = newRow;
        }
        await writeAll(this.filePath, rows);
      }
      return result;
    });
  }
}
