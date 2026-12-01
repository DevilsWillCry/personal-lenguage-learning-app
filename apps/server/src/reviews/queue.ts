import { and, asc, count, eq, gte, inArray, lt, ne } from "drizzle-orm";
import { localDayBounds, type CardType, type ReviewPrompt } from "@lla/shared";
import { cardRowToState, type CardStateColumns } from "../db/cards";
import type { DB } from "../db/client";
import { getProfileSettings } from "../db/profile";
import { activityLog, examples, exercises, lexicalItems, senses, srsCards } from "../db/schema";
import { retrievability } from "../domain/srs";
import { buildPrompt, type ItemSource } from "./prompt";

export type QueueCard = { cardId: string; itemId: string; cardType: CardType; due: Date };

/** Activity type logged for the first review of a new card; counts against the daily new limit. */
export const NEW_REVIEW_ACTIVITY = "review_new";
export const REVIEW_ACTIVITY = "review";

export const AUTO_GRADED_EXERCISES = ["cloze", "transform", "reorder"] as const;

/**
 * Picks cards from `pool` (already in priority order) so that no two cards of the same
 * item are adjacent when avoidable, preferring a different card type than the previous one.
 */
function interleave(pool: QueueCard[], last: QueueCard | undefined, out: QueueCard[]): void {
  const rest = [...pool];
  const remaining = new Map<string, number>();
  for (const c of rest) remaining.set(c.itemId, (remaining.get(c.itemId) ?? 0) + 1);
  while (rest.length) {
    let idx = -1;
    // The most frequent item must go now if waiting would force two of its cards together.
    let top: string | undefined;
    let topN = 0;
    for (const [item, n] of remaining) if (n > topN) [top, topN] = [item, n];
    if (top !== undefined && top !== last?.itemId && topN > Math.floor(rest.length / 2)) {
      idx = rest.findIndex((c) => c.itemId === top);
    }
    if (idx < 0) idx = rest.findIndex((c) => c.itemId !== last?.itemId && c.cardType !== last?.cardType);
    if (idx < 0) idx = rest.findIndex((c) => c.itemId !== last?.itemId);
    if (idx < 0) idx = 0;
    const [next] = rest.splice(idx, 1) as [QueueCard];
    const left = remaining.get(next.itemId)! - 1;
    if (left) remaining.set(next.itemId, left);
    else remaining.delete(next.itemId);
    out.push(next);
    last = next;
  }
}

/**
 * Due cards first, in the priority order given (see `orderByRetrievability`), then at most `newLimit - newDoneToday`
 * new cards, interleaved by item and type.
 */
export function buildQueue(due: QueueCard[], fresh: QueueCard[], newLimit: number, newDoneToday: number): QueueCard[] {
  const out: QueueCard[] = [];
  interleave(due, undefined, out);
  interleave(fresh.slice(0, Math.max(0, newLimit - newDoneToday)), out.at(-1), out);
  return out;
}

/** Most due cards read to pick the session's most forgotten ones (SQL keeps the oldest due; JS ranks them). */
export const DUE_SCAN = 200;

/** Lowest FSRS retrievability first (the most forgotten), ties by due date. */
export function orderByRetrievability<T extends CardStateColumns>(rows: T[], now: Date): T[] {
  return rows
    .map((r) => ({ r, p: retrievability(cardRowToState(r), now) }))
    .sort((a, b) => a.p - b.p || a.r.due.getTime() - b.r.due.getTime())
    .map((x) => x.r);
}

const cardCols = {
  id: srsCards.id,
  itemId: srsCards.itemId,
  grammarTopicId: srsCards.grammarTopicId,
  cardType: srsCards.cardType,
  due: srsCards.due,
  lastExerciseId: srsCards.lastExerciseId,
};
type CardRow = { id: string; itemId: string | null; grammarTopicId: string | null; cardType: CardType; due: Date; lastExerciseId: string | null };

const toQueueCard = (r: CardRow): QueueCard => ({
  cardId: r.id, itemId: r.itemId ?? `topic:${r.grammarTopicId}`, cardType: r.cardType, due: r.due,
});

async function loadItemSources(db: DB, itemIds: string[]): Promise<Map<string, ItemSource>> {
  const out = new Map<string, ItemSource>();
  if (!itemIds.length) return out;
  const [items, s, e] = await Promise.all([
    db.select({ id: lexicalItems.id, term: lexicalItems.term, ipa: lexicalItems.ipa, pos: lexicalItems.pos })
      .from(lexicalItems).where(inArray(lexicalItems.id, itemIds)),
    db.select().from(senses).where(inArray(senses.itemId, itemIds)).orderBy(asc(senses.createdAt), asc(senses.id)),
    db.select().from(examples).where(inArray(examples.itemId, itemIds)).orderBy(asc(examples.createdAt), asc(examples.id)),
  ]);
  for (const i of items) out.set(i.id, { term: i.term, ipa: i.ipa, pos: i.pos, senses: [], examples: [] });
  for (const x of s) out.get(x.itemId)?.senses.push({ definitionEn: x.definitionEn, translationEs: x.translationEs });
  for (const x of e) out.get(x.itemId)?.examples.push({ sentenceEn: x.sentenceEn, translationEs: x.translationEs });
  return out;
}

