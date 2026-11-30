import type { ErrorTag, Skill } from "@lla/shared";
import type { DB } from "../db/client";
import { errorEvents } from "../db/schema";

export type ErrorInput = {
  skill: Skill;
  errorTag: ErrorTag;
  targetType?: string;
  targetId?: string;
  sourceType: string;
  sourceId: string;
  snippet: string;
  correction?: string;
};

/** Unexecuted insert, so callers can put it in a `db.batch` with their other writes. */
export function errorEventInsert(db: DB, e: ErrorInput) {
  return db.insert(errorEvents).values({
    skill: e.skill,
    errorTag: e.errorTag,
    targetType: e.targetType ?? null,
    targetId: e.targetId ?? null,
    sourceType: e.sourceType,
    sourceId: e.sourceId,
    snippet: e.snippet,
    correction: e.correction ?? null,
  });
}

export async function recordError(db: DB, e: ErrorInput): Promise<void> {
  await errorEventInsert(db, e);
}
