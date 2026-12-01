import { z } from "zod";
import { RATINGS, type CardType } from "../enums";

export const ReviewQueueQuery = z.object({
  limit: z.coerce.number().int().min(1).max(50).default(50),
  /** New cards for this session (the plan's new-words count); still capped by what the daily limit leaves. */
  newLimit: z.coerce.number().int().min(0).optional(),
});

export const ReviewInput = z.object({
  rating: z.enum(RATINGS),
  responseText: z.string().max(2000).optional(),
  responseMs: z.number().int().min(0).max(3_600_000),
  /** Exercise answered (grammar cards): failures are attributed to it and it becomes the card's last exercise. */
  exerciseId: z.string().min(1).max(100).optional(),
  /** Client-generated per answer; resending it never logs or reschedules twice. */
  idempotencyKey: z.string().min(8).max(100),
});
export type ReviewInput = z.infer<typeof ReviewInput>;

export type ReviewResult = { nextDue: string; itemStatus?: string };

/** Front/back content of a card, by modality. */
export type ReviewPromptBody =
  | { kind: "recognition"; term: string; ipa: string | null; example: string | null; meanings: string[] }
  | { kind: "recall"; cue: string; pos: string | null }
  | { kind: "cloze"; sentence: string | null; cue: string | null; translationEs: string | null }
  | { kind: "production"; term: string; meaning: string | null; rubric: string[] }
  | { kind: "reconstruction"; words: string[]; translationEs: string | null }
  | { kind: "grammar"; exerciseType: string; instruction: string | null; text: string; words: string[] | null };

export type ReviewPrompt = {
  cardId: string;
  cardType: CardType;
  /** Lexical item id (vocabulary cards only). */
  itemId?: string;
  /** Exercise shown (grammar cards only). */
  exerciseId?: string;
  prompt: ReviewPromptBody;
  /** Accepted typed answers; absent on self-assessed cards (recognition, production). */
  accepted?: string[];
};

export const PRODUCTION_RUBRIC = ["Did I use it with the correct meaning?", "Is the structure correct?"];