async function loadTopicExercises(db: DB, topicIds: string[]) {
  if (!topicIds.length) return [];
  return db
    .select({ id: exercises.id, type: exercises.type, targetId: exercises.targetId, prompt: exercises.prompt, answer: exercises.answer })
    .from(exercises)
    .where(and(
      eq(exercises.targetType, "topic"),
      inArray(exercises.targetId, topicIds),
      inArray(exercises.type, [...AUTO_GRADED_EXERCISES]),
    ));
}

/**
 * Today's review queue (user's local day): due cards, most forgotten first (lowest FSRS retrievability among the
 * `DUE_SCAN` oldest due), then new cards within the daily limit and, when given, the session's `sessionNewLimit`.
 * Grammar cards get a random auto-gradable exercise of their topic, different from the last one,
 * which is stored as `last_exercise_id`.
 */
export async function loadQueue(db: DB, now: Date, limit: number, sessionNewLimit?: number): Promise<ReviewPrompt[]> {
  const settings = await getProfileSettings(db);
  const { start, end } = localDayBounds(now, settings.timezone);

  const [done] = await db
    .select({ n: count() })
    .from(activityLog)
    .where(and(eq(activityLog.activityType, NEW_REVIEW_ACTIVITY), gte(activityLog.createdAt, start), lt(activityLog.createdAt, end)));
  const newDoneToday = done?.n ?? 0;
  const newRemaining = Math.max(0, Math.min(sessionNewLimit ?? Infinity, settings.newCardsPerDay - newDoneToday));

  const active = and(eq(srsCards.suspended, false), ne(srsCards.cardType, "audio"));
  const dueScan = await db.select().from(srsCards)
    .where(and(active, ne(srsCards.state, 0), lt(srsCards.due, end)))
    .orderBy(asc(srsCards.due)).limit(Math.max(limit, DUE_SCAN));
  const dueRows: CardRow[] = orderByRetrievability(dueScan, now).slice(0, limit);
  const freshRows: CardRow[] = newRemaining > 0
    ? await db.select(cardCols).from(srsCards)
      .where(and(active, eq(srsCards.state, 0)))
      .orderBy(asc(srsCards.due)).limit(Math.min(limit, newRemaining))
    : [];

  const byId = new Map([...dueRows, ...freshRows].map((r) => [r.id, r]));
  const ordered = buildQueue(dueRows.map(toQueueCard), freshRows.map(toQueueCard), newRemaining, 0)
    .slice(0, limit)
    .map((q) => byId.get(q.cardId)!);

  const itemIds = [...new Set(ordered.flatMap((r) => (r.itemId ? [r.itemId] : [])))];
  const topicIds = [...new Set(ordered.flatMap((r) => (r.grammarTopicId ? [r.grammarTopicId] : [])))];
  const [items, topicExercises] = await Promise.all([loadItemSources(db, itemIds), loadTopicExercises(db, topicIds)]);

  const out: ReviewPrompt[] = [];
  const shown: { cardId: string; exerciseId: string }[] = [];
  for (const r of ordered) {
    if (r.itemId) {
      const item = items.get(r.itemId);
      const built = item && buildPrompt(r.cardType, item);
      if (built) out.push({ cardId: r.id, cardType: r.cardType, itemId: r.itemId, ...built });
      continue;
    }
    const candidates = topicExercises
      .filter((x) => x.targetId === r.grammarTopicId)
      .flatMap((x) => {
        const built = buildPrompt(r.cardType, x);
        return built ? [{ id: x.id, built }] : [];
      });
    const fresh = candidates.length > 1 ? candidates.filter((c) => c.id !== r.lastExerciseId) : candidates;
    const pick = fresh[Math.floor(Math.random() * fresh.length)];
    if (!pick) continue;
    out.push({ cardId: r.id, cardType: r.cardType, exerciseId: pick.id, ...pick.built });
    shown.push({ cardId: r.id, exerciseId: pick.id });
  }

  if (shown.length) {
    const [first, ...rest] = shown.map((s) =>
      db.update(srsCards).set({ lastExerciseId: s.exerciseId }).where(eq(srsCards.id, s.cardId)));
    await db.batch([first!, ...rest]);
  }
  return out;
}
