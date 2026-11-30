import type { Skill } from "./enums";

export type ErrorTagInfo = {
  skill: Skill;
  labelEs: string;
  grammarTopicSlug?: string;
  comparisonSlug?: string;
};

/** Controlled error taxonomy. Grammar keys: grammar.<category_snake_case>.<name>. */
const TAGS = {
  "grammar.verb_tenses.present_perfect_vs_past": { skill: "grammar", labelEs: "Present perfect vs pasado simple", grammarTopicSlug: "present-perfect-vs-past-simple", comparisonSlug: "present-perfect-vs-past-simple" },
  "grammar.verb_tenses.since_vs_for": { skill: "grammar", labelEs: "Since vs for", grammarTopicSlug: "present-perfect-vs-past-simple", comparisonSlug: "since-vs-for" },
  "grammar.verb_tenses.used_to_vs_would": { skill: "grammar", labelEs: "Used to vs would (hábitos pasados)", grammarTopicSlug: "used-to-and-would", comparisonSlug: "used-to-vs-would" },
  "grammar.verb_tenses.will_vs_going_to": { skill: "grammar", labelEs: "Will vs going to", grammarTopicSlug: "future-forms", comparisonSlug: "will-vs-going-to" },
  "grammar.verb_tenses.tense_choice": { skill: "grammar", labelEs: "Elección de tiempo verbal", grammarTopicSlug: "verb-tenses" },
  "grammar.modal_verbs.would_vs_could": { skill: "grammar", labelEs: "Would vs could", grammarTopicSlug: "would-and-could", comparisonSlug: "would-vs-could" },
  "grammar.modal_verbs.must_vs_have_to": { skill: "grammar", labelEs: "Must vs have to", grammarTopicSlug: "must-and-have-to", comparisonSlug: "must-vs-have-to" },
  "grammar.modal_verbs.modal_form": { skill: "grammar", labelEs: "Forma del verbo modal", grammarTopicSlug: "modal-verbs" },
  "grammar.conditionals.conditional_form": { skill: "grammar", labelEs: "Forma del condicional", grammarTopicSlug: "conditionals" },
  "grammar.passive_voice.passive_form": { skill: "grammar", labelEs: "Voz pasiva", grammarTopicSlug: "passive-voice" },
  "grammar.reported_speech.say_vs_tell": { skill: "grammar", labelEs: "Say vs tell", grammarTopicSlug: "reported-speech", comparisonSlug: "say-vs-tell" },
  "grammar.reported_speech.backshift": { skill: "grammar", labelEs: "Cambio de tiempos en estilo indirecto", grammarTopicSlug: "reported-speech" },
  "grammar.prepositions.wrong_preposition": { skill: "grammar", labelEs: "Preposición incorrecta", grammarTopicSlug: "prepositions" },
  "grammar.articles.article_usage": { skill: "grammar", labelEs: "Uso de artículos", grammarTopicSlug: "articles" },
  "grammar.pronouns.there_is_vs_it_is": { skill: "grammar", labelEs: "There is vs it is", grammarTopicSlug: "there-is-and-it-is", comparisonSlug: "there-is-vs-it-is" },
  "grammar.pronouns.pronoun_choice": { skill: "grammar", labelEs: "Elección de pronombre", grammarTopicSlug: "pronouns" },
  "grammar.adjectives.adjective_form": { skill: "grammar", labelEs: "Forma o posición del adjetivo", grammarTopicSlug: "adjectives" },
  "grammar.adverbs.adverb_form": { skill: "grammar", labelEs: "Forma o posición del adverbio", grammarTopicSlug: "adverbs" },
  "grammar.phrasal_verbs.phrasal_verb_usage": { skill: "grammar", labelEs: "Uso de phrasal verbs", grammarTopicSlug: "phrasal-verbs" },
  "grammar.sentence_structure.make_vs_let": { skill: "grammar", labelEs: "Make vs let", grammarTopicSlug: "make-and-let", comparisonSlug: "make-vs-let" },
  "grammar.sentence_structure.do_vs_make": { skill: "grammar", labelEs: "Do vs make", grammarTopicSlug: "do-and-make", comparisonSlug: "do-vs-make" },
  "grammar.sentence_structure.word_order": { skill: "grammar", labelEs: "Orden de palabras", grammarTopicSlug: "sentence-structure" },
  "grammar.questions.question_formation": { skill: "grammar", labelEs: "Formación de preguntas", grammarTopicSlug: "questions" },
  "grammar.connectors.connector_choice": { skill: "grammar", labelEs: "Elección de conector", grammarTopicSlug: "connectors" },
  "preposition.collocation": { skill: "grammar", labelEs: "Colocación con preposición" },
  "vocab.recall_failure": { skill: "vocabulary", labelEs: "No recordé la palabra" },
  "vocab.false_friend": { skill: "vocabulary", labelEs: "Falso amigo" },
  "vocab.wrong_sense": { skill: "vocabulary", labelEs: "Acepción incorrecta" },
  "reading.comprehension": { skill: "reading", labelEs: "Error de comprensión lectora" },
} as const satisfies Record<string, ErrorTagInfo>;

export type ErrorTag = keyof typeof TAGS;

export const ERROR_TAGS: Record<ErrorTag, ErrorTagInfo> = TAGS;
