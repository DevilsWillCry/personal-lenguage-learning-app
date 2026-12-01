import { and, asc, eq, getTableColumns, inArray, or, sql } from "drizzle-orm";
import type { SQLiteTable } from "drizzle-orm/sqlite-core";
import {
  lemmaKey, localDayBounds, ITEM_STATUSES,
  type DictionaryEntry, type ItemStatus, type LexicalItemInput, type SaveFromContextInput,
  type VocabItem, type VocabListItem,
} from "@lla/shared";
import { cardStateToRow } from "../db/cards";
import type { DB } from "../db/client";
import {
  commonMistakes, examples, itemRelations, lexicalItems, senses, srsCards,
} from "../db/schema";
import { getProfileSettings } from "../db/profile";
import { newCardState } from "../domain/srs";

const newId = () => crypto.randomUUID();
const nil = <T>(v: T | undefined): T | null => v ?? null;
const MAX_IN = 90; // D1 caps bound parameters per statement (100)

async function dayEnd(db: DB, now: Date): Promise<Date> {
  return localDayBounds(now, (await getProfileSettings(db)).timezone).end;
}

export async function getItem(db: DB, id: string): Promise<VocabItem | null> {
  const [item] = await db.select().from(lexicalItems).where(eq(lexicalItems.id, id));
  if (!item) return null;
  const [s, e, r, m] = await Promise.all([
    db.select().from(senses).where(eq(senses.itemId, id)).orderBy(asc(senses.createdAt), asc(senses.id)),
    db.select().from(examples).where(eq(examples.itemId, id)).orderBy(asc(examples.createdAt), asc(examples.id)),
    db.select().from(itemRelations).where(eq(itemRelations.itemId, id)).orderBy(asc(itemRelations.createdAt), asc(itemRelations.id)),
    db.select().from(commonMistakes)
      .where(and(eq(commonMistakes.targetType, "item"), eq(commonMistakes.targetId, id)))
      .orderBy(asc(commonMistakes.createdAt), asc(commonMistakes.id)),
  ]);
  return {
    id: item.id, term: item.term, lemma: item.lemma, kind: item.kind, pos: item.pos, ipa: item.ipa,
    audioUrl: item.audioUrl, cefr: item.cefr, notes: item.notes, origin: item.origin, status: item.status,
    createdAt: item.createdAt.toISOString(),
    senses: s.map((x) => ({
      id: x.id, definitionEn: x.definitionEn, translationEs: x.translationEs, usageContext: x.usageContext, register: x.register,
    })),
    examples: e.map((x) => ({
      id: x.id, senseId: x.senseId, sentenceEn: x.sentenceEn, translationEs: x.translationEs,
      contextLabel: x.contextLabel, origin: x.origin,
    })),
    relations: r.map((x) => ({ id: x.id, relation: x.relation, term: x.term })),
    mistakes: m.map((x) => ({ id: x.id, wrong: x.wrong, right: x.right, explanation: x.explanation })),
  };
}

export async function findByLemma(db: DB, lemma: string) {
  const [row] = await db.select().from(lexicalItems).where(eq(lexicalItems.lemma, lemma));
  return row ?? null;
}

type ListFilter = { status?: ItemStatus; q?: string; pending?: boolean };

export async function listItems(db: DB, f: ListFilter, now: Date): Promise<VocabListItem[]> {
  const conds = [];
  if (f.status) conds.push(eq(lexicalItems.status, f.status));
  if (f.q) {
    // instr(), not LIKE: D1 rejects LIKE patterns over 50 bytes, and no wildcard escaping is needed.
    const needle = f.q.toLowerCase();
    conds.push(or(
      sql`instr(lower(${lexicalItems.term}), ${needle}) > 0`,
      sql`instr(lower(${lexicalItems.lemma}), ${needle}) > 0`,
    ));
  }
  const end = await dayEnd(db, now);
  if (f.pending) conds.push(pendingExists(end));
  const rows = await db
    .select({ item: lexicalItems, pending: sql<number>`${pendingExists(end)}` })
    .from(lexicalItems)
    .where(conds.length ? and(...conds) : undefined)
    .orderBy(asc(lexicalItems.term));
  return rows.map(({ item: r, pending }): VocabListItem => ({
    id: r.id, term: r.term, lemma: r.lemma, kind: r.kind, pos: r.pos, ipa: r.ipa, cefr: r.cefr, status: r.status,
    pending: !!pending,
  }));
}

/** SQL predicate: item has a non-new, non-suspended card due before `end` (same semantics as `isPending`). */
function pendingExists(end: Date) {
  return sql`EXISTS (SELECT 1 FROM ${srsCards} WHERE ${srsCards.itemId} = ${lexicalItems.id} AND ${srsCards.suspended} = 0 AND ${srsCards.state} <> 0 AND ${srsCards.due} < ${end.getTime()})`;
}

