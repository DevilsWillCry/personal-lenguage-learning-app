import { env, SELF } from "cloudflare:test";
import { beforeAll, beforeEach, describe, expect, it } from "vitest";
import type { DashboardResponse } from "@lla/shared";
import { cardStateToRow } from "../src/db/cards";
import { getDb } from "../src/db/client";
import { errorEvents, grammarTopics, lexicalItems, reviewLogs, srsCards } from "../src/db/schema";
import { newCardState } from "../src/domain/srs";
import { lastLocalDays, weeklyQueries } from "../src/dashboard/weekly";
import { recurringErrors, recurringErrorsQuery } from "../src/errors/recurring";

const BASE = "https://example.com";
const DAY = 24 * 3600 * 1000;
let cookie = "";

beforeAll(async () => {
  const res = await SELF.fetch(`${BASE}/api/auth/login`, {
    method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ password: "correct horse" }),
  });
  cookie = (res.headers.get("set-cookie") ?? "").split(";")[0]!;
});

beforeEach(async () => {
  for (const t of [
    "review_logs", "activity_log", "error_events", "exercise_attempts", "srs_cards", "lexical_items", "grammar_topics", "study_sessions",
    "skill_estimates", "assessments", "profile",
  ]) await env.DB.prepare(`DELETE FROM ${t}`).run();
});

function call(path: string, init: RequestInit = {}) {
  return SELF.fetch(`${BASE}${path}`, { ...init, headers: { "Content-Type": "application/json", Cookie: cookie, ...(init.headers ?? {}) } });
}
const post = (path: string, body: unknown) => call(path, { method: "POST", body: JSON.stringify(body) });
const dashboard = async (minutes = 25) => {
  const res = await call(`/api/dashboard?minutes=${minutes}`);
  expect(res.status).toBe(200);
  return (await res.json()) as DashboardResponse;
};
const madridDate = (d: Date) => new Intl.DateTimeFormat("en-CA", { timeZone: "Europe/Madrid" }).format(d);

async function addDueCard(id: string, due: Date) {
  const db = getDb(env);
  await db.insert(lexicalItems).values({ id, term: id, lemma: id });
  await db.insert(srsCards).values({ id: `${id}-c`, itemId: id, cardType: "recall", ...cardStateToRow(newCardState(due)), state: 2, due });
  return `${id}-c`;
}

