import { sql } from "drizzle-orm";
import {
  check, index, integer, real, sqliteTable, text, uniqueIndex,
} from "drizzle-orm/sqlite-core";
import {
  CARD_TYPES, CEFR_LEVELS, EXERCISE_TYPES, GRAMMAR_CATEGORIES, ITEM_KINDS, ITEM_STATUSES,
  RATINGS, READING_TOPICS, SKILLS, SOURCE_KINDS,
} from "@lla/shared";

const id = () => text("id").primaryKey().$defaultFn(() => crypto.randomUUID());
const ts = (name: string) => integer(name, { mode: "timestamp_ms" });
const createdAt = () => ts("created_at").notNull().$defaultFn(() => new Date());
const bool = (name: string) => integer(name, { mode: "boolean" });

// --- Profile & progress ---------------------------------------------------

export const profile = sqliteTable("profile", {
  id: id(),
  nativeLanguage: text("native_language").notNull().default("es"),
  targetLanguage: text("target_language").notNull().default("en"),
  declaredLevel: text("declared_level", { enum: CEFR_LEVELS }).notNull().default("B1"),
  targetLevel: text("target_level", { enum: CEFR_LEVELS }).notNull().default("B2"),
  professionalGoal: text("professional_goal"),
  dailyMinutes: integer("daily_minutes").notNull().default(25),
  defaultCorrectionMode: text("default_correction_mode").notNull().default("explain"),
  timezone: text("timezone").notNull().default("Europe/Madrid"),
  requestRetention: real("request_retention").notNull().default(0.9),
  newCardsPerDay: integer("new_cards_per_day").notNull().default(10),
  createdAt: createdAt(),
});

export const skillEstimates = sqliteTable("skill_estimates", {
  id: id(),
  skill: text("skill", { enum: SKILLS }).notNull().unique(),
  cefr: text("cefr", { enum: CEFR_LEVELS }).notNull(),
  score: integer("score").notNull().default(50),
  confidence: text("confidence", { enum: ["none", "low", "medium", "high"] }).notNull().default("none"),
  source: text("source", { enum: ["declared", "assessment", "activity"] }).notNull().default("declared"),
  updatedAt: ts("updated_at").notNull().$defaultFn(() => new Date()),
  createdAt: createdAt(),
});

export const skillEstimateHistory = sqliteTable("skill_estimate_history", {
  id: id(),
  skill: text("skill", { enum: SKILLS }).notNull(),
  cefr: text("cefr", { enum: CEFR_LEVELS }).notNull(),
  score: integer("score").notNull(),
  confidence: text("confidence", { enum: ["none", "low", "medium", "high"] }).notNull(),
  source: text("source", { enum: ["declared", "assessment", "activity"] }).notNull(),
  createdAt: createdAt(),
}, (t) => [index("skill_estimate_history_skill_idx").on(t.skill, t.createdAt)]);

export const assessments = sqliteTable("assessments", {
  id: id(),
  kind: text("kind", { enum: ["placement", "periodic"] }).notNull(),
  startedAt: ts("started_at").notNull(),
  finishedAt: ts("finished_at"),
  results: text("results", { mode: "json" }),
  createdAt: createdAt(),
});

/** Placement test bank, loaded by the seed from content/assessment/ (content table). */
export const assessmentItems = sqliteTable("assessment_items", {
  /** Stable id from content, e.g. `vocab:yn:2000:garden`, `grammar:b1-for`, `reading:b2-remote-work:q1`. */
  id: text("id").primaryKey(),
  section: text("section", { enum: ["vocab", "grammar", "reading"] }).notNull(),
  kind: text("kind", { enum: ["yesno", "recall", "grammar", "reading_text", "reading_question"] }).notNull(),
  /** Frequency band (vocab only). */
  band: integer("band"),
  cefr: text("cefr", { enum: CEFR_LEVELS }),
  /** Presentation order inside its block. */
  position: integer("position").notNull().default(0),
  /** Item content and its answers; never sent to the client as-is. */
  data: text("data", { mode: "json" }).notNull(),
  createdAt: createdAt(),
}, (t) => [index("assessment_items_section_idx").on(t.section, t.position)]);

/** One answer per (assessment, item); re-answering replaces it until the assessment is finished. */
export const assessmentAnswers = sqliteTable("assessment_answers", {
  id: id(),
  assessmentId: text("assessment_id").notNull().references(() => assessments.id, { onDelete: "cascade" }),
  /** No FK: bank rows can be replaced by a re-seed; scoring skips answers whose item is gone. */
  itemId: text("item_id").notNull(),
  response: text("response").notNull(),
  correct: bool("correct").notNull(),
  createdAt: createdAt(),
}, (t) => [uniqueIndex("assessment_answers_uq").on(t.assessmentId, t.itemId)]);

