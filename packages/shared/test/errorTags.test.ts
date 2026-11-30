import { describe, expect, it } from "vitest";
import { GRAMMAR_CATEGORIES, SKILLS } from "../src/enums";
import { ERROR_TAGS, type ErrorTag } from "../src/errorTags";

const KEBAB = /^[a-z0-9]+(-[a-z0-9]+)*$/;
const SEED_COMPARISONS = [
  "would-vs-could", "since-vs-for", "do-vs-make", "there-is-vs-it-is", "must-vs-have-to",
  "present-perfect-vs-past-simple", "make-vs-let", "say-vs-tell", "will-vs-going-to", "used-to-vs-would",
];

/** Type-level check: optional fields must be readable for any ErrorTag. */
function slugOf(tag: ErrorTag): string | undefined {
  return ERROR_TAGS[tag].grammarTopicSlug ?? ERROR_TAGS[tag].comparisonSlug;
}

describe("ERROR_TAGS", () => {
  it("exposes optional slugs for any tag", () => {
    expect(slugOf("vocab.false_friend")).toBeUndefined();
    expect(slugOf("grammar.articles.article_usage")).toBe("articles");
  });

  const entries = Object.entries(ERROR_TAGS);

  it("has a tag for every grammar category", () => {
    for (const cat of GRAMMAR_CATEGORIES) {
      expect(entries.some(([k]) => k.startsWith(`grammar.${cat.toLowerCase().replace(/ /g, "_")}.`)), cat).toBe(true);
    }
  });

  it("uses kebab-case slugs", () => {
    for (const [, v] of entries) {
      if (v.grammarTopicSlug) expect(v.grammarTopicSlug).toMatch(KEBAB);
      if (v.comparisonSlug) expect(v.comparisonSlug).toMatch(KEBAB);
    }
  });

  it("has a tag for every seed comparison and the required vocab/reading tags", () => {
    const slugs = entries.map(([, v]) => v.comparisonSlug);
    for (const s of SEED_COMPARISONS) expect(slugs).toContain(s);
    for (const k of ["vocab.recall_failure", "vocab.false_friend", "vocab.wrong_sense", "reading.comprehension", "preposition.collocation"]) {
      expect(ERROR_TAGS).toHaveProperty(k);
    }
  });

  it("uses valid skills", () => {
    for (const [, v] of entries) expect(SKILLS).toContain(v.skill);
  });
});
