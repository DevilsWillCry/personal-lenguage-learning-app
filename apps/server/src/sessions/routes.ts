import { Hono } from "hono";
import { and, count, eq, gte, isNotNull, isNull, lte, sql } from "drizzle-orm";
import { SessionFinishInput, SessionStartInput, type SessionFinishResult } from "@lla/shared";
import type { AppEnv } from "../app";
import { getDb } from "../db/client";
import { exerciseAttempts, reviewLogs, studySessions } from "../db/schema";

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
 * Closes the session: actual minutes = wall time since start; accuracy = correct / graded answers among the
 * reviews and auto-graded exercise attempts inside [started_at, now] (null when there were none). Both range
 * scans use the timestamp indexes.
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
  const [reviews, attempts] = await db.batch([
    db.select({ ok: sql<number>`coalesce(sum(${reviewLogs.wasCorrect}), 0)`, n: count() }).from(reviewLogs)
      .where(and(gte(reviewLogs.reviewedAt, s.startedAt), lte(reviewLogs.reviewedAt, now), isNotNull(reviewLogs.wasCorrect))),
    db.select({ ok: sql<number>`coalesce(sum(${exerciseAttempts.isCorrect}), 0)`, n: count() }).from(exerciseAttempts)
      .where(and(gte(exerciseAttempts.createdAt, s.startedAt), lte(exerciseAttempts.createdAt, now), isNotNull(exerciseAttempts.isCorrect))),
  ]);
  const graded = (reviews[0]?.n ?? 0) + (attempts[0]?.n ?? 0);
  const correct = Number(reviews[0]?.ok ?? 0) + Number(attempts[0]?.ok ?? 0);
  const result: SessionFinishResult = {
    actualMinutes: Math.max(0, Math.round((now.getTime() - s.startedAt.getTime()) / 60_000)),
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
