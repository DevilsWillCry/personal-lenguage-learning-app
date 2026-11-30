/** Offset (ms) of `timeZone` from UTC at the given instant. */
function tzOffsetMs(at: Date, timeZone: string): number {
  const parts = new Intl.DateTimeFormat("en-US", {
    timeZone, hourCycle: "h23", year: "numeric", month: "numeric", day: "numeric",
    hour: "numeric", minute: "numeric", second: "numeric",
  }).formatToParts(at);
  const get = (t: string) => Number(parts.find((p) => p.type === t)?.value);
  const asUtc = Date.UTC(get("year"), get("month") - 1, get("day"), get("hour"), get("minute"), get("second"));
  return asUtc - Math.floor(at.getTime() / 1000) * 1000;
}

/** UTC instant of local midnight for the given calendar date in `timeZone`. */
function localMidnight(y: number, m: number, d: number, timeZone: string): Date {
  const wall = Date.UTC(y, m, d);
  let utc = wall - tzOffsetMs(new Date(wall), timeZone);
  utc = wall - tzOffsetMs(new Date(utc), timeZone);
  return new Date(utc);
}

/** Start (inclusive) and end (exclusive) of the user's local day containing `now`. */
export function localDayBounds(now: Date, timeZone: string): { start: Date; end: Date } {
  const local = new Date(now.getTime() + tzOffsetMs(now, timeZone));
  const y = local.getUTCFullYear();
  const m = local.getUTCMonth();
  const d = local.getUTCDate();
  return { start: localMidnight(y, m, d, timeZone), end: localMidnight(y, m, d + 1, timeZone) };
}

/** Local calendar date (YYYY-MM-DD) of `at` in `timeZone`. */
export function localDate(at: Date, timeZone: string): string {
  const local = new Date(at.getTime() + tzOffsetMs(at, timeZone));
  return local.toISOString().slice(0, 10);
}

/**
 * The last `count` local calendar weeks (Monday start, oldest first), ending with the week containing `now`.
 * `date` is the local Monday (YYYY-MM-DD); bounds are DST-safe local midnights.
 */
export function localWeeks(now: Date, timeZone: string, count: number): { date: string; start: Date; end: Date }[] {
  const local = new Date(now.getTime() + tzOffsetMs(now, timeZone));
  const y = local.getUTCFullYear();
  const m = local.getUTCMonth();
  const monday = local.getUTCDate() - ((local.getUTCDay() + 6) % 7);
  const weeks = [];
  for (let i = count - 1; i >= 0; i--) {
    const d = monday - 7 * i;
    weeks.push({
      date: new Date(Date.UTC(y, m, d)).toISOString().slice(0, 10),
      start: localMidnight(y, m, d, timeZone),
      end: localMidnight(y, m, d + 7, timeZone),
    });
  }
  return weeks;
}
