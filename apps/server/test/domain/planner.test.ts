import { describe, expect, it } from "vitest";
import { buildDailyPlan, type PlanInput } from "../../src/domain/planner";

const base: PlanInput = {
  minutes: 25,
  dueCount: 500,
  newAvailable: 30,
  newLimit: 10,
  skills: [
    { skill: "grammar", cefr: "B1", score: 40 },
    { skill: "vocabulary", cefr: "B2", score: 50 },
    { skill: "reading", cefr: "B1", score: 50 },
  ],
  topErrors: [],
  lastSessions: [],
  readingCefr: "B1",
  lastActivityByModule: {},
};

const sum = (plan: { minutes: number }[]) => plan.reduce((a, b) => a + b.minutes, 0);
const block = (plan: ReturnType<typeof buildDailyPlan>, kind: string) => plan.find((b) => b.kind === kind);

describe("buildDailyPlan", () => {
  it("caps reviews at 40% and sums exactly to the budget", () => {
    const plan = buildDailyPlan(base);
    expect(block(plan, "reviews")?.minutes).toBe(10);
    expect(sum(plan)).toBe(25);
    expect(plan.map((b) => b.kind)).toEqual(["reviews", "grammar_reinforcement", "reading", "new_words"]);
  });

  it("uses 12 s per due card below the cap", () => {
    const plan = buildDailyPlan({ ...base, dueCount: 20 });
    expect(block(plan, "reviews")).toMatchObject({ minutes: 4, target: { count: 20 } });
    expect(block(plan, "reviews")?.reasonEs).toContain("20");
    expect(sum(plan)).toBe(25);
  });

  it("has no reviews block with nothing due", () => {
    const plan = buildDailyPlan({ ...base, dueCount: 0 });
    expect(block(plan, "reviews")).toBeUndefined();
    expect(sum(plan)).toBe(25);
  });

  it("points reinforcement to the top error's mapped topic and names the error", () => {
    const plan = buildDailyPlan({ ...base, topErrors: [{ tag: "grammar.verb_tenses.present_perfect_vs_past", count: 4 }] });
    const r = block(plan, "grammar_reinforcement")!;
    expect(r.target?.slug).toBe("verb-tenses");
    expect(r.reasonEs).toContain("Present perfect vs pasado simple");
    expect(r.minutes).toBe(5);
  });

  it("skips unmapped errors and falls back to the weakest of grammar and vocabulary", () => {
    const plan = buildDailyPlan({ ...base, topErrors: [{ tag: "vocab.false_friend", count: 9 }] });
    const r = block(plan, "grammar_reinforcement")!;
    expect(r.target).toEqual({ cefr: "B1" });
    expect(r.reasonEs.toLowerCase()).toContain("gramática");
  });

  it("routes a vocabulary weakness to vocabulary practice, not grammar", () => {
    const skills = [{ skill: "grammar" as const, cefr: "B2" as const, score: 50 }, { skill: "vocabulary" as const, cefr: "B1" as const, score: 70 }];
    const plan = buildDailyPlan({ ...base, skills });
    expect(block(plan, "grammar_reinforcement")).toBeUndefined();
    const v = block(plan, "vocab_reinforcement")!;
    expect(v).toMatchObject({ minutes: 5, target: { cefr: "B1" } });
    expect(v.reasonEs).toContain("vocabulario");
    expect(sum(plan)).toBe(25);
  });

  it("does not call a skill weakest when grammar and vocabulary are level", () => {
    const skills = [{ skill: "grammar" as const, cefr: "B1" as const, score: 50 }, { skill: "vocabulary" as const, cefr: "B1" as const, score: 50 }];
    const r = block(buildDailyPlan({ ...base, skills }), "grammar_reinforcement")!;
    expect(r.target).toEqual({ cefr: "B1" });
    expect(r.reasonEs).not.toContain("más baja");
  });

  it("goes one reading level up after an easy session", () => {
    const plan = buildDailyPlan({ ...base, lastSessions: [{ perceivedDifficulty: 2, accuracy: 0.9 }] });
    expect(block(plan, "reading")?.target?.cefr).toBe("B2");
  });

  it("with fatigue keeps the reading level and halves new words", () => {
    const tired = [{ perceivedDifficulty: 2, accuracy: 0.5 }, { perceivedDifficulty: 4, accuracy: 0.9 }];
    const plan = buildDailyPlan({ ...base, lastSessions: tired });
    expect(block(plan, "reading")?.target?.cefr).toBe("B1");
    expect(block(plan, "new_words")!.target!.count!).toBeLessThanOrEqual(base.newLimit / 2);
    expect(sum(plan)).toBe(25);
  });

  it("does not call one hard session fatigue", () => {
    const plan = buildDailyPlan({ ...base, lastSessions: [{ perceivedDifficulty: 5, accuracy: 0.2 }] });
    expect(block(plan, "new_words")?.target?.count).toBe(10);
  });

  it("switches the remainder to production when no new words are left", () => {
    const plan = buildDailyPlan({ ...base, newAvailable: 0 });
    expect(block(plan, "new_words")).toBeUndefined();
    expect(block(plan, "production")).toBeDefined();
    expect(sum(plan)).toBe(25);
  });

  it.each([15, 25, 40, 60] as const)("sums to %i with no zero-minute blocks", (minutes) => {
    for (const dueCount of [0, 1, 7, 33, 1000]) {
      const plan = buildDailyPlan({ ...base, minutes, dueCount });
      expect(sum(plan)).toBe(minutes);
      expect(plan.every((b) => b.minutes > 0 && Number.isInteger(b.minutes) && b.reasonEs.length > 0)).toBe(true);
    }
  });

  it("mentions days since the last reading when known", () => {
    const now = new Date("2026-11-30T10:00:00Z");
    const plan = buildDailyPlan({ ...base, now, lastActivityByModule: { reading: new Date("2026-11-25T10:00:00Z") } });
    expect(block(plan, "reading")?.reasonEs).toContain("5 días");
  });
});
