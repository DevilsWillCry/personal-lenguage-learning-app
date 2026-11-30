export const SKILLS = [
  "reading", "listening", "speaking", "writing", "vocabulary", "grammar", "pronunciation",
] as const;
export type Skill = (typeof SKILLS)[number];

export const CEFR_LEVELS = ["A1", "A2", "B1", "B2", "C1", "C2"] as const;
export type CefrLevel = (typeof CEFR_LEVELS)[number];

export const ITEM_KINDS = ["word", "phrase", "phrasal_verb", "idiom", "collocation"] as const;
export type ItemKind = (typeof ITEM_KINDS)[number];

export const CARD_TYPES = [
  "recognition", "recall", "cloze", "production", "reconstruction", "audio", "grammar_cloze",
] as const;
export type CardType = (typeof CARD_TYPES)[number];

export const ITEM_STATUSES = ["new", "learning", "consolidating", "learned", "mastered", "forgotten"] as const;
export type ItemStatus = (typeof ITEM_STATUSES)[number];

export const READING_TOPICS = [
  "Technology", "Science", "Psychology", "Business", "History", "Culture", "Everyday Life", "Software Development",
] as const;
export type ReadingTopic = (typeof READING_TOPICS)[number];

export const GRAMMAR_CATEGORIES = [
  "Verb Tenses", "Modal Verbs", "Conditionals", "Passive Voice", "Reported Speech", "Prepositions", "Articles",
  "Pronouns", "Adjectives", "Adverbs", "Phrasal Verbs", "Sentence Structure", "Questions", "Connectors",
] as const;
export type GrammarCategory = (typeof GRAMMAR_CATEGORIES)[number];

export const EXERCISE_TYPES = [
  "cloze", "transform", "reorder", "choose_and_justify", "translate", "free_production", "comprehension_q", "open_q",
] as const;
export type ExerciseType = (typeof EXERCISE_TYPES)[number];

/** Where a reading or example came from. */
export const SOURCE_KINDS = ["authentic", "ai_generated", "user"] as const;
export type SourceKind = (typeof SOURCE_KINDS)[number];

export const RATINGS = ["again", "hard", "good", "easy"] as const;
export type Rating = (typeof RATINGS)[number];