export async function itemStats(db: DB, now: Date): Promise<Record<ItemStatus | "pending", number>> {
  const out = Object.fromEntries([...ITEM_STATUSES, "pending"].map((k) => [k, 0])) as Record<ItemStatus | "pending", number>;
  const rows = await db
    .select({ status: lexicalItems.status, n: sql<number>`count(*)` })
    .from(lexicalItems)
    .groupBy(lexicalItems.status);
  for (const r of rows) out[r.status] = Number(r.n);
  const end = await dayEnd(db, now);
  const [p] = await db
    .select({ n: sql<number>`count(*)` })
    .from(lexicalItems)
    .where(pendingExists(end));
  out.pending = Number(p?.n ?? 0);
  return out;
}

/** Bound parameters a single D1 statement may carry (D1 caps them at 100). */
const MAX_PARAMS = 99;

/**
 * Multi-row inserts split so each statement stays under D1's parameter cap. Rows per statement are derived from
 * the table's column count, an upper bound on the parameters drizzle binds per row.
 */
function chunkedInsert<T extends SQLiteTable>(db: DB, table: T, rows: T["$inferInsert"][]) {
  const perStmt = Math.max(1, Math.floor(MAX_PARAMS / Object.keys(getTableColumns(table)).length));
  const out = [];
  for (let i = 0; i < rows.length; i += perStmt) out.push(db.insert(table).values(rows.slice(i, i + perStmt)));
  return out;
}

function childInserts(db: DB, itemId: string, input: LexicalItemInput) {
  return [
    ...chunkedInsert(db, senses, input.senses.map((s) => ({
      itemId, definitionEn: nil(s.definitionEn), translationEs: nil(s.translationEs),
      usageContext: nil(s.usageContext), register: s.register,
    }))),
    ...chunkedInsert(db, examples, input.examples.map((x) => ({
      itemId, sentenceEn: x.sentenceEn, translationEs: nil(x.translationEs), contextLabel: nil(x.contextLabel),
      origin: "manual" as const,
    }))),
    ...chunkedInsert(db, itemRelations, input.relations.map((r) => ({ itemId, relation: r.relation, term: r.term }))),
    ...chunkedInsert(db, commonMistakes, input.mistakes.map((m) => ({
      targetType: "item" as const, targetId: itemId, wrong: m.wrong, right: m.right, explanation: nil(m.explanation),
    }))),
  ];
}

type BatchItem = Parameters<DB["batch"]>[0][number];

/** Inserts the item, its details and its recognition + recall cards in one batch. */
export async function createItem(db: DB, input: LexicalItemInput, now: Date): Promise<string> {
  const id = newId();
  const state = cardStateToRow(newCardState(now));
  const stmts: BatchItem[] = [
    db.insert(lexicalItems).values({
      id, term: input.term, lemma: lemmaKey(input.term), kind: input.kind, pos: nil(input.pos), ipa: nil(input.ipa),
      audioUrl: nil(input.audioUrl), cefr: nil(input.cefr), notes: nil(input.notes), origin: input.origin, status: "new",
    }),
    ...childInserts(db, id, input),
    db.insert(srsCards).values([
      { itemId: id, cardType: "recognition" as const, ...state },
      { itemId: id, cardType: "recall" as const, ...state },
    ]),
  ];
  await db.batch(stmts as [BatchItem, ...BatchItem[]]);
  return id;
}

