import { Hono } from "hono";
import { and, eq, gte, isNull, lte, sql } from "drizzle-orm";
import type { SQLiteColumn } from "drizzle-orm/sqlite-core";
import { SessionFinishInput, SessionStartInput, type SessionFinishResult } from "@lla/shared";
import type { AppEnv } from "../app";
import { getDb } from "../db/client";
import { activityLog, exerciseAttempts, reviewLogs, studySessions } from "../db/schema";

export const sessionRoutes = new Hono<AppEnv>();

const bad = (c: { json: (b: unknown, s: 400) => Response }, issues: unknown) => c.json({ message: "Invalid input", issues }, 400);

sessionRoutes.post("/", async (c) => {
  const parsed = SessionStartInput.safeParse(await c.req.json().catch(() => undefined));
  if (!parsed.success) return bad(c, parsed.error.issues);
  const id = crypto.randomUUID();
  const now = new Date();
  await getDb(c.env).insert(studySessions).values({
    id, startedAt: now, plannedMinutes: parsed.data.plannedMinutes, plan: parsed.data.plan, createdAt: now,
  });
  return c.json({ id }, 201);
});

/**
 * Minutes credited to a session. Wall time alone would credit a forgotten session with hours, so it is capped
 * by the span up to the last recorded event (≥ 1 min when there is one) and by twice the planned time; with
 * no events at all, by the planned time.
 */
export function sessionMinutes(startedMs: number, nowMs: number, lastEventMs: number | null, planned: number | null): number {
  const wall = Math.max(0, Math.round((nowMs - startedMs) / 60_000));
  if (lastEventMs === null) return Math.min(wall, planned ?? wall);
  const active = Math.max(1, Math.ceil((lastEventMs - startedMs) / 60_000));
  return Math.min(wall, active, planned === null ? active : planned * 2);
}

/**
 * Closes the session: minutes from `sessionMinutes`; accuracy = correct / graded answers among the reviews and
 * auto-graded exercise attempts in [started_at, last event] (null when there were none). The last event is the
 * max over those same rows (plus activity_log) inside [started_at, now], so reading them up to `now` is the same
 * window and everything fits in one batch. Every read is a range scan on a timestamp index.
 */
sessionRoutes.post("/:id/finish", async (c) => {
  const parsed = SessionFinishInput.safeParse(await c.req.json().catch(() => undefined));
  if (!parsed.success) return bad(c, parsed.error.issues);
  const id = c.req.param("id");
  if (id.length > 64) return c.json({ message: "Session not found" }, 404);
  const db = getDb(c.env);
  const [s] = await db.select().from(studySessions).where(eq(studySessions.id, id)).limit(1);
  if (!s) return c.json({ message: "Session not found" }, 404);
  if (s.endedAt) return c.json({ message: "Session already finished" }, 409);

  const now = new Date();
  const inWindow = (col: SQLiteColumn) => and(gte(col, s.startedAt), lte(col, now));
  const [reviews, attempts, activity] = await db.batch([
    db.select({
      ok: sql<number>`coalesce(sum(${reviewLogs.wasCorrect}), 0)`,
      n: sql<number>`count(${reviewLogs.wasCorrect})`,
      last: sql<number | null>`max(${reviewLogs.reviewedAt})`,
    }).from(reviewLogs).where(inWindow(reviewLogs.reviewedAt)),
    db.select({
      ok: sql<number>`coalesce(sum(${exerciseAttempts.isCorrect}), 0)`,
      n: sql<number>`count(${exerciseAttempts.isCorrect})`,
      last: sql<number | null>`max(${exerciseAttempts.createdAt})`,
    }).from(exerciseAttempts).where(inWindow(exerciseAttempts.createdAt)),
    db.select({ last: sql<number | null>`max(${activityLog.createdAt})` }).from(activityLog).where(inWindow(activityLog.createdAt)),
  ]);
  const lasts = [reviews[0]?.last, attempts[0]?.last, activity[0]?.last].filter((x): x is number => x != null).map(Number);
  const graded = Number(reviews[0]?.n ?? 0) + Number(attempts[0]?.n ?? 0);
  const correct = Number(reviews[0]?.ok ?? 0) + Number(attempts[0]?.ok ?? 0);
  const result: SessionFinishResult = {
    actualMinutes: sessionMinutes(s.startedAt.getTime(), now.getTime(), lasts.length ? Math.max(...lasts) : null, s.plannedMinutes),
    accuracy: graded ? correct / graded : null,
  };
  // `ended_at IS NULL` guards against a concurrent finish of the same session.
  const updated = await db.update(studySessions)
    .set({ endedAt: now, actualMinutes: result.actualMinutes, accuracy: result.accuracy, perceivedDifficulty: parsed.data.perceivedDifficulty })
    .where(and(eq(studySessions.id, id), isNull(studySessions.endedAt)))
    .returning({ id: studySessions.id });
  if (!updated.length) return c.json({ message: "Session already finished" }, 409);
  return c.json(result);
});