describe("GET /api/dashboard", () => {
  it("requires a session and validates minutes", async () => {
    expect((await SELF.fetch(`${BASE}/api/dashboard?minutes=25`)).status).toBe(401);
    expect((await call("/api/dashboard?minutes=30")).status).toBe(400);
    expect((await call("/api/dashboard?minutes=abc")).status).toBe(400);
  });

  it("first open creates the defaults and reports the declared level", async () => {
    const d = await dashboard();
    expect(d.overall).toEqual({ cefr: "B1", label: "Indicative estimate, not a certification", assessed: false });
    expect(d.skills).toHaveLength(7);
    expect(d.skills.every((s) => s.confidence === "none")).toBe(true);
    expect(d.hasAssessment).toBe(false);
    expect(d.dueToday).toBe(0);
    expect(d.recurringErrors).toEqual([]);
    expect(d.plan.reduce((a, b) => a + b.minutes, 0)).toBe(25);
    expect(d.plan.some((b) => b.kind === "reviews")).toBe(false);
    expect(d.goal).toMatchObject({ targetLevel: "B2", dailyMinutes: 25 });
  });

  it("overall level is the median of assessed skills", async () => {
    await dashboard();
    await env.DB.prepare("UPDATE skill_estimates SET cefr = 'B2', confidence = 'medium', source = 'assessment' WHERE skill IN ('grammar', 'vocabulary')").run();
    await env.DB.prepare("UPDATE skill_estimates SET cefr = 'C1', confidence = 'medium', source = 'assessment' WHERE skill = 'reading'").run();
    const d = await dashboard();
    expect(d.overall).toMatchObject({ cefr: "B2", assessed: true });
    expect(d.plan.find((b) => b.kind === "reading")?.target?.cefr).toBe("C1");
  });

  it("ranks recurring errors in the 30-day window", async () => {
    const db = getDb(env);
    const now = Date.now();
    const ev = (errorTag: string, at: number) => ({ skill: "grammar" as const, errorTag, sourceType: "test", sourceId: "t", snippet: "x", createdAt: new Date(at) });
    await db.insert(errorEvents).values([
      ev("grammar.verb_tenses.present_perfect_vs_past", now - 1000),
      ev("grammar.verb_tenses.present_perfect_vs_past", now - DAY),
      ev("grammar.verb_tenses.present_perfect_vs_past", now - 20 * DAY),
      ev("grammar.articles.article_usage", now - 2000),
      ev("grammar.articles.article_usage", now - 40 * DAY),
      ev("grammar.articles.article_usage", now - 41 * DAY),
      ev("grammar.articles.article_usage", now - 42 * DAY),
    ]);
    const d = await dashboard();
    expect(d.recurringErrors).toEqual([
      { tag: "grammar.verb_tenses.present_perfect_vs_past", labelEs: "Present perfect vs pasado simple", count: 3, topicSlug: "verb-tenses" },
      { tag: "grammar.articles.article_usage", labelEs: "Uso de artículos", count: 1, topicSlug: "articles" },
    ]);
    const r = d.plan.find((b) => b.kind === "grammar_reinforcement")!;
    expect(r.target?.slug).toBe("verb-tenses");
    expect(await recurringErrors(db, new Date(now), 30, 1)).toHaveLength(1);
  });

  it("weekly has the 7 local Madrid days, with reviews and session minutes", async () => {
    const now = new Date();
    const cardId = await addDueCard("w1", new Date(now.getTime() - DAY));
    const db = getDb(env);
    await db.insert(reviewLogs).values([
      { cardId, rating: "good", wasCorrect: true, reviewedAt: now },
      { cardId, rating: "again", wasCorrect: false, reviewedAt: new Date(now.getTime() - 2000) },
      { cardId, rating: "good", wasCorrect: true, reviewedAt: new Date(now.getTime() - 10 * DAY) },
    ]);
    await env.DB.prepare("INSERT INTO study_sessions (id, started_at, ended_at, planned_minutes, actual_minutes, created_at) VALUES ('s1', ?, ?, 25, 17, ?)")
      .bind(now.getTime() - 1000, now.getTime(), now.getTime()).run();
    const d = await dashboard();
    expect(d.weekly).toHaveLength(7);
    const expected = Array.from({ length: 7 }, (_, i) => madridDate(new Date(now.getTime() - (6 - i) * DAY)));
    expect(d.weekly.map((w) => w.date)).toEqual(expected);
    expect(d.weekly[6]).toEqual({ date: madridDate(now), minutes: 17, reviews: 2 });
    expect(d.weekly.slice(0, 6).every((w) => w.minutes === 0 && w.reviews === 0)).toBe(true);
    expect(d.studyMinutesWeek).toBe(17);
    expect(d.dueToday).toBe(1);
    expect(d.plan.find((b) => b.kind === "reviews")).toMatchObject({ minutes: 1, target: { count: 1 } });
  });

  it("counts due grammar cards too and offers the assessment flag once one is finished", async () => {
    await env.DB.prepare("INSERT INTO assessments (id, kind, started_at, finished_at, created_at) VALUES ('a1', 'placement', 1, 2, 1)").run();
    const db = getDb(env);
    await db.insert(grammarTopics).values({ id: "gt1", slug: "articles", category: "Articles", cefr: "B1", title: "Articles" });
    await db.insert(srsCards).values({ grammarTopicId: "gt1", cardType: "grammar_cloze", ...cardStateToRow(newCardState(new Date())), state: 2, due: new Date(Date.now() - 1000) });
    const d = await dashboard(15);
    expect(d.hasAssessment).toBe(true);
    expect(d.dueToday).toBe(1);
    expect(d.plan.reduce((a, b) => a + b.minutes, 0)).toBe(15);
  });

  it("counts new grammar cards as available new cards, like the review queue", async () => {
    const db = getDb(env);
    await db.insert(grammarTopics).values({ id: "gt2", slug: "modals", category: "Modal Verbs", cefr: "B1", title: "Modals" });
    await db.insert(srsCards).values({ grammarTopicId: "gt2", cardType: "grammar_cloze", ...cardStateToRow(newCardState(new Date())) });
    const d = await dashboard();
    expect(d.plan.find((b) => b.kind === "new_words")?.target?.count).toBe(1);
  });
});

