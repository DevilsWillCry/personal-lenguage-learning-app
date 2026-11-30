import { z } from "zod";
import { CEFR_LEVELS, EXERCISE_TYPES, GRAMMAR_CATEGORIES, READING_TOPICS, SOURCE_KINDS } from "../enums";
import { ERROR_TAGS } from "../errorTags";

const slug = z.string().regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/, "slug must be lowercase kebab-case");
const nonEmpty = z.string().trim().min(1);
const errorTag = z.string().refine((t) => Object.hasOwn(ERROR_TAGS, t), { message: "unknown errorTag (not in ERROR_TAGS)" });

/** Exercise prompt as the review engine reads it (see server reviews/prompt.ts). */
const ExercisePrompt = z.object({
  text: nonEmpty,
  instruction: z.string().optional(),
  words: z.array(nonEmpty).optional(),
});

const GRADED_TYPES: readonly string[] = ["cloze", "transform", "reorder"];

export const GrammarExercise = z
  .object({
    id: slug,
    type: z.enum(EXERCISE_TYPES),
    prompt: ExercisePrompt,
    answer: z.object({ accepted: z.array(nonEmpty), explanation: z.string().optional() }),
    errorTag: errorTag.optional(),
  })
  .refine((e) => !GRADED_TYPES.includes(e.type) || e.answer.accepted.length > 0, {
    message: "auto-graded exercises need at least one accepted answer",
    path: ["answer", "accepted"],
  });

export const GrammarFrontmatter = z.object({
  slug,
  category: z.enum(GRAMMAR_CATEGORIES),
  cefr: z.enum(CEFR_LEVELS),
  title: nonEmpty,
  order: z.number().int().min(0),
  examples: z.array(z.object({ sentenceEn: nonEmpty, translationEs: z.string().optional(), contextLabel: z.string().optional() })).default([]),
  mistakes: z.array(z.object({ wrong: nonEmpty, right: nonEmpty, explanation: z.string().optional() })).default([]),
  exercises: z.array(GrammarExercise).default([]),
});
export type GrammarFrontmatter = z.infer<typeof GrammarFrontmatter>;

export const ComparisonFile = z.object({
  slug,
  a: nonEmpty,
  b: nonEmpty,
  explanationMd: z.string().default(""),
  pairs: z.array(z.object({ a: nonEmpty, b: nonEmpty, noteEs: z.string().optional() })).default([]),
  topicSlugs: z.array(slug).default([]),
});
export type ComparisonFile = z.infer<typeof ComparisonFile>;

export const ReadingQuestion = z.object({
  id: slug.refine((s) => s !== "open", { message: '"open" is reserved for openQuestion' }),
  type: z.enum(["comprehension_q", "main_idea"]),
  prompt: nonEmpty,
  options: z.array(nonEmpty).min(2).optional(),
  accepted: z.array(nonEmpty).min(1),
  explanation: z.string().optional(),
});

export const ReadingFrontmatter = z.object({
  slug,
  title: nonEmpty,
  cefr: z.enum(CEFR_LEVELS),
  topic: z.enum(READING_TOPICS),
  sourceKind: z.enum(SOURCE_KINDS),
  sourceUrl: z.string().url().optional(),
  license: z.string().optional(),
  author: z.string().optional(),
  pedagogicalGoal: nonEmpty,
  questions: z.array(ReadingQuestion).default([]),
  openQuestion: z.string().optional(),
});
export type ReadingFrontmatter = z.infer<typeof ReadingFrontmatter>;
