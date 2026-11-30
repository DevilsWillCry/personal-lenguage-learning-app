import { parse as parseYaml } from "yaml";
import type { ZodType } from "zod";
import {
  ComparisonFile, GrammarBankFile, GrammarFrontmatter, ReadingBankFile, ReadingFrontmatter, VocabBankFile, difficultyOf,
  lemmaKey, tokenize,
} from "@lla/shared";

export type ContentFile = { path: string; content: string };

const GRAMMAR_RE = /(?:^|\/)grammar\/([^/]+)\.md$/;
const COMPARISON_RE = /(?:^|\/)comparisons\/([^/]+)\.json$/;
const READING_RE = /(?:^|\/)readings\/([^/]+)\.md$/;
const FREQUENCY_RE = /(?:^|\/)frequency\/top\.txt$/;
const ASSESSMENT_RE = /(?:^|\/)assessment\/(vocab|grammar|reading)\.json$/;

const SECTIONS = ["Explanation", "Structure", "Contrasts", "Situations", "Free production"] as const;

/** Stable id helpers: the same slug always yields the same row id, so re-seeding upserts. */
const topicId = (slug: string) => `topic:${slug}`;
const readingId = (slug: string) => `reading:${slug}`;

class ContentError extends Error {
  constructor(path: string, detail: string) {
    super(`${path}: ${detail}`);
  }
}

function validate<T>(path: string, schema: ZodType<T>, data: unknown): T {
  const r = schema.safeParse(data);
  if (r.success) return r.data;
  throw new ContentError(path, r.error.issues.map((i) => `${i.path.join(".") || "(root)"}: ${i.message}`).join("; "));
}

function splitFrontmatter(path: string, content: string): { meta: unknown; body: string } {
  const m = /^---\r?\n([\s\S]*?)\r?\n---[ \t]*(?:\r?\n([\s\S]*))?$/.exec(content);
  if (!m) throw new ContentError(path, "missing YAML frontmatter (expected a leading --- block)");
  try {
    return { meta: parseYaml(m[1]!), body: m[2] ?? "" };
  } catch (e) {
    throw new ContentError(path, `invalid YAML frontmatter: ${(e as Error).message}`);
  }
}

function parseSections(path: string, body: string): Record<(typeof SECTIONS)[number], string> {
  const out = Object.fromEntries(SECTIONS.map((s) => [s, ""])) as Record<(typeof SECTIONS)[number], string>;
  let current: (typeof SECTIONS)[number] | null = null;
  const buf: string[] = [];
  const flush = () => {
    if (current) out[current] = buf.join("\n").trim();
    buf.length = 0;
  };
  for (const line of body.split(/\r?\n/)) {
    const h = /^## (.+?)\s*$/.exec(line);
    if (h) {
      flush();
      const name = h[1]!;
      if (!(SECTIONS as readonly string[]).includes(name)) throw new ContentError(path, `unknown section "## ${name}" (allowed: ${SECTIONS.join(", ")})`);
      current = name as (typeof SECTIONS)[number];
    } else if (current) buf.push(line);
    else if (line.trim()) throw new ContentError(path, "text before the first ## section");
  }
  flush();
  if (!out.Explanation) throw new ContentError(path, 'missing or empty "## Explanation" section');
  return out;
}

function parseJson(path: string, content: string): unknown {
  try {
    return JSON.parse(content);
  } catch (e) {
    throw new ContentError(path, `invalid JSON: ${(e as Error).message}`);
  }
}

/** Escapes a value as an SQL literal (single quotes doubled). */
export function sqlValue(v: string | number | boolean | null | object): string {
  if (v === null) return "NULL";
  if (typeof v === "number") {
    if (!Number.isFinite(v)) throw new Error("non-finite number in seed");
    return String(v);
  }
  if (typeof v === "boolean") return v ? "1" : "0";
  const s = typeof v === "string" ? v : JSON.stringify(v);
  if (s.includes("\0")) throw new Error("NUL character in seed content");
  return `'${s.replaceAll("'", "''")}'`;
}

type Row = Record<string, string | number | boolean | null | object>;