describe("study sessions", () => {
  it("starts, reports the open session, and finishes with minutes and accuracy", async () => {
    const plan = (await dashboard()).plan;
    const res = await post("/api/sessions", { plannedMinutes: 25, plan });
    expect(res.status).toBe(201);
    const { id } = (await res.json()) as { id: string };
    expect((await dashboard()).activeSession).toMatchObject({ id, plannedMinutes: 25 });

    const started = Date.now() - 12 * 60_000;
    await env.DB.prepare("UPDATE study_sessions SET started_at = ? WHERE id = ?").bind(started, id).run();
    const cardId = await addDueCard("s1", new Date(started));
    const db = getDb(env);
    await db.insert(reviewLogs).values([
      { cardId, rating: "good", wasCorrect: true, reviewedAt: new Date(started + 60_000) },
      { cardId, rating: "good", wasCorrect: true, reviewedAt: new Date(started + 120_000) },
      { cardId, rating: "again", wasCorrect: false, reviewedAt: new Date(started + 180_000) },
      { cardId, rating: "again", wasCorrect: false, reviewedAt: new Date(started - 60_000) },
    ]);

    const fin = await post(`/api/sessions/${id}/finish`, { perceivedDifficulty: 4 });
    expect(fin.status).toBe(200);
    expect(await fin.json()).toMatchObject({ actualMinutes: 3, accuracy: 2 / 3 });
    const row = await env.DB.prepare("SELECT actual_minutes AS m, perceived_difficulty AS p, accuracy AS a, ended_at AS e FROM study_sessions WHERE id = ?")
      .bind(id).first<{ m: number; p: number; a: number; e: number }>();
    expect(row).toMatchObject({ m: 3, p: 4, a: 2 / 3 });
    expect(row!.e).toBeGreaterThan(started);
    expect((await dashboard()).activeSession).toBeNull();

    expect((await post(`/api/sessions/${id}/finish`, { perceivedDifficulty: 3 })).status).toBe(409);
  });

  const startAt = async (plannedMinutes: number, started: number) => {
    const { id } = (await (await post("/api/sessions", { plannedMinutes, plan: [] })).json()) as { id: string };
    await env.DB.prepare("UPDATE study_sessions SET started_at = ? WHERE id = ?").bind(started, id).run();
    return id;
  };

  it("caps a forgotten session at the time of its last activity", async () => {
    const started = Date.now() - 8 * 3600_000;
    const id = await startAt(25, started);
    const cardId = await addDueCard("late", new Date(started));
    await getDb(env).insert(reviewLogs).values([
      { cardId, rating: "good", wasCorrect: true, reviewedAt: new Date(started + 5 * 60_000) },
      { cardId, rating: "again", wasCorrect: false, reviewedAt: new Date(started + 19.5 * 60_000) },
    ]);
    await env.DB.prepare("INSERT INTO activity_log (id, module, activity_type, duration_s, created_at) VALUES ('al1', 'reading', 'read', 60, ?)")
      .bind(started + 10 * 60_000).run();
    const res = await post(`/api/sessions/${id}/finish`, { perceivedDifficulty: 3 });
    expect(await res.json()).toEqual({ actualMinutes: 20, accuracy: 0.5 });
  });

  it("never exceeds twice the planned time even when activity spans longer", async () => {
    const started = Date.now() - 8 * 3600_000;
    const id = await startAt(15, started);
    await env.DB.prepare("INSERT INTO activity_log (id, module, activity_type, duration_s, created_at) VALUES ('al2', 'reviews', 'review', 5, ?)")
      .bind(started + 2 * 3600_000).run();
    expect(await (await post(`/api/sessions/${id}/finish`, { perceivedDifficulty: 3 })).json()).toEqual({ actualMinutes: 30, accuracy: null });
  });

  it("without any activity a late finish counts at most the planned time", async () => {
    const id = await startAt(25, Date.now() - 3 * 3600_000);
    expect(await (await post(`/api/sessions/${id}/finish`, { perceivedDifficulty: 2 })).json()).toEqual({ actualMinutes: 25, accuracy: null });
    const quick = await startAt(25, Date.now() - 4 * 60_000);
    expect(await (await post(`/api/sessions/${quick}/finish`, { perceivedDifficulty: 2 })).json()).toMatchObject({ actualMinutes: 4 });
  });

  it("validates input", async () => {
    expect((await post("/api/sessions", { plannedMinutes: 30, plan: [] })).status).toBe(400);
    expect((await post("/api/sessions", { plannedMinutes: 25, plan: [{ kind: "nope", minutes: 5, reasonEs: "x" }] })).status).toBe(400);
    const { id } = (await (await post("/api/sessions", { plannedMinutes: 15, plan: [] })).json()) as { id: string };
    expect((await post(`/api/sessions/${id}/finish`, { perceivedDifficulty: 6 })).status).toBe(400);
    expect((await post("/api/sessions/ghost/finish", { perceivedDifficulty: 3 })).status).toBe(404);
  });

  it("finished sessions feed fatigue into the plan", async () => {
    for (const k of [1, 2]) {
      await env.DB.prepare("INSERT INTO study_sessions (id, started_at, ended_at, planned_minutes, actual_minutes, perceived_difficulty, accuracy, created_at) VALUES (?, ?, ?, 25, 20, 5, 0.9, ?)")
        .bind(`f${k}`, Date.now() - k * DAY, Date.now() - k * DAY + 1000, Date.now()).run();
    }
    for (let i = 0; i < 10; i++) {
      const db = getDb(env);
      await db.insert(lexicalItems).values({ id: `n${i}`, term: `n${i}`, lemma: `n${i}` });
      await db.insert(srsCards).values({ itemId: `n${i}`, cardType: "recognition", ...cardStateToRow(newCardState(new Date())) });
    }
    const d = await dashboard();
    expect(d.plan.find((b) => b.kind === "new_words")?.target?.count).toBe(5);
  });
});