export const studySessions = sqliteTable("study_sessions", {
  id: id(),
  startedAt: ts("started_at").notNull(),
  endedAt: ts("ended_at"),
  plannedMinutes: integer("planned_minutes"),
  actualMinutes: integer("actual_minutes"),
  perceivedDifficulty: integer("perceived_difficulty"),
  /** Share of correct graded answers (reviews + exercises) during the session; null if none. Set on finish. */
  accuracy: real("accuracy"),
  plan: text("plan", { mode: "json" }),
  createdAt: createdAt(),
}, (t) => [
  check("study_sessions_difficulty_chk", sql`${t.perceivedDifficulty} IS NULL OR ${t.perceivedDifficulty} BETWEEN 1 AND 5`),
  index("study_sessions_started_idx").on(t.startedAt),
]);

export const activityLog = sqliteTable("activity_log", {
  id: id(),
  module: text("module").notNull(),
  activityType: text("activity_type").notNull(),
  refId: text("ref_id"),
  durationS: integer("duration_s"),
  score: real("score"),
  createdAt: createdAt(),
}, (t) => [index("activity_log_created_idx").on(t.createdAt)]);

// --- Vocabulary -----------------------------------------------------------

export const lexicalItems = sqliteTable("lexical_items", {
  id: id(),
  term: text("term").notNull(),
  /** Normalized/lemmatized term, used for dedup. */
  lemma: text("lemma").notNull(),
  kind: text("kind", { enum: ITEM_KINDS }).notNull().default("word"),
  pos: text("pos"),
  ipa: text("ipa"),
  audioUrl: text("audio_url"),
  cefr: text("cefr", { enum: CEFR_LEVELS }),
  notes: text("notes"),
  origin: text("origin", { enum: ["manual", "dictionary", "ai", "seed"] }).notNull().default("manual"),
  status: text("status", { enum: ITEM_STATUSES }).notNull().default("new"),
  createdAt: createdAt(),
}, (t) => [uniqueIndex("lexical_items_lemma_uq").on(t.lemma)]);

export const senses = sqliteTable("senses", {
  id: id(),
  itemId: text("item_id").notNull().references(() => lexicalItems.id, { onDelete: "cascade" }),
  definitionEn: text("definition_en"),
  translationEs: text("translation_es"),
  usageContext: text("usage_context"),
  register: text("register", { enum: ["formal", "neutral", "informal"] }).notNull().default("neutral"),
  createdAt: createdAt(),
}, (t) => [index("senses_item_idx").on(t.itemId)]);

export const examples = sqliteTable("examples", {
  id: id(),
  itemId: text("item_id").notNull().references(() => lexicalItems.id, { onDelete: "cascade" }),
  senseId: text("sense_id").references(() => senses.id, { onDelete: "set null" }),
  sentenceEn: text("sentence_en").notNull(),
  translationEs: text("translation_es"),
  contextLabel: text("context_label"),
  origin: text("origin", { enum: ["saved_context", "dictionary", "manual", "ai", "seed"] }).notNull().default("manual"),
  sourceType: text("source_type"),
  sourceId: text("source_id"),
  sourceOffset: integer("source_offset"),
  createdAt: createdAt(),
}, (t) => [index("examples_item_idx").on(t.itemId)]);

export const itemRelations = sqliteTable("item_relations", {
  id: id(),
  itemId: text("item_id").notNull().references(() => lexicalItems.id, { onDelete: "cascade" }),
  relation: text("relation", { enum: ["synonym", "antonym", "related", "variation"] }).notNull(),
  term: text("term").notNull(),
  relatedItemId: text("related_item_id").references(() => lexicalItems.id, { onDelete: "set null" }),
  createdAt: createdAt(),
}, (t) => [index("item_relations_item_idx").on(t.itemId)]);

export const commonMistakes = sqliteTable("common_mistakes", {
  id: id(),
  targetType: text("target_type", { enum: ["item", "grammar_topic"] }).notNull(),
  targetId: text("target_id").notNull(),
  wrong: text("wrong").notNull(),
  right: text("right").notNull(),
  explanation: text("explanation"),
  createdAt: createdAt(),
}, (t) => [index("common_mistakes_target_idx").on(t.targetType, t.targetId)]);