function upsert(table: string, row: Row, conflict: string, doNotUpdate: string[] = []): string {
  const cols = Object.keys(row).map((c) => `"${c}"`);
  const keys = Object.keys(row);
  const vals = keys.map((c) => sqlValue(row[c]!));
  const skip = new Set([conflict, "id", "created_at", ...doNotUpdate]);
  const sets = keys.filter((c) => !skip.has(c)).map((c) => `"${c}" = excluded."${c}"`);
  const now = "(unixepoch() * 1000)";
  return `INSERT INTO ${table} (${[...cols, '"created_at"'].join(", ")}) VALUES (${[...vals, now].join(", ")}) ON CONFLICT(${conflict}) DO UPDATE SET ${sets.join(", ")}`;
}

/** lemma -> rank of its first form in `frequency/top.txt` (1-based line number, comments skipped). */
function parseFrequency(content: string): Map<string, number> {
  const rank = new Map<string, number>();
  let n = 0;
  for (const raw of content.split(/\r?\n/)) {
    const w = raw.trim();
    if (!w || w.startsWith("#")) continue;
    n++;
    const key = lemmaKey(w);
    if (!rank.has(key)) rank.set(key, n);
  }
  return rank;
}

/**
 * Lemmas ranked <= n, in rank order: exactly the lemmas `difficultyOf` counts as inside the top n with the
 * full rank map. Feeds the generated `reading/frequency.generated.ts` used for user texts.
 */
export function topLemmas(content: string, n: number): string[] {
  return [...parseFrequency(content)].filter(([, r]) => r <= n).map(([lemma]) => lemma);
}

const AUTO_FIELDS = (c: GrammarFrontmatter["exercises"][number]) => ({
  accepted: c.answer.accepted,
  ...(c.answer.explanation !== undefined ? { explanation: c.answer.explanation } : {}),
  ...(c.errorTag !== undefined ? { errorTag: c.errorTag } : {}),
});

type AssessmentSection = "vocab" | "grammar" | "reading";
type AssessmentRow = { id: string; kind: string; band?: number; cefr?: string; position: number; data: object };

/** FNV-1a: a stable, content-derived order so real and pseudo-words are mixed the same way on every seed. */
function stableHash(s: string): number {
  let h = 0x811c9dc5;
  for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 0x01000193) >>> 0;
  return h;
}

/**
 * Row ids are served to the client, so they must not reveal answers: recall, grammar and reading ids are
 * positional (band/level + index), never derived from answers or content slugs. Yes/no ids carry only the
 * word, which is shown anyway (never whether it is real).
 */
function assessmentRows(path: string, section: AssessmentSection, json: unknown): AssessmentRow[] {
  if (section === "vocab") {
    const v = validate(path, VocabBankFile, json);
    return v.bands.flatMap((b, bi) => [
      ...[...b.real.map((w) => [w, true] as const), ...b.pseudo.map((w) => [w, false] as const)].map(([word, real]) => ({
        id: `vocab:yn:${b.size}:${word}`, kind: "yesno", band: b.size, position: stableHash(word), data: { word, real },
      })),
      ...b.recall.map((r, i) => ({
        id: `vocab:recall:${b.size}:${i}`, kind: "recall", band: b.size, position: bi * 100 + i,
        data: { definitionEn: r.definitionEn, accepted: r.accepted },
      })),
    ]);
  }
  if (section === "grammar") {
    const g = validate(path, GrammarBankFile, json);
    const perLevel = new Map<string, number>();
    return g.items.map((it, i) => {
      const n = perLevel.get(it.cefr) ?? 0;
      perLevel.set(it.cefr, n + 1);
      return {
        id: `grammar:${it.cefr.toLowerCase()}:${n}`, kind: "grammar", cefr: it.cefr, position: i,
        data: { prompt: it.prompt, accepted: it.accepted, errorTag: it.errorTag },
      };
    });
  }
  const rd = validate(path, ReadingBankFile, json);
  return rd.texts.flatMap((t, ti) => {
    const textId = `reading:${t.cefr.toLowerCase()}`;
    return [
      { id: textId, kind: "reading_text", cefr: t.cefr, position: ti * 10, data: { title: t.title, body: t.body } },
      ...t.questions.map((q, qi) => ({
        id: `${textId}:${qi}`, kind: "reading_question", cefr: t.cefr, position: ti * 10 + qi + 1,
        data: { textId, prompt: q.prompt, options: q.options, accepted: q.accepted },
      })),
    ];
  });
}

