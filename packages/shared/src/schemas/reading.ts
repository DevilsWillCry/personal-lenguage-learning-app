import { z } from "zod";
import { CEFR_LEVELS, ITEM_STATUSES, RATINGS, READING_TOPICS, SOURCE_KINDS } from "../enums";

/** Longest text a user can paste (characters). Longer bodies get a 413. */
export const MAX_READING_CHARS = 60_000;
/** Word-count limits of the library length filter: short < 400, medium < 900, long the rest. */
export const READING_LENGTHS = { short: 400, medium: 900 } as const;

export const ReadingListQuery = z.object({
  cefr: z.enum(CEFR_LEVELS).optional(),
  topic: z.enum(READING_TOPICS).optional(),
  length: z.enum(["short", "medium", "long"]).optional(),
  sourceKind: z.enum(SOURCE_KINDS).optional(),
  maxDifficulty: z.coerce.number().min(0).max(100).optional(),
});
export type ReadingListQuery = z.infer<typeof ReadingListQuery>;

const optText = (max: number) => z.string().trim().max(max).optional().transform((s) => s || undefined);

export const ReadingInput = z.object({
  title: z.string().trim().min(1).max(200),
  body: z.string().trim().min(1).max(MAX_READING_CHARS),
  cefr: z.enum(CEFR_LEVELS).optional(),
  topic: z.enum(READING_TOPICS),
  // http(s) only: the URL is rendered as a link.
  sourceUrl: z.union([z.string().trim().max(500).url().regex(/^https?:\/\//i, "must be an http(s) URL"), z.literal("")])
    .optional().transform((s) => s || undefined),
  license: optText(200),
});
export type ReadingInput = z.input<typeof ReadingInput>;

/** Client-measured time spent; the server clamps what it credits as study time. */
const durationMs = z.number().int().min(0).max(86_400_000).optional();

export const ReadingProgressInput = z.object({
  status: z.enum(["unread", "reading", "done"]),
  position: z.number().int().min(0).max(MAX_READING_CHARS),
  /** Time spent reading, credited (at most 1 h) when the reading becomes done. */
  durationMs,
});
export type ReadingProgressInput = z.infer<typeof ReadingProgressInput>;

export const ExerciseAttemptInput = z.object({
  response: z.string().max(5000),
  selfRating: z.enum(RATINGS).optional(),
  /** Time spent answering, credited as study time (at most 5 min). */
  durationMs,
});
export type ExerciseAttemptInput = z.infer<typeof ExerciseAttemptInput>;

export type ReadingStatus = ReadingProgressInput["status"];

export type ReadingSummary = {
  id: string;
  title: string;
  cefr: (typeof CEFR_LEVELS)[number];
  topic: (typeof READING_TOPICS)[number];
  wordCount: number;
  difficulty: number | null;
  sourceKind: (typeof SOURCE_KINDS)[number];
  status: ReadingStatus;
};

export type ReadingDetail = {
  reading: ReadingSummary & {
    body: string;
    pedagogicalGoal: string | null;
    sourceUrl: string | null;
    license: string | null;
    author: string | null;
  };
  progress: { status: ReadingStatus; position: number };
  /** Lemma -> status of the saved single-word items whose lemma occurs in the text. */
  knownLemmas: Record<string, (typeof ITEM_STATUSES)[number]>;
};

/** An exercise as the client sees it: never its accepted answers. */
export type ActivityExercise = {
  id: string;
  type: string;
  /** comprehension_q | main_idea | open | summary | cloze */
  kind: string;
  text: string;
  options: string[] | null;
};

export type ReadingActivities = {
  questions: ActivityExercise[];
  openQuestion: ActivityExercise | null;
  summary: ActivityExercise;
  clozes: ActivityExercise[];
};

export type AttemptResult = {
  /** null = self-assessed. */
  isCorrect: boolean | null;
  explanation: string | null;
  /** First accepted answer, only after a wrong auto-graded answer. */
  correctAnswer: string | null;
};
