// TableStore is the abstraction every repository codes against.
// Two implementations exist:
//   - GoogleSheetsTableStore (production): reads/writes a real Google Sheet.
//   - LocalJsonTableStore (development/sandbox): reads/writes a local JSON
//     file with the exact same interface, so no business logic changes are
//     needed when switching between them. Selection happens in config/env.ts.
//
// This is the ONLY layer allowed to know about storage mechanics.
// Services must never import googleapis or fs directly.

export interface TableStore<T extends Record<string, any>> {
  list(): Promise<T[]>;
  findOne(predicate: (row: T) => boolean): Promise<T | undefined>;
  findMany(predicate: (row: T) => boolean): Promise<T[]>;
  insert(row: T): Promise<T>;
  update(predicate: (row: T) => boolean, patch: Partial<T>): Promise<T | undefined>;
  /**
   * Atomic-ish read-modify-write used for concurrency-sensitive operations
   * (payment approval, check-in). `mutator` receives the current row (or
   * undefined) and must return the new row to persist, or `null` to abort
   * without writing. The whole table file/sheet-range is locked for the
   * duration via the process-level lock manager, which is sufficient
   * because a single backend process is the sole writer (see locks/).
   */
  transact<R>(
    predicate: (row: T) => boolean,
    mutator: (row: T | undefined) => { row: T | null; result: R }
  ): Promise<R>;
  /** Full-table rewrite. Used for deletes/reorders on small CMS tables. */
  replaceAll(rows: T[]): Promise<void>;
}