/**
 * The bank is a content table with no dependents (answers keep only the item id), so each section is
 * upserted and rows that left the file are deleted.
 */
function assessmentStatements(path: string, section: AssessmentSection, json: unknown): string[] {
  const rows = assessmentRows(path, section, json);
  return [
    ...rows.map((r) => upsert("assessment_items", {
      id: r.id, section, kind: r.kind, band: r.band ?? null, cefr: r.cefr ?? null, position: r.position, data: r.data,
    }, "id")),
    `DELETE FROM assessment_items WHERE section = ${sqlValue(section)} AND id NOT IN (${rows.map((r) => sqlValue(r.id)).join(", ")})`,
  ];
}

/**
 * Validates every content file and returns one SQL statement per entry (each a single call to
 * D1 `prepare().run()`). Throws an Error whose message starts with the offending file path.
 * Only content tables are touched: topics, examples, mistakes, comparisons, exercises, readings, assessment_items.
 */
export function buildSeedStatements(files: ContentFile[]): string[] {
  const sorted = [...files].sort((a, b) => a.path.localeCompare(b.path));
  const stmts: string[] = [];

  const freq = sorted.find((f) => FREQUENCY_RE.test(f.path));
  const rank = freq ? parseFrequency(freq.content) : new Map<string, number>();

  const topicSlugs = new Set<string>();
  const exerciseIds = new Set<string>();
  const comparisons: { path: string; data: ComparisonFile }[] = [];

  for (const f of sorted) {
    const g = GRAMMAR_RE.exec(f.path);
    if (g) {
      const { meta, body } = splitFrontmatter(f.path, f.content);
      const t = validate(f.path, GrammarFrontmatter, meta);
      if (t.slug !== g[1]) throw new ContentError(f.path, `slug "${t.slug}" does not match file name "${g[1]}"`);
      const sec = parseSections(f.path, body);
      const id = topicId(t.slug);
      topicSlugs.add(t.slug);
      stmts.push(upsert("grammar_topics", {
        id, slug: t.slug, category: t.category, cefr: t.cefr, title: t.title,
        explanation_md: sec.Explanation, structure_md: sec.Structure, contrasts_md: sec.Contrasts,
        situations_md: sec.Situations, order: t.order,
      }, "slug"));
      // Examples and mistakes have no dependents, so they are replaced wholesale.
      stmts.push(`DELETE FROM grammar_examples WHERE topic_id = ${sqlValue(id)}`);
      t.examples.forEach((e, i) => stmts.push(upsert("grammar_examples", {
        id: `gex:${t.slug}:${i}`, topic_id: id, sentence_en: e.sentenceEn,
        translation_es: e.translationEs ?? null, context_label: e.contextLabel ?? null,
      }, "id")));
      stmts.push(`DELETE FROM common_mistakes WHERE target_type = 'grammar_topic' AND target_id = ${sqlValue(id)}`);
      t.mistakes.forEach((m, i) => stmts.push(upsert("common_mistakes", {
        id: `mistake:${t.slug}:${i}`, target_type: "grammar_topic", target_id: id,
        wrong: m.wrong, right: m.right, explanation: m.explanation ?? null,
      }, "id")));
      // Exercises are upserted only, never deleted: removing one from content would cascade-delete
      // its attempts, so a dropped exercise just stays in the DB.
      const exRows: { exId: string; type: string; prompt: object; answer: object }[] = t.exercises.map((e) => ({
        exId: e.id, type: e.type, prompt: e.prompt, answer: AUTO_FIELDS(e),
      }));
      if (sec["Free production"]) {
        exRows.push({ exId: "free-production", type: "free_production", prompt: { text: sec["Free production"] }, answer: { accepted: [] } });
      }
      for (const e of exRows) {
        const eid = `exercise:${t.slug}:${e.exId}`;
        if (exerciseIds.has(eid)) throw new ContentError(f.path, `duplicate exercise id "${e.exId}"`);
        exerciseIds.add(eid);
        stmts.push(upsert("exercises", {
          id: eid, type: e.type, target_type: "topic", target_id: id, cefr: t.cefr,
          prompt: e.prompt, answer: e.answer, origin: "seed", validated: true,
        }, "id"));
      }
      continue;
    }

    if (COMPARISON_RE.test(f.path)) {
      const c = validate(f.path, ComparisonFile, parseJson(f.path, f.content));
      const name = COMPARISON_RE.exec(f.path)![1];
      if (c.slug !== name) throw new ContentError(f.path, `slug "${c.slug}" does not match file name "${name}"`);
      comparisons.push({ path: f.path, data: c });
      continue;
    }

    const a = ASSESSMENT_RE.exec(f.path);
    if (a) {
      stmts.push(...assessmentStatements(f.path, a[1] as AssessmentSection, parseJson(f.path, f.content)));
      continue;
    }

    const r = READING_RE.exec(f.path);
    if (r) {
      const { meta, body } = splitFrontmatter(f.path, f.content);
      const rd = validate(f.path, ReadingFrontmatter, meta);
      if (rd.slug !== r[1]) throw new ContentError(f.path, `slug "${rd.slug}" does not match file name "${r[1]}"`);
      const text = body.trim();
      if (!text) throw new ContentError(f.path, "empty reading body");
      const id = readingId(rd.slug);
      stmts.push(upsert("readings", {
        id, title: rd.title, body: text, cefr: rd.cefr, topic: rd.topic,
        word_count: tokenize(text).filter((t) => t.isWord).length,
        difficulty: rank.size > 0 ? difficultyOf(text, rank) : null,
        pedagogical_goal: rd.pedagogicalGoal, source_kind: rd.sourceKind,
        source_url: rd.sourceUrl ?? null, license: rd.license ?? null, author: rd.author ?? null,
      }, "id"));
      const qs = new Set<string>();
      for (const q of rd.questions) {
        if (qs.has(q.id)) throw new ContentError(f.path, `duplicate question id "${q.id}"`);
        qs.add(q.id);
        // main_idea is not an exercise type: it is stored as comprehension_q with prompt.kind = "main_idea".
        stmts.push(upsert("exercises", {
          id: `exercise:reading:${rd.slug}:${q.id}`, type: "comprehension_q", target_type: "reading", target_id: id, cefr: rd.cefr,
          prompt: { text: q.prompt, kind: q.type, ...(q.options ? { options: q.options } : {}) },
          answer: { accepted: q.accepted, ...(q.explanation ? { explanation: q.explanation } : {}), errorTag: "reading.comprehension" },
          origin: "seed", validated: true,
        }, "id"));
      }
      if (rd.openQuestion) {
        stmts.push(upsert("exercises", {
          id: `exercise:reading:${rd.slug}:open`, type: "open_q", target_type: "reading", target_id: id, cefr: rd.cefr,
          prompt: { text: rd.openQuestion }, answer: { accepted: [] }, origin: "seed", validated: true,
        }, "id"));
      }
    }
  }

  for (const { path, data: c } of comparisons) {
    const missing = c.topicSlugs.filter((s) => !topicSlugs.has(s));
    if (missing.length) throw new ContentError(path, `unknown topicSlugs: ${missing.join(", ")}`);
    stmts.push(upsert("comparisons", {
      id: `comparison:${c.slug}`, slug: c.slug, a: c.a, b: c.b, explanation_md: c.explanationMd,
      examples: c.pairs, topic_ids: c.topicSlugs.map(topicId),
    }, "slug"));
  }
  return stmts;
}

/** Whole seed as one SQL script (statements separated by ";\n"), for `wrangler d1 execute --file`. */
export function buildSeedSql(files: ContentFile[]): string {
  return buildSeedStatements(files).map((s) => `${s};`).join("\n") + "\n";
}
