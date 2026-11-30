import { describe, expect, it } from "vitest";
import { localDayBounds } from "../src/time";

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
