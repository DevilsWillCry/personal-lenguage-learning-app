import { z } from "zod";
import { CEFR_LEVELS, GRAMMAR_CATEGORIES, type CefrLevel, type GrammarCategory } from "../enums";

export const GrammarListQuery = z.object({
  category: z.enum(GRAMMAR_CATEGORIES).optional(),
  cefr: z.enum(CEFR_LEVELS).optional(),
});
export type GrammarListQuery = z.infer<typeof GrammarListQuery>;

/** Content slug as used in URLs (same shape the seed enforces). */
export const ContentSlug = z.string().regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/).max(100);

export type GrammarTopicSummary = {
  slug: string;
  title: string;
  cefr: CefrLevel;
  inSrs: boolean;
  /** Share of correct answers among the latest graded attempts (0..1); null before any attempt. */
  accuracy: number | null;
};
export type GrammarIndex = { categories: { category: GrammarCategory; topics: GrammarTopicSummary[] }[] };

/** An exercise as served to the learner: never carries the accepted answers. */
export type GrammarExerciseView = { id: string; type: string; text: string; instruction: string | null; words: string[] | null };

export type GrammarDetail = {
  topic: {
    slug: string; title: string; category: GrammarCategory; cefr: CefrLevel;
    explanationMd: string; structureMd: string; contrastsMd: string; situationsMd: string;
  };
  examples: { id: string; sentenceEn: string; translationEs: string | null; contextLabel: string | null }[];
  mistakes: { id: string; wrong: string; right: string; explanation: string | null }[];
  exercises: GrammarExerciseView[];
  freeProduction: { id: string; text: string } | null;
  inSrs: boolean;
};

export type ComparisonPair = { a: string; b: string; noteEs?: string };
export type ComparisonSummary = { slug: string; a: string; b: string };
export type ComparisonDetail = ComparisonSummary & {
  explanationMd: string;
  pairs: ComparisonPair[];
  topics: { slug: string; title: string }[];
};
