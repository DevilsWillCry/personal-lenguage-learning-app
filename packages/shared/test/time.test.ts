import { describe, expect, it } from "vitest";
import { localDate, localDayBounds, localWeeks } from "../src/time";

describe("localDayBounds", () => {
  it("returns the Madrid day containing 00:30 local on 2 March", () => {
    const { start, end } = localDayBounds(new Date("2026-03-01T23:30:00Z"), "Europe/Madrid");
    expect(start.toISOString()).toBe("2026-03-01T23:00:00.000Z");
    expect(end.toISOString()).toBe("2026-03-02T23:00:00.000Z");
  });

  it("handles the spring DST change (23h day)", () => {
    const { start, end } = localDayBounds(new Date("2026-03-29T12:00:00Z"), "Europe/Madrid");
    expect(start.toISOString()).toBe("2026-03-28T23:00:00.000Z");
    expect(end.toISOString()).toBe("2026-03-29T22:00:00.000Z");
    expect((end.getTime() - start.getTime()) / 3_600_000).toBe(23);
  });

  it("handles the autumn DST change (25h day)", () => {
    const { start, end } = localDayBounds(new Date("2026-10-25T12:00:00Z"), "Europe/Madrid");
    expect((end.getTime() - start.getTime()) / 3_600_000).toBe(25);
  });
});

describe("localWeeks", () => {
  it("returns Monday-start local weeks ending with the current one, oldest first", () => {
    // Wednesday 2026-04-01 10:00 Madrid (UTC+2).
    const weeks = localWeeks(new Date("2026-04-01T08:00:00Z"), "Europe/Madrid", 2);
    expect(weeks.map((w) => w.date)).toEqual(["2026-03-23", "2026-03-30"]);
    // The first week spans the spring DST change: 7 days minus one hour.
    expect(weeks[0]!.start.toISOString()).toBe("2026-03-22T23:00:00.000Z");
    expect(weeks[0]!.end.toISOString()).toBe("2026-03-29T22:00:00.000Z");
    expect(weeks[1]!.end.toISOString()).toBe("2026-04-05T22:00:00.000Z");
  });

  it("formats a local date", () => {
    expect(localDate(new Date("2026-03-01T23:30:00Z"), "Europe/Madrid")).toBe("2026-03-02");
  });
});
