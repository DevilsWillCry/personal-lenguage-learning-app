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

// --- Placement assessment bank (content/assessment/*.json, spec 7.4) ---------

const VOCAB_BANDS = [1000, 2000, 3000, 5000, 8000] as const;
const word = z.string().regex(/^[a-z]+$/, "lowercase letters only");
const unique = (xs: string[]) => new Set(xs).size === xs.length;

export const VocabBankFile = z.object({
  bands: z
    .array(z.object({
      size: z.literal(VOCAB_BANDS),
      real: z.array(word).length(12),
      pseudo: z.array(word).length(4),
      recall: z.array(z.object({ definitionEn: nonEmpty, accepted: z.array(word).min(1) })).min(1),
    }))
    .length(VOCAB_BANDS.length)
    .refine((bs) => VOCAB_BANDS.every((b) => bs.some((x) => x.size === b)), { message: "needs exactly one band per size 1000/2000/3000/5000/8000" })
    .refine((bs) => unique(bs.flatMap((b) => [...b.real, ...b.pseudo])), { message: "a word appears twice in the yes/no lists" })
    // The recall cue shows the first letter, so every accepted answer must share it.
    .refine((bs) => bs.every((b) => b.recall.every((r) => r.accepted.every((a) => a[0] === r.accepted[0]![0]))), {
      message: "recall accepted answers must share their first letter",
    }),
});
export type VocabBankFile = z.infer<typeof VocabBankFile>;

const ASSESSMENT_GRAMMAR_LEVELS = ["A2", "B1", "B2", "C1"] as const;

export const GrammarBankFile = z.object({
  items: z
    .array(z.object({
      id: slug,
      cefr: z.enum(ASSESSMENT_GRAMMAR_LEVELS),
      prompt: nonEmpty.refine((p) => p.includes("___"), { message: 'prompt needs a "___" gap' }),
      accepted: z.array(nonEmpty).min(1),
      errorTag,
    }))
    .refine((xs) => unique(xs.map((x) => x.id)), { message: "duplicate item id" })
    .refine((xs) => ASSESSMENT_GRAMMAR_LEVELS.every((l) => xs.filter((x) => x.cefr === l).length === 6), {
      message: "needs exactly 6 items per level A2/B1/B2/C1",
    }),
});
export type GrammarBankFile = z.infer<typeof GrammarBankFile>;

const ASSESSMENT_READING_LEVELS = ["B1", "B2", "C1"] as const;

export const ReadingBankFile = z.object({
  texts: z
    .array(z.object({
      id: slug,
      cefr: z.enum(ASSESSMENT_READING_LEVELS),
      title: nonEmpty,
      body: nonEmpty,
      questions: z
        .array(z.object({ id: slug, prompt: nonEmpty, options: z.array(nonEmpty).min(2), accepted: z.array(nonEmpty).min(1) })
          .refine((q) => q.accepted.every((a) => q.options.includes(a)), { message: "accepted answers must be options" }))
        .min(4)
        .max(5)
        .refine((qs) => unique(qs.map((q) => q.id)), { message: "duplicate question id" }),
    }))
    .length(3)
    .refine((ts) => ASSESSMENT_READING_LEVELS.every((l) => ts.filter((t) => t.cefr === l).length === 1), {
      message: "needs one text per level B1/B2/C1",
    })
    .refine((ts) => unique(ts.map((t) => t.id)), { message: "duplicate text id" }),
});
export type ReadingBankFile = z.infer<typeof ReadingBankFile>;
