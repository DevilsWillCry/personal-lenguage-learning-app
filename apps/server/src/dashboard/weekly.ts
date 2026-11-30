import { and, count, gte, isNotNull, lt, sql, sum, type SQL } from "drizzle-orm";
import type { SQLiteColumn } from "drizzle-orm/sqlite-core";
import { localDayBounds } from "@lla/shared";
import type { DB } from "../db/client";
import { activityLog, reviewLogs, studySessions } from "../db/schema";

export const WEEK_DAYS = 7;

export type Day = { date: string; start: Date; end: Date };

function localDate(at: Date, timeZone: string): string {
  const parts = new Intl.DateTimeFormat("en-US", { timeZone, year: "numeric", month: "2-digit", day: "2-digit" }).formatToParts(at);
  const get = (t: string) => parts.find((p) => p.type === t)!.value;
  return `${get("year")}-${get("month")}-${get("day")}`;
}

/** The last 7 local days (oldest first), ending with the day containing `now`. */
export function lastLocalDays(now: Date, timeZone: string): Day[] {
  const days: Day[] = [];
  let at = now;
  for (let i = 0; i < WEEK_DAYS; i++) {
    const { start, end } = localDayBounds(at, timeZone);
    days.unshift({ date: localDate(start, timeZone), start, end });
    at = new Date(start.getTime() - 1);
  }
  return days;
}

/** Day index (0..6) of a timestamp column, for rows already restricted to the week. */
function bucket(col: SQLiteColumn, days: Day[]): SQL<number> {
  const whens = days.slice(1).map((d, i) => sql`WHEN ${col} < ${d.start.getTime()} THEN ${i}`);
  return sql<number>`CASE ${sql.join(whens, sql` `)} ELSE ${days.length - 1} END`;
}

/**
 * Unexecuted per-day aggregates for the week. Each is a range scan on its timestamp index:
 * review counts, finished-session minutes (by start day) and logged activity seconds.
 */
export function weeklyQueries(db: DB, days: Day[]) {
  const from = days[0]!.start;
  const to = days[days.length - 1]!.end;
  const rd = bucket(reviewLogs.reviewedAt, days);
  const sd = bucket(studySessions.startedAt, days);
  const ad = bucket(activityLog.createdAt, days);
  return [
    db.select({ d: rd, n: count() }).from(reviewLogs)
      .where(and(gte(reviewLogs.reviewedAt, from), lt(reviewLogs.reviewedAt, to))).groupBy(rd),
    db.select({ d: sd, n: sum(studySessions.actualMinutes) }).from(studySessions)
      .where(and(gte(studySessions.startedAt, from), lt(studySessions.startedAt, to), isNotNull(studySessions.actualMinutes))).groupBy(sd),
    db.select({ d: ad, n: sum(activityLog.durationS) }).from(activityLog)
      .where(and(gte(activityLog.createdAt, from), lt(activityLog.createdAt, to))).groupBy(ad),
  ] as const;
}

type Row = { d: number; n: number | string | null };

/**
 * Minutes per day = max(finished-session minutes, logged activity minutes): activity inside a session is
 * already part of that session's minutes, so taking the larger avoids counting it twice, while days with
 * activity but no session still show time.
 */
export function combineWeekly(days: Day[], reviews: Row[], sessionMinutes: Row[], activitySeconds: Row[]) {
  const per = (rows: Row[]) => {
    const out = new Array<number>(days.length).fill(0);
    for (const r of rows) out[Number(r.d)] = Number(r.n ?? 0);
    return out;
  };
  const rv = per(reviews);
  const sm = per(sessionMinutes);
  const as = per(activitySeconds);
  return days.map((d, i) => ({ date: d.date, minutes: Math.max(sm[i]!, Math.round(as[i]! / 60)), reviews: rv[i]! }));
}