// --- Grammar --------------------------------------------------------------

export const grammarTopics = sqliteTable("grammar_topics", {
  id: id(),
  slug: text("slug").notNull().unique(),
  category: text("category", { enum: GRAMMAR_CATEGORIES }).notNull(),
  cefr: text("cefr", { enum: CEFR_LEVELS }).notNull(),
  title: text("title").notNull(),
  explanationMd: text("explanation_md").notNull().default(""),
  structureMd: text("structure_md").notNull().default(""),
  contrastsMd: text("contrasts_md").notNull().default(""),
  situationsMd: text("situations_md").notNull().default(""),
  order: integer("order").notNull().default(0),
  createdAt: createdAt(),
});

export const grammarExamples = sqliteTable("grammar_examples", {
  id: id(),
  topicId: text("topic_id").notNull().references(() => grammarTopics.id, { onDelete: "cascade" }),
  sentenceEn: text("sentence_en").notNull(),
  translationEs: text("translation_es"),
  contextLabel: text("context_label"),
  createdAt: createdAt(),
}, (t) => [index("grammar_examples_topic_idx").on(t.topicId)]);

export const comparisons = sqliteTable("comparisons", {
  id: id(),
  slug: text("slug").notNull().unique(),
  a: text("a").notNull(),
  b: text("b").notNull(),
  explanationMd: text("explanation_md").notNull().default(""),
  /** JSON array of contrastive example pairs. */
  examples: text("examples", { mode: "json" }),
  /** JSON array of grammar topic ids. */
  topicIds: text("topic_ids", { mode: "json" }),
  createdAt: createdAt(),
});

// --- SRS ------------------------------------------------------------------

export const srsCards = sqliteTable("srs_cards", {
  id: id(),
  itemId: text("item_id").references(() => lexicalItems.id, { onDelete: "cascade" }),
  grammarTopicId: text("grammar_topic_id").references(() => grammarTopics.id, { onDelete: "cascade" }),
  cardType: text("card_type", { enum: CARD_TYPES }).notNull(),
  /** Last exercise shown, so grammar cards do not repeat it. */
  lastExerciseId: text("last_exercise_id"),
  due: ts("due").notNull(),
  stability: real("stability").notNull().default(0),
  difficulty: real("difficulty").notNull().default(0),
  elapsedDays: integer("elapsed_days").notNull().default(0),
  scheduledDays: integer("scheduled_days").notNull().default(0),
  learningSteps: integer("learning_steps").notNull().default(0),
  reps: integer("reps").notNull().default(0),
  lapses: integer("lapses").notNull().default(0),
  state: integer("state").notNull().default(0),
  lastReview: ts("last_review"),
  suspended: bool("suspended").notNull().default(false),
  createdAt: createdAt(),
}, (t) => [
  check("srs_cards_target_chk", sql`(${t.itemId} IS NULL) <> (${t.grammarTopicId} IS NULL)`),
  uniqueIndex("srs_cards_item_type_uq").on(t.itemId, t.cardType),
  uniqueIndex("srs_cards_topic_type_uq").on(t.grammarTopicId, t.cardType),
  index("srs_cards_due_idx").on(t.due),
]);

export const reviewLogs = sqliteTable("review_logs", {
  id: id(),
  cardId: text("card_id").notNull().references(() => srsCards.id, { onDelete: "cascade" }),
  rating: text("rating", { enum: RATINGS }).notNull(),
  responseText: text("response_text"),
  wasCorrect: bool("was_correct"),
  responseMs: integer("response_ms"),
  reviewedAt: ts("reviewed_at").notNull(),
  /** FSRS card snapshots before/after the review. */
  stateBefore: text("state_before", { mode: "json" }),
  stateAfter: text("state_after", { mode: "json" }),
  createdAt: createdAt(),
}, (t) => [index("review_logs_card_idx").on(t.cardId, t.reviewedAt), index("review_logs_reviewed_idx").on(t.reviewedAt)]);

export const reviewIdempotency = sqliteTable("review_idempotency", {
  key: text("key").primaryKey(),
  cardId: text("card_id").notNull(),
  createdAt: createdAt(),
}, (t) => [index("review_idempotency_created_idx").on(t.createdAt)]);

// --- Exercises & errors ---------------------------------------------------

