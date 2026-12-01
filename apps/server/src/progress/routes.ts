import { Hono } from "hono";
import { and, asc, count, desc, gte, inArray, lt, notInArray, sql } from "drizzle-orm";
import {
  localDate, localWeeks, SKILLS,
  type AssessmentResults, type CefrLevel, type ProgressResponse, type Skill,
} from "@lla/shared";
import type { AppEnv } from "../app";
import { getDb } from "../db/client";
import { getProfileSettings } from "../db/profile";
import {
  activityLog, assessments, exerciseAttempts, readingProgress, reviewLogs, skillEstimateHistory, skillEstimates,
} from "../db/schema";
import { bucket, combineWeekly, weeklyQueries } from "../dashboard/weekly";
import { labelRecurring, recurringErrorsQuery } from "../errors/recurring";

export const progressRoutes = new Hono<AppEnv>();

/** Weeks shown by the weekly charts (retention, minutes) and counted for activities. */
export const PROGRESS_WEEKS = 12;
/** Skill history window: about six months of daily snapshots per skill. */
const HISTORY_WEEKS = 26;
const MAX_ASSESSMENTS = 20;
/** activity_log modules whose activities are counted from their own tables. */
const COUNTED_MODULES = ["reviews", "reading", "grammar", "vocab"] as const;

/** Local date formatter that asks Intl once per UTC hour (daily snapshots share their hour), not once per row. */
function localDater(timeZone: string) {
  const cache = new Map<number, string>();
  return (at: Date) => {
    const hour = Math.floor(at.getTime() / 3_600_000);
    let d = cache.get(hour);
    if (d === undefined) {
      d = localDate(at, timeZone);
      cache.set(hour, d);
    }
    return d;
  };
}

type Point = { date: string; cefr: CefrLevel; score: number };

/** Last point per local day, oldest first, with today's point replaced by the current estimate. */
export function skillHistories(
  history: { skill: Skill; cefr: CefrLevel; score: number; createdAt: Date }[],
  current: { skill: Skill; cefr: CefrLevel; score: number }[],
  today: string,
  dateOf: (at: Date) => string,
): ProgressResponse["skills"] {
  const bySkill = new Map<Skill, Map<string, Point>>(SKILLS.map((s) => [s, new Map()]));
  for (const h of history) bySkill.get(h.skill)?.set(dateOf(h.createdAt), { date: dateOf(h.createdAt), cefr: h.cefr, score: h.score });
  for (const c of current) bySkill.get(c.skill)?.set(today, { date: today, cefr: c.cefr, score: c.score });
  return SKILLS.map((skill) => ({
    skill,
    history: [...bySkill.get(skill)!.values()].sort((a, b) => a.date.localeCompare(b.date)),
  }));
}

progressRoutes.get("/", async (c) => {
  const db = getDb(c.env);
  const now = new Date();
  const { timezone } = await getProfileSettings(db);
  const weeks = localWeeks(now, timezone, PROGRESS_WEEKS);
  const from = weeks[0]!.start;
  const to = weeks[weeks.length - 1]!.end;
  const historyFrom = localWeeks(now, timezone, HISTORY_WEEKS)[0]!.start;
  const wk = bucket(reviewLogs.reviewedAt, weeks);

  const [current, history, retention, reviewsDone, exercisesDone, readingsDone, assessmentsDone, modules, errors, assessed, ...week] = await db.batch([
    db.select({ skill: skillEstimates.skill, cefr: skillEstimates.cefr, score: skillEstimates.score }).from(skillEstimates).limit(20),
    // `skill IN (...)` lets the (skill, created_at) index bound the scan to the window.
    db.select({ skill: skillEstimateHistory.skill, cefr: skillEstimateHistory.cefr, score: skillEstimateHistory.score, createdAt: skillEstimateHistory.createdAt })
      .from(skillEstimateHistory)
      .where(and(inArray(skillEstimateHistory.skill, [...SKILLS]), gte(skillEstimateHistory.createdAt, historyFrom)))
      .orderBy(asc(skillEstimateHistory.createdAt))
      .limit(SKILLS.length * HISTORY_WEEKS * 7 * 2),
    // Retention: reviews of cards that were in `review` before the review (snapshot in state_before).
    db.select({ w: wk, n: count(), ok: sql<number>`sum(${reviewLogs.rating} <> 'again')` })
      .from(reviewLogs)
      .where(and(
        gte(reviewLogs.reviewedAt, from), lt(reviewLogs.reviewedAt, to),
        sql`json_extract(${reviewLogs.stateBefore}, '$.state') = 'review'`,
      ))
      .groupBy(wk),
    // Activities completed in the window, each from its own records (indexed ranges except the two small tables).
    db.select({ n: count() }).from(reviewLogs).where(and(gte(reviewLogs.reviewedAt, from), lt(reviewLogs.reviewedAt, to))),
    db.select({ n: count() }).from(exerciseAttempts).where(and(gte(exerciseAttempts.createdAt, from), lt(exerciseAttempts.createdAt, to))),
    db.select({ n: count() }).from(readingProgress).where(and(gte(readingProgress.finishedAt, from), lt(readingProgress.finishedAt, to))),
    db.select({ n: count() }).from(assessments).where(and(gte(assessments.finishedAt, from), lt(assessments.finishedAt, to))),
    // Modules that log activity without a table of their own (reviews, exercise attempts and finished readings are
    // counted above; their activity_log rows only carry study time).
    db.select({ module: activityLog.module, n: count() }).from(activityLog)
      .where(and(gte(activityLog.createdAt, from), lt(activityLog.createdAt, to), notInArray(activityLog.module, [...COUNTED_MODULES])))
      .groupBy(activityLog.module),
    recurringErrorsQuery(db, now, 30, 10),
    db.select().from(assessments).orderBy(desc(assessments.startedAt)).limit(MAX_ASSESSMENTS),
    ...weeklyQueries(db, weeks),
  ]);

  const retentionBy = new Map(retention.map((r) => [Number(r.w), r]));
  const minutes = combineWeekly(weeks, week[0], week[1], week[2]);

  const body: ProgressResponse = {
    skills: skillHistories(history, current, localDate(now, timezone), localDater(timezone)),
    retentionWeekly: weeks.map((w, i) => {
      const r = retentionBy.get(i);
      const n = Number(r?.n ?? 0);
      return { week: w.date, reviews: n, pct: n ? Math.round((100 * Number(r!.ok)) / n) : null };
    }),
    recurringErrors: labelRecurring(errors),
    studyMinutesWeekly: minutes.map((m) => ({ week: m.date, minutes: m.minutes })),
    activitiesCompleted: Object.fromEntries(
      ([
        ["reviews", reviewsDone[0]?.n], ["exercises", exercisesDone[0]?.n], ["readings", readingsDone[0]?.n],
        ["assessments", assessmentsDone[0]?.n], ...modules.map((m) => [m.module, m.n] as const),
      ] as const).map(([k, n]) => [k, Number(n ?? 0)] as const).filter(([, n]) => n > 0),
    ),
    assessments: assessed.map((a) => ({
      id: a.id,
      startedAt: a.startedAt.toISOString(),
      finishedAt: a.finishedAt?.toISOString() ?? null,
      results: (a.results as AssessmentResults | null) ?? null,
    })),
  };
  return c.json(body);
});
