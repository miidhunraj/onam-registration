import { Tables } from "../repositories/tables";
import { TableStore } from "../repositories/tableStore";
import { ScheduleRecord, RuleRecord, FaqRecord, HighlightRecord } from "../types/domain";
import { generateId } from "../utils/crypto";
import { recordAudit } from "./auditService";
import { AppError } from "../middleware/errorHandler";

type Actor = { adminId: string; role: string };

/** Generic ordered CRUD helper for small "list of items" CMS tables. */
function makeOrderedCrud<T extends { sortOrder: number }>(
  table: TableStore<T>,
  idKey: keyof T,
  idPrefix: string,
  entityType: string
) {
  return {
    async list(eventId: string): Promise<T[]> {
      const rows = await table.findMany((r: any) => r.eventId === eventId);
      return rows.sort((a, b) => a.sortOrder - b.sortOrder);
    },

    async create(data: Omit<T, "createdAt">, actor: Actor): Promise<T> {
      const row = { ...(data as any), [idKey]: generateId(idPrefix) } as T;
      await table.insert(row);
      await recordAudit({
        ...actor,
        action: `${entityType}_CREATED`,
        entityType,
        entityId: String(row[idKey]),
        newValue: row,
      });
      return row;
    },

    async patch(id: string, patch: Partial<T>, actor: Actor): Promise<T> {
      const updated = await table.update((r: any) => r[idKey] === id, patch);
      if (!updated) throw new AppError(`${entityType} item not found.`, 404);
      await recordAudit({
        ...actor,
        action: `${entityType}_UPDATED`,
        entityType,
        entityId: id,
        newValue: patch,
      });
      return updated;
    },

    async remove(id: string, actor: Actor): Promise<void> {
      const rows = await table.list();
      const target = rows.find((r: any) => r[idKey] === id);
      if (!target) throw new AppError(`${entityType} item not found.`, 404);
      const remaining = rows.filter((r: any) => r[idKey] !== id);
      await table.replaceAll(remaining);
      await recordAudit({ ...actor, action: `${entityType}_DELETED`, entityType, entityId: id });
    },

    async reorder(orderedIds: string[], actor: Actor): Promise<T[]> {
      const rows = await table.list();
      const byId = new Map(rows.map((r: any) => [r[idKey], r]));
      const updated: T[] = [];
      orderedIds.forEach((id, idx) => {
        const row = byId.get(id);
        if (row) {
          (row as any).sortOrder = idx;
          updated.push(row);
        }
      });
      // preserve any rows not included in the reorder list, appended at the end
      const untouched = rows.filter((r: any) => !orderedIds.includes(r[idKey]));
      await table.replaceAll([...updated, ...untouched]);
      await recordAudit({ ...actor, action: `${entityType}_REORDERED`, entityType, entityId: "bulk" });
      return updated;
    },
  };
}

export const scheduleContent = makeOrderedCrud<ScheduleRecord>(Tables.schedule, "scheduleId", "sch", "SCHEDULE");
export const rulesContent = makeOrderedCrud<RuleRecord>(Tables.rules, "ruleId", "rul", "RULE");
export const faqContent = makeOrderedCrud<FaqRecord>(Tables.faq, "faqId", "faq", "FAQ");
export const highlightsContent = makeOrderedCrud<HighlightRecord>(
  Tables.highlights,
  "highlightId",
  "hlt",
  "HIGHLIGHT"
);
