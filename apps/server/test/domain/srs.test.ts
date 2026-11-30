import { describe, expect, it } from "vitest";
import { newCardState, scheduleReview, shouldUnlockAdvanced } from "../../src/domain/srs";

const t0 = new Date("2026-03-01T10:00:00Z");
const day = 86_400_000;

describe("scheduleReview", () => {
  it("moves a new card out of 'new' on good", () => {
    const { card, log } = scheduleReview(newCardState(t0), "good", t0, 0.9);
    expect(card.state).not.toBe("new");
    expect(card.reps).toBe(1);
    expect(card.lastReview).toEqual(t0);
    expect(log.before.state).toBe("new");
    expect(log.after).toEqual(card);
  });

  it("relearns and counts a lapse on again after review", () => {
    let c = newCardState(t0);
    let now = t0;
    // Graduate to review state.
    for (let i = 0; i < 6 && c.state !== "review"; i++) {
      c = scheduleReview(c, "good", now, 0.9).card;
      now = c.due;
    }
    expect(c.state).toBe("review");
    const lapsed = scheduleReview(c, "again", now, 0.9).card;
    expect(lapsed.lapses).toBe(c.lapses + 1);
    expect(lapsed.state).toBe("relearning");
  });

  it("schedules shorter or equal intervals with higher retention", () => {
    const run = (r: number) => {
      let c = newCardState(t0);
      let now = t0;
      for (let i = 0; i < 5; i++) {
        c = scheduleReview(c, "good", now, r).card;
        now = new Date(c.due.getTime() + day);
      }
      return c.scheduledDays;
    };
    expect(run(0.95)).toBeLessThanOrEqual(run(0.9));
  });

  it("survives a persistence round trip (plain fields only)", () => {
    const a = scheduleReview(newCardState(t0), "good", t0, 0.9).card;
    const b = scheduleReview(JSON.parse(JSON.stringify(a), (k, v) =>
      k === "due" || k === "lastReview" ? (v ? new Date(v) : v) : v), "good", a.due, 0.9).card;
    const direct = scheduleReview(a, "good", a.due, 0.9).card;
    expect(b).toEqual(direct);
  });
});

describe("shouldUnlockAdvanced", () => {
  const s = newCardState(t0);
  it("needs stability >= 3", () => {
    expect(shouldUnlockAdvanced({ ...s, stability: 2.99 })).toBe(false);
    expect(shouldUnlockAdvanced({ ...s, stability: 3 })).toBe(true);
  });
});
