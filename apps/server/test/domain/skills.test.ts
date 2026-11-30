import { describe, expect, it } from "vitest";
import { updateSkillScore } from "../../src/domain/skills";

describe("updateSkillScore", () => {
  it("same level moves 10% toward accuracy", () => {
    expect(updateSkillScore({ cefr: "B1", score: 50 }, 1, "B1")).toEqual({ cefr: "B1", score: 55 });
    expect(updateSkillScore({ cefr: "B1", score: 50 }, 0, "B1")).toEqual({ cefr: "B1", score: 45 });
  });
  it("higher-level item only raises", () => {
    expect(updateSkillScore({ cefr: "B1", score: 50 }, 0, "B2").score).toBe(50);
    expect(updateSkillScore({ cefr: "B1", score: 50 }, 1, "B2").score).toBe(55);
  });
  it("lower-level item only lowers", () => {
    expect(updateSkillScore({ cefr: "B1", score: 50 }, 1, "A2").score).toBe(50);
    expect(updateSkillScore({ cefr: "B1", score: 50 }, 0, "A2").score).toBe(45);
  });
  it("never changes cefr and clamps to 0-100", () => {
    let s = { cefr: "B1" as const, score: 50 };
    for (let i = 0; i < 100; i++) s = updateSkillScore(s, 1, "B1") as typeof s;
    expect(s.cefr).toBe("B1");
    expect(s.score).toBeLessThanOrEqual(100);
    let z = { cefr: "B1" as const, score: 1 };
    for (let i = 0; i < 100; i++) z = updateSkillScore(z, 0, "B1") as typeof z;
    expect(z.score).toBeGreaterThanOrEqual(0);
  });
  it("clamps out-of-range accuracy", () => {
    expect(updateSkillScore({ cefr: "B1", score: 100 }, 5, "B1").score).toBe(100);
  });
});
