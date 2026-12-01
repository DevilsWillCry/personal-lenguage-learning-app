import { createExecutionContext, createScheduledController, env, SELF, waitOnExecutionContext } from "cloudflare:test";
import { beforeAll, beforeEach, describe, expect, it } from "vitest";
import type { ProgressResponse, SettingsResponse } from "@lla/shared";
import worker from "../src/index";
import { cardStateToRow } from "../src/db/cards";
import { getDb } from "../src/db/client";
import {
  activityLog, assessments, exerciseAttempts, exercises, lexicalItems, readingProgress, readings, reviewLogs, skillEstimateHistory, srsCards,
} from "../src/db/schema";
import { newCardState } from "../src/domain/srs";
import { snapshotSkillEstimates } from "../src/progress/snapshot";

const BASE = "https://example.com";
let cookie = "";

beforeAll(async () => {
  const res = await SELF.fetch(`${BASE}/api/auth/login`, {
    method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ password: "correct horse" }),
  });
  cookie = (res.headers.get("set-cookie") ?? "").split(";")[0]!;
});

beforeEach(async () => {
  for (const t of [
    "review_logs", "activity_log", "error_events", "exercise_attempts", "srs_cards", "lexical_items", "skill_estimate_history",
    "reading_progress", "readings", "exercises",
    "skill_estimates", "assessments", "profile", "cron_state",
  ]) await env.DB.prepare(`DELETE FROM ${t}`).run();
});

function call(path: string, init: RequestInit = {}) {
  return SELF.fetch(`${BASE}${path}`, { ...init, headers: { "Content-Type": "application/json", Cookie: cookie, ...(init.headers ?? {}) } });
}
const put = (path: string, body: unknown) => call(path, { method: "PUT", body: JSON.stringify(body) });
const progress = async () => {
  const res = await call("/api/progress");
  expect(res.status).toBe(200);
  return (await res.json()) as ProgressResponse;
};

describe("settings", () => {
  it("requires a session", async () => {
    expect((await SELF.fetch(`${BASE}/api/settings`)).status).toBe(401);
    expect((await SELF.fetch(`${BASE}/api/progress`)).status).toBe(401);
  });

  it("returns defaults on first open", async () => {
    const res = await call("/api/settings");
    expect(res.status).toBe(200);
    expect(await res.json()).toMatchObject({
      timezone: "Europe/Madrid", requestRetention: 0.9, newCardsPerDay: 10, declaredLevel: "B1", targetLevel: "B2", dailyMinutes: 25,
    });
  });

  it("rejects out-of-range values and unknown time zones", async () => {
    expect((await put("/api/settings", { requestRetention: 0.99 })).status).toBe(400);
    expect((await put("/api/settings", { requestRetention: 0.79 })).status).toBe(400);
    expect((await put("/api/settings", { newCardsPerDay: 51 })).status).toBe(400);
    expect((await put("/api/settings", { newCardsPerDay: -1 })).status).toBe(400);
    expect((await put("/api/settings", { timezone: "Mars/Olympus_Mons" })).status).toBe(400);
    expect((await put("/api/settings", {})).status).toBe(400);
    expect((await put("/api/settings", { unknown: 1 })).status).toBe(400);
  });

  it("saves a partial update", async () => {
    const res = await put("/api/settings", { requestRetention: 0.85, newCardsPerDay: 0, timezone: "America/New_York", professionalGoal: "Tech talks" });
    expect(res.status).toBe(200);
    const s = (await (await call("/api/settings")).json()) as SettingsResponse;
    expect(s).toMatchObject({ requestRetention: 0.85, newCardsPerDay: 0, timezone: "America/New_York", professionalGoal: "Tech talks", targetLevel: "B2" });
  });
});

