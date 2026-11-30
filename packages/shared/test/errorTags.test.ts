import { describe, expect, it } from "vitest";
import { GRAMMAR_CATEGORIES, SKILLS } from "../src/enums";
import { ERROR_TAGS } from "../src/errorTags";

const KEBAB = /^[a-z0-9]+(-[a-z0-9]+)*$/;
const SEED_COMPARISONS = [
  "would-vs-could", "since-vs-for", "do-vs-make", "there-is-vs-it-is", "must-vs-have-to",
  "present-perfect-vs-past-simple", "make-vs-let", "say-vs-tell", "will-vs-going-to", "used-to-vs-would",
];

describe("ERROR_TAGS", () => {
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