export const exercises = sqliteTable("exercises", {
  id: id(),
  type: text("type", { enum: EXERCISE_TYPES }).notNull(),
  targetType: text("target_type", { enum: ["item", "topic", "reading"] }).notNull(),
  targetId: text("target_id").notNull(),
  cefr: text("cefr", { enum: CEFR_LEVELS }),
  prompt: text("prompt", { mode: "json" }).notNull(),
  answer: text("answer", { mode: "json" }).notNull(),
  origin: text("origin", { enum: ["seed", "template", "ai"] }).notNull().default("seed"),
  validated: bool("validated").notNull().default(false),
  createdAt: createdAt(),
}, (t) => [index("exercises_target_idx").on(t.targetType, t.targetId)]);

export const exerciseAttempts = sqliteTable("exercise_attempts", {
  id: id(),
  exerciseId: text("exercise_id").notNull().references(() => exercises.id, { onDelete: "cascade" }),
  response: text("response"),
  /** null = self-assessed or pending AI. */
  isCorrect: bool("is_correct"),
  selfRating: text("self_rating", { enum: RATINGS }),
  feedback: text("feedback"),
  verifiedUseItemId: text("verified_use_item_id"),
  createdAt: createdAt(),
}, (t) => [
  index("exercise_attempts_exercise_idx").on(t.exerciseId),
  index("exercise_attempts_created_idx").on(t.createdAt),
  index("exercise_attempts_verified_idx").on(t.verifiedUseItemId),
]);

export const errorEvents = sqliteTable("error_events", {
  id: id(),
  skill: text("skill", { enum: SKILLS }).notNull(),
  errorTag: text("error_tag").notNull(),
  targetType: text("target_type"),
  targetId: text("target_id"),
  sourceType: text("source_type"),
  sourceId: text("source_id"),
  snippet: text("snippet"),
  correction: text("correction"),
  createdAt: createdAt(),
}, (t) => [index("error_events_tag_idx").on(t.errorTag, t.createdAt), index("error_events_created_idx").on(t.createdAt)]);

// --- Reading --------------------------------------------------------------

export const readings = sqliteTable("readings", {
  id: id(),
  title: text("title").notNull(),
  body: text("body").notNull(),
  cefr: text("cefr", { enum: CEFR_LEVELS }).notNull(),
  topic: text("topic", { enum: READING_TOPICS }).notNull(),
  wordCount: integer("word_count").notNull().default(0),
  difficulty: real("difficulty"),
  pedagogicalGoal: text("pedagogical_goal"),
  sourceKind: text("source_kind", { enum: SOURCE_KINDS }).notNull().default("authentic"),
  sourceUrl: text("source_url"),
  license: text("license"),
  author: text("author"),
  createdAt: createdAt(),
});

export const readingProgress = sqliteTable("reading_progress", {
  id: id(),
  readingId: text("reading_id").notNull().unique().references(() => readings.id, { onDelete: "cascade" }),
  status: text("status", { enum: ["unread", "reading", "done"] }).notNull().default("unread"),
  position: integer("position").notNull().default(0),
  finishedAt: ts("finished_at"),
  createdAt: createdAt(),
});

// --- Infra ----------------------------------------------------------------

export const aiInteractions = sqliteTable("ai_interactions", {
  id: id(),
  provider: text("provider").notNull(),
  model: text("model"),
  purpose: text("purpose").notNull(),
  inputTokens: integer("input_tokens"),
  outputTokens: integer("output_tokens"),
  costEstimate: real("cost_estimate"),
  status: text("status").notNull(),
  latencyMs: integer("latency_ms"),
  createdAt: createdAt(),
});

export const loginAttempts = sqliteTable("login_attempts", {
  id: id(),
  at: ts("at").notNull().$defaultFn(() => new Date()),
  ok: bool("ok").notNull(),
}, (t) => [index("login_attempts_at_idx").on(t.at)]);

/**
 * Progress of the chunked R2 backup (single row, id `current`). A set started on `date` continues across cron
 * runs (and nights) until every user table is written; `done_at` marks it complete.
 */
export const backupState = sqliteTable("backup_state", {
  id: text("id").primaryKey(),
  date: text("date").notNull(),
  tableIdx: integer("table_idx").notNull().default(0),
  cursor: text("cursor"),
  /** JSON: per-table `{ rows, chunks: string[] }` written so far. */
  progress: text("progress", { mode: "json" }).notNull(),
  startedAt: ts("started_at").notNull(),
  doneAt: ts("done_at"),
});

/** Last local date (YYYY-MM-DD) each once-a-day cron job completed (id `daily`: snapshot + pruning). */
export const cronState = sqliteTable("cron_state", {
  id: text("id").primaryKey(),
  date: text("date").notNull(),
});