/** Replaces item fields and details. Senses/examples with a known id are updated in place; others are dropped or added. */
export async function updateItem(db: DB, id: string, input: LexicalItemInput): Promise<boolean> {
  const existing = await getItem(db, id);
  if (!existing) return false;
  const keepSenses = new Set(input.senses.flatMap((s) => (s.id && existing.senses.some((e) => e.id === s.id) ? [s.id] : [])));
  const keepExamples = new Set(input.examples.flatMap((x) => (x.id && existing.examples.some((e) => e.id === x.id) ? [x.id] : [])));

  const stmts: BatchItem[] = [
    db.update(lexicalItems).set({
      term: input.term, lemma: lemmaKey(input.term), kind: input.kind, pos: nil(input.pos), ipa: nil(input.ipa),
      audioUrl: nil(input.audioUrl), cefr: nil(input.cefr), notes: nil(input.notes),
    }).where(eq(lexicalItems.id, id)),
  ];
  const dropSenses = existing.senses.filter((s) => !keepSenses.has(s.id)).map((s) => s.id);
  const dropExamples = existing.examples.filter((x) => !keepExamples.has(x.id)).map((x) => x.id);
  if (dropSenses.length) stmts.push(db.delete(senses).where(inArray(senses.id, dropSenses.slice(0, MAX_IN))));
  if (dropExamples.length) stmts.push(db.delete(examples).where(inArray(examples.id, dropExamples.slice(0, MAX_IN))));
  for (const s of input.senses) {
    if (s.id && keepSenses.has(s.id)) {
      stmts.push(db.update(senses).set({
        definitionEn: nil(s.definitionEn), translationEs: nil(s.translationEs), usageContext: nil(s.usageContext), register: s.register,
      }).where(and(eq(senses.id, s.id), eq(senses.itemId, id))));
    }
  }
  for (const x of input.examples) {
    if (x.id && keepExamples.has(x.id)) {
      stmts.push(db.update(examples).set({
        sentenceEn: x.sentenceEn, translationEs: nil(x.translationEs), contextLabel: nil(x.contextLabel),
      }).where(and(eq(examples.id, x.id), eq(examples.itemId, id))));
    }
  }
  const fresh: LexicalItemInput = {
    ...input,
    senses: input.senses.filter((s) => !(s.id && keepSenses.has(s.id))),
    examples: input.examples.filter((x) => !(x.id && keepExamples.has(x.id))),
  };
  stmts.push(db.delete(itemRelations).where(eq(itemRelations.itemId, id)));
  stmts.push(db.delete(commonMistakes).where(and(eq(commonMistakes.targetType, "item"), eq(commonMistakes.targetId, id))));
  stmts.push(...childInserts(db, id, fresh));
  await db.batch(stmts as [BatchItem, ...BatchItem[]]);
  return true;
}

export async function deleteItem(db: DB, id: string): Promise<boolean> {
  const existing = await findById(db, id);
  if (!existing) return false;
  // Mistakes are polymorphic (no FK), so they are removed explicitly; the rest cascades.
  await db.batch([
    db.delete(commonMistakes).where(and(eq(commonMistakes.targetType, "item"), eq(commonMistakes.targetId, id))),
    db.delete(lexicalItems).where(eq(lexicalItems.id, id)),
  ]);
  return true;
}

async function findById(db: DB, id: string) {
  const [row] = await db.select({ id: lexicalItems.id }).from(lexicalItems).where(eq(lexicalItems.id, id));
  return row ?? null;
}

/**
 * Saves a word met in context. An existing item (same lemma) only gains an example;
 * otherwise a new item with its cards is created, prefilled from `entry` when given.
 */
export async function saveFromContext(
  db: DB,
  input: SaveFromContextInput,
  entry: DictionaryEntry | null,
  now: Date,
): Promise<{ id: string; created: boolean }> {
  const lemma = lemmaKey(input.term);
  const example = {
    sentenceEn: input.sentence, origin: "saved_context" as const, sourceType: input.sourceType,
    sourceId: nil(input.sourceId), sourceOffset: nil(input.sourceOffset),
  };

  const existing = await findByLemma(db, lemma);
  if (existing) {
    const dup = await db.select({ id: examples.id }).from(examples)
      .where(and(eq(examples.itemId, existing.id), eq(examples.sentenceEn, input.sentence))).limit(1);
    if (dup.length === 0) await db.insert(examples).values({ itemId: existing.id, ...example });
    return { id: existing.id, created: false };
  }

  const id = newId();
  const state = cardStateToRow(newCardState(now));
  const kind = lemma.includes(" ") ? "phrase" : "word";
  const stmts: BatchItem[] = [
    db.insert(lexicalItems).values({
      id, term: lemma, lemma, kind, pos: nil(entry?.senses[0]?.pos || undefined), ipa: nil(entry?.ipa),
      audioUrl: nil(entry?.audioUrl), origin: entry ? "dictionary" : "manual", status: "new",
    }),
    db.insert(examples).values({ itemId: id, ...example }),
    db.insert(srsCards).values([
      { itemId: id, cardType: "recognition" as const, ...state },
      { itemId: id, cardType: "recall" as const, ...state },
    ]),
  ];
  if (entry?.senses.length) {
    stmts.push(db.insert(senses).values(entry.senses.map((s) => ({
      itemId: id, definitionEn: s.definitionEn, usageContext: nil(s.pos || undefined),
    }))));
  }
  const rel = [
    ...(entry?.synonyms ?? []).map((term) => ({ itemId: id, relation: "synonym" as const, term })),
    ...(entry?.antonyms ?? []).map((term) => ({ itemId: id, relation: "antonym" as const, term })),
  ];
  if (rel.length) stmts.push(db.insert(itemRelations).values(rel));
  await db.batch(stmts as [BatchItem, ...BatchItem[]]);
  return { id, created: true };
}
