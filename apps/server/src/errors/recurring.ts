import { and, asc, count, desc, gte, lte } from "drizzle-orm";
import { ERROR_TAGS, type RecurringError } from "@lla/shared";
import type { DB } from "../db/client";
import { errorEvents } from "../db/schema";

const DAY_MS = 24 * 3600 * 1000;

/** Unexecuted top-`limit` error tags of the last `days` days; the created_at index bounds the scan to the window. */
export function recurringErrorsQuery(db: DB, now: Date, days = 30, limit = 3) {
  const n = count();
  return db.select({ tag: errorEvents.errorTag, count: n })
    .from(errorEvents)
    .where(and(gte(errorEvents.createdAt, new Date(now.getTime() - days * DAY_MS)), lte(errorEvents.createdAt, now)))
    .groupBy(errorEvents.errorTag)
    .orderBy(desc(n), asc(errorEvents.errorTag))
    .limit(limit);
}

/** Labels raw (tag, count) rows from the taxonomy; unknown tags keep the tag as label and no topic. */
export function labelRecurring(rows: { tag: string; count: number }[]): RecurringError[] {
  return rows.map(({ tag, count: c }) => {
    const info = Object.hasOwn(ERROR_TAGS, tag) ? ERROR_TAGS[tag as keyof typeof ERROR_TAGS] : undefined;
    const slug = info?.grammarTopicSlug;
    return { tag, labelEs: info?.labelEs ?? tag, count: Number(c), ...(slug ? { topicSlug: slug } : {}) };
  });
}

export async function recurringErrors(db: DB, now: Date, days = 30, limit = 3): Promise<RecurringError[]> {
  return labelRecurring(await recurringErrorsQuery(db, now, days, limit));
}