describe("GET /api/progress", () => {
  async function addLog(cardId: string, rating: "again" | "good", stateBefore: "review" | "learning", at: Date) {
    const before = { ...newCardState(at), state: stateBefore };
    await getDb(env).insert(reviewLogs).values({ cardId, rating, reviewedAt: at, stateBefore: before, stateAfter: before });
  }

  it("retention is the share of non-again reviews of cards that were in review", async () => {
    const db = getDb(env);
    const now = new Date();
    await db.insert(lexicalItems).values({ id: "w1", term: "w1", lemma: "w1" });
    await db.insert(srsCards).values({ id: "c1", itemId: "w1", cardType: "recall", ...cardStateToRow(newCardState(now)), state: 2 });
    for (const r of ["good", "good", "good", "again"] as const) await addLog("c1", r, "review", now);
    // A learning-phase lapse does not count towards retention.
    await addLog("c1", "again", "learning", now);
    const p = await progress();
    expect(p.retentionWeekly).toHaveLength(12);
    expect(p.retentionWeekly.at(-1)).toMatchObject({ pct: 75, reviews: 4 });
    expect(p.retentionWeekly[0]).toMatchObject({ pct: null, reviews: 0 });
  });

  it("reports skills with history, activities, study minutes and assessments", async () => {
    const db = getDb(env);
    const now = new Date();
    await call("/api/profile");
    await db.insert(skillEstimateHistory).values({
      skill: "grammar", cefr: "A2", score: 40, confidence: "low", source: "assessment", createdAt: new Date(now.getTime() - 3 * 86_400_000),
    });
    await db.insert(activityLog).values([
      { module: "reviews", activityType: "review", durationS: 600, createdAt: now },
      { module: "reviews", activityType: "review", durationS: 600, createdAt: now },
      { module: "speaking", activityType: "shadowing", durationS: 0, createdAt: now },
      // Logged by the attempt and reading routes: their activities are counted from their own tables.
      { module: "reading", activityType: "exercise", refId: "ex1", durationS: 60, createdAt: now },
      { module: "reading", activityType: "reading_done", refId: "r1", durationS: 0, createdAt: now },
      { module: "grammar", activityType: "exercise", durationS: 0, createdAt: now },
    ]);
    await db.insert(lexicalItems).values({ id: "w1", term: "w1", lemma: "w1" });
    await db.insert(srsCards).values({ id: "c1", itemId: "w1", cardType: "recall", ...cardStateToRow(newCardState(now)) });
    await addLog("c1", "good", "learning", now);
    await addLog("c1", "again", "learning", now);
    await addLog("c1", "good", "learning", new Date(now.getTime() - 200 * 86_400_000));
    await db.insert(exercises).values({ id: "ex1", type: "cloze", targetType: "item", targetId: "w1", prompt: {}, answer: {}, origin: "template" });
    await db.insert(exerciseAttempts).values({ exerciseId: "ex1", response: "x", createdAt: now });
    await db.insert(readings).values({ id: "r1", title: "R", body: "B.", cefr: "B1", topic: "Technology", sourceKind: "user" });
    await db.insert(readingProgress).values({ readingId: "r1", status: "done", finishedAt: now });
    await db.insert(assessments).values({ kind: "placement", startedAt: now, finishedAt: now, results: { reading: { cefr: "B2", score: 70 } } });

    const p = await progress();
    expect(p.skills).toHaveLength(7);
    const grammar = p.skills.find((s) => s.skill === "grammar")!;
    expect(grammar.history.map((h) => h.cefr)).toEqual(["A2", "B1"]);
    // Counted from each module's own records; activity_log adds modules that have no table of their own.
    expect(p.activitiesCompleted).toEqual({ reviews: 2, exercises: 1, readings: 1, assessments: 1, speaking: 1 });
    expect(p.studyMinutesWeekly).toHaveLength(12);
    expect(p.studyMinutesWeekly.at(-1)!.minutes).toBe(21);
    expect(p.assessments).toHaveLength(1);
    expect(p.assessments[0]!.finishedAt).not.toBeNull();
    expect(p.recurringErrors).toEqual([]);
  });
});

describe("daily skill snapshot", () => {
  const count = async () => (await env.DB.prepare("SELECT count(*) AS n FROM skill_estimate_history").first<{ n: number }>())!.n;

  it("writes one snapshot per skill and local day", async () => {
    await call("/api/profile");
    const now = new Date("2026-06-10T10:00:00Z");
    await snapshotSkillEstimates(env, now);
    await snapshotSkillEstimates(env, new Date(now.getTime() + 3600_000));
    expect(await count()).toBe(7);
    await snapshotSkillEstimates(env, new Date(now.getTime() + 86_400_000));
    expect(await count()).toBe(14);
  });

  it("the cron handler snapshots even without an R2 binding", async () => {
    await call("/api/profile");
    const ctx = createExecutionContext();
    await worker.scheduled(createScheduledController({ scheduledTime: Date.now(), cron: "*/10 3 * * *" }), { ...env, BACKUPS: undefined }, ctx);
    await waitOnExecutionContext(ctx);
    expect(await count()).toBe(7);
  });
});