describe("query plans", () => {
  const explain = async (q: { toSQL: () => { sql: string; params: unknown[] } }) => {
    const { sql, params } = q.toSQL();
    const plan = await env.DB.prepare(`EXPLAIN QUERY PLAN ${sql}`).bind(...params).all<{ detail: string }>();
    return plan.results.map((r) => r.detail).join("\n");
  };

  it("recurring errors and weekly aggregates are range scans on their timestamp indexes", async () => {
    const db = getDb(env);
    expect(await explain(recurringErrorsQuery(db, new Date()))).toContain("error_events_created_idx");
    const [reviews, sessions, activity] = weeklyQueries(db, lastLocalDays(new Date(), "Europe/Madrid"));
    expect(await explain(reviews)).toContain("review_logs_reviewed_idx");
    expect(await explain(sessions)).toContain("study_sessions_started_idx");
    expect(await explain(activity)).toContain("activity_log_created_idx");
  });

  it("weekly days follow Madrid midnights across the DST change", () => {
    const days = lastLocalDays(new Date("2026-10-27T12:00:00Z"), "Europe/Madrid");
    expect(days.map((d) => d.date)).toEqual(["2026-10-21", "2026-10-22", "2026-10-23", "2026-10-24", "2026-10-25", "2026-10-26", "2026-10-27"]);
    expect(days[4]!.end.getTime() - days[4]!.start.getTime()).toBe(25 * 3600 * 1000);
  });
});
