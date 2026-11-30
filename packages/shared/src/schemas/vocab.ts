import { z } from "zod";
import { CEFR_LEVELS, ITEM_KINDS, ITEM_STATUSES } from "../enums";

const optText = (max = 2000) => z.string().trim().max(max).optional();

export const SenseInput = z.object({
  /** Present when editing an existing sense: it is updated in place instead of replaced. */
  id: z.string().max(100).optional(),
  definitionEn: optText(),
  translationEs: optText(),
  usageContext: optText(),
  register: z.enum(["formal", "neutral", "informal"]).default("neutral"),
});

export const ExampleInput = z.object({
  /** Present when editing an existing example: keeps its origin and source. */
  id: z.string().max(100).optional(),
  sentenceEn: z.string().trim().min(1).max(1000),
  translationEs: optText(1000),
  contextLabel: optText(200),
});

export const RelationInput = z.object({
  relation: z.enum(["synonym", "antonym", "related", "variation"]),
  term: z.string().trim().min(1).max(200),
});

export const MistakeInput = z.object({
  wrong: z.string().trim().min(1).max(500),
  right: z.string().trim().min(1).max(500),
  explanation: optText(),
});

export const LexicalItemInput = z.object({
  term: z.string().trim().min(1).max(200),
  kind: z.enum(ITEM_KINDS).default("word"),
  pos: optText(100),
  ipa: optText(100),
  audioUrl: z.string().trim().url().max(500).optional(),
  cefr: z.enum(CEFR_LEVELS).optional(),
  notes: optText(),
  origin: z.enum(["manual", "dictionary"]).default("manual"),
  senses: z.array(SenseInput).max(30).default([]),
  examples: z.array(ExampleInput).max(50).default([]),
  relations: z.array(RelationInput).max(100).default([]),
  mistakes: z.array(MistakeInput).max(30).default([]),
});
export type LexicalItemInput = z.infer<typeof LexicalItemInput>;
export type LexicalItemInputData = z.input<typeof LexicalItemInput>;

export const SaveFromContextInput = z.object({
  term: z.string().trim().min(1).max(200),
  sentence: z.string().trim().min(1).max(1000),
  sourceType: z.enum(["reading", "grammar", "manual"]),
  sourceId: z.string().max(100).optional(),
  sourceOffset: z.number().int().min(0).optional(),
});
export type SaveFromContextInput = z.infer<typeof SaveFromContextInput>;

export const VocabListQuery = z.object({
  status: z.enum(ITEM_STATUSES).optional(),
  q: z.string().trim().max(200).optional(),
  pending: z.enum(["1"]).optional(),
});

/** Shape returned by GET /api/dictionary/:term. */
export type DictionaryEntry = {
  ipa?: string;
  audioUrl?: string;
  senses: { pos: string; definitionEn: string }[];
  synonyms: string[];
  antonyms: string[];
};

export type VocabSense = z.infer<typeof SenseInput> & { id: string };
export type VocabItem = {
  id: string; term: string; lemma: string; kind: (typeof ITEM_KINDS)[number];
  pos: string | null; ipa: string | null; audioUrl: string | null;
  cefr: (typeof CEFR_LEVELS)[number] | null; notes: string | null;
  origin: string; status: (typeof ITEM_STATUSES)[number]; createdAt: string;
  senses: { id: string; definitionEn: string | null; translationEs: string | null; usageContext: string | null; register: "formal" | "neutral" | "informal" }[];
  examples: { id: string; senseId: string | null; sentenceEn: string; translationEs: string | null; contextLabel: string | null; origin: string }[];
  relations: { id: string; relation: "synonym" | "antonym" | "related" | "variation"; term: string }[];
  mistakes: { id: string; wrong: string; right: string; explanation: string | null }[];
};
export type VocabListItem = Pick<VocabItem, "id" | "term" | "lemma" | "kind" | "pos" | "ipa" | "cefr" | "status"> & { pending: boolean };
