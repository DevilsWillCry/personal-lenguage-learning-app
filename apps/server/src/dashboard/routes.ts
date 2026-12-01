import { Hono } from "hono";
import { and, count, desc, eq, gte, isNotNull, isNull, lt, max, ne } from "drizzle-orm";
import {
  CEFR_LEVELS, DashboardQuery, ERROR_TAGS, SKILLS, localDayBounds,
  type CefrLevel, type DashboardResponse, type ErrorTag,
} from "@lla/shared";
import type { AppEnv } from "../app";
import { getDb } from "../db/client";
import { defaultProfileStatements, getProfileSettings } from "../db/profile";
import {
  activityLog, assessments, profile, readingProgress, skillEstimates, srsCards, studySessions,
} from "../db/schema";
import { buildDailyPlan } from "../domain/planner";
import { NEW_REVIEW_ACTIVITY } from "../reviews/queue";
import { labelRecurring, recurringErrorsQuery } from "../errors/recurring";
import { itemStats } from "../vocab/repo";
import { combineWeekly, lastLocalDays, weeklyQueries } from "./weekly";

export const dashboardRoutes = new Hono<AppEnv>();

export const OVERALL_LABEL = "Indicative estimate, not a certification";
/** An unfinished session older than this is treated as abandoned, not active. */
const ACTIVE_SESSION_MS = 12 * 3600 * 1000;

/** Median level of the assessed skills (lower middle on an even count), or null if none is assessed. */
export function overallLevel(skills: { cefr: CefrLevel; confidence: string }[]): CefrLevel | null {
  const idx = skills.filter((s) => s.confidence !== "none").map((s) => CEFR_LEVELS.indexOf(s.cefr)).sort((a, b) => a - b);
  if (!idx.length) return null;
  return CEFR_LEVELS[idx[Math.floor((idx.length - 1) / 2)]!]!;
}

dashboardRoutes.get("/", async (c) => {
  const q = DashboardQuery.safeParse(c.req.query());
  if (!q.success) return c.json({ message: "Invalid input", issues: q.error.issues }, 400);
  const db = getDb(c.env);
  const now = new Date();
  const settings = await getProfileSettings(db);
  const today = localDayBounds(now, settings.timezone);
  const days = lastLocalDays(now, settings.timezone);
  const activeCards = and(eq(srsCards.suspended, false), ne(srsCards.cardType, "audio"));

  const [, , profiles, skillRows, due, fresh, newDone, errors, lastSessions, active, assessed, lastReading, ...week] = await db.batch([
    // First open: make sure the profile and the 7 declared estimates exist.
    ...defaultProfileStatements(db, now),
    db.select().from(profile).limit(1),
    db.select().from(skillEstimates).limit(20),
    db.select({ n: count() }).from(srsCards).where(and(activeCards, ne(srsCards.state, 0), lt(srsCards.due, today.end))),
    // Only "is there enough" matters for the plan, so the scan stops at today's quota. Same pool as the review
    // queue's new cards: vocabulary and grammar.
    db.select({ id: srsCards.id }).from(srsCards)
      .where(and(activeCards, eq(srsCards.state, 0))).limit(Math.max(1, settings.newCardsPerDay)),
    db.select({ n: count() }).from(activityLog)
      .where(and(eq(activityLog.activityType, NEW_REVIEW_ACTIVITY), gte(activityLog.createdAt, today.start), lt(activityLog.createdAt, today.end))),
    recurringErrorsQuery(db, now),
    db.select({ perceivedDifficulty: studySessions.perceivedDifficulty, accuracy: studySessions.accuracy }).from(studySessions)
      .where(isNotNull(studySessions.endedAt)).orderBy(desc(studySessions.startedAt)).limit(2),
    db.select().from(studySessions)
      .where(and(isNull(studySessions.endedAt), gte(studySessions.startedAt, new Date(now.getTime() - ACTIVE_SESSION_MS))))
      .orderBy(desc(studySessions.startedAt)).limit(1),
    db.select({ id: assessments.id }).from(assessments).where(isNotNull(assessments.finishedAt)).limit(1),
    db.select({ at: max(readingProgress.finishedAt) }).from(readingProgress),
    ...weeklyQueries(db, days),
  ]);
  const vocabStats = await itemStats(db, now);

  const p = profiles[0]!;
  const skills = [...skillRows]
    .sort((a, b) => SKILLS.indexOf(a.skill) - SKILLS.indexOf(b.skill))
    .map((s) => ({ skill: s.skill, cefr: s.cefr, score: s.score, confidence: s.confidence, source: s.source }));
  const overall = overallLevel(skills);
  const recurring = labelRecurring(errors);
  const weekly = combineWeekly(days, week[0], week[1], week[2]);
  const readingCefr = skills.find((s) => s.skill === "reading")?.cefr ?? p.declaredLevel;
  const dueToday = due[0]?.n ?? 0;

  const plan = buildDailyPlan({
    minutes: q.data.minutes,
    dueCount: dueToday,
    newAvailable: fresh.length,
    newLimit: Math.max(0, settings.newCardsPerDay - (newDone[0]?.n ?? 0)),
    skills,
    topErrors: recurring.filter((e) => Object.hasOwn(ERROR_TAGS, e.tag)).map((e) => ({ tag: e.tag as ErrorTag, count: e.count })),
    lastSessions,
    readingCefr,
    lastActivityByModule: lastReading[0]?.at ? { reading: lastReading[0].at } : {},
    now,
  });

  const s = active[0];
  const body: DashboardResponse = {
    overall: { cefr: overall ?? p.declaredLevel, label: OVERALL_LABEL, assessed: overall !== null },
    skills,
    goal: { targetLevel: p.targetLevel, dailyMinutes: p.dailyMinutes, professionalGoal: p.professionalGoal },
    studyMinutesWeek: weekly.reduce((a, d) => a + d.minutes, 0),
    vocabStats,
    dueToday,
    recurringErrors: recurring,
    weekly,
    plan,
    hasAssessment: assessed.length > 0,
    activeSession: s ? { id: s.id, startedAt: s.startedAt.toISOString(), plannedMinutes: s.plannedMinutes } : null,
  };
  return c.json(body);
});
