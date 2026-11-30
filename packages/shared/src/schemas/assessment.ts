import { z } from "zod";
import type { CefrLevel, Skill } from "../enums";

/** Answers for one block; yes/no items take a boolean, typed and multiple-choice items a string. */
export const AssessmentAnswersInput = z.object({
  answers: z
    .array(z.object({
      itemId: z.string().min(1).max(120),
      response: z.union([z.boolean(), z.string().max(500)]),
    }))
    .min(1)
    .max(100),
});
export type AssessmentAnswersInput = z.infer<typeof AssessmentAnswersInput>;

/** Next block of the placement test. Never carries answers or real/pseudo flags. `progress` is 0-1. */
export type AssessmentBlock =
  | { step: "vocab_yesno"; progress: number; items: { id: string; word: string }[] }
  | { step: "vocab_recall"; progress: number; items: { id: string; definitionEn: string; firstLetter: string }[] }
  | { step: "grammar"; progress: number; level: CefrLevel; items: { id: string; prompt: string }[] }
  | {
      step: "reading";
      progress: number;
      level: CefrLevel;
      text: { title: string; body: string };
      questions: { id: string; prompt: string; options: string[] }[];
    }
  | { step: "done"; progress: number };

export type AssessmentResults = {
  vocabulary: { cefr: CefrLevel; score: number; estimatedSize: number };
  grammar: { cefr: CefrLevel; score: number; stopAfter?: CefrLevel };
  reading: { cefr: CefrLevel; score: number };
};

export type AssessmentSummary = {
  id: string;
  startedAt: string;
  finishedAt: string | null;
  results: AssessmentResults | null;
};

export type SkillEstimateView = {
  skill: Skill;
  cefr: CefrLevel;
  score: number;
  confidence: "none" | "low" | "medium" | "high";
  source: "declared" | "assessment" | "activity";
  updatedAt: string;
};

export type ProfileResponse = {
  profile: {
    nativeLanguage: string;
    targetLanguage: string;
    declaredLevel: CefrLevel;
    targetLevel: CefrLevel;
    dailyMinutes: number;
    timezone: string;
  };
  skills: SkillEstimateView[];
};
