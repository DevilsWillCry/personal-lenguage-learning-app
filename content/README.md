# Seed content

Validated by `packages/shared/src/schemas/content.ts` and compiled to SQL by `pnpm build-seed`
(`pnpm seed` loads it into local D1, `pnpm seed:remote` into the remote one). Re-running is safe:
every row has a stable id derived from its slug and is UPSERTed. The pipeline only writes content
tables and never touches user tables (attempts, review logs, SRS cards, vocabulary, error events, assessments and their answers).
A file that fails validation aborts the build with its path in the message.

## `grammar/<slug>.md`
YAML frontmatter + markdown body. `slug` must equal the file name.

```yaml
slug: present-perfect-vs-past-simple
category: Verb Tenses        # one of GRAMMAR_CATEGORIES
cefr: B1
title: ...
order: 1
examples: [{ sentenceEn, translationEs?, contextLabel? }]
mistakes: [{ wrong, right, explanation? }]
exercises:
  - id: ppps-1               # unique within the topic
    type: cloze              # EXERCISE_TYPES; cloze/transform/reorder need accepted[] (auto-graded)
    prompt: { text, instruction?, words? }
    answer: { accepted: [...], explanation? }
    errorTag: grammar.verb_tenses.present_perfect_vs_past   # optional, must exist in ERROR_TAGS
```

Body sections: `## Explanation` (required), `## Structure`, `## Contrasts`, `## Situations`, `## Free production`
(the last becomes a `free_production` exercise). Other headings are rejected.
Exercise rows: id `exercise:<topicSlug>:<id>`, target `topic:<slug>`; `errorTag` is stored inside the answer JSON
(where the review engine reads it). Exercises removed from a file are NOT deleted (their attempts would cascade-delete).

## `comparisons/<slug>.json`
`{ slug, a, b, explanationMd, pairs: [{a, b, noteEs?}], topicSlugs: [...] }`. `topicSlugs` must exist in `grammar/`.

## `readings/<slug>.md`
Frontmatter `{ slug, title, cefr, topic, sourceKind, sourceUrl?, license?, author?, pedagogicalGoal, questions[], openQuestion? }`,
body = the text. `word_count` and `difficulty` (via `difficultyOf` and `frequency/top.txt`) are computed.
Questions `{ id, type: comprehension_q | main_idea, prompt, options?, accepted[], explanation? }` become `exercises` rows with
`target_type = 'reading'` (`main_idea` is stored as type `comprehension_q` with `prompt.kind = "main_idea"`; `openQuestion` as `open_q`, id `...:open`).

## `assessment/` (placement test bank, spec §7.4)
Loaded into the `assessment_items` content table. Each file is one section: its rows are upserted and rows
that are no longer in the file are deleted (answers only keep the item id, so nothing cascades).

- `vocab.json`: `{ bands: [{ size, real[12], pseudo[4], recall: [{ definitionEn, accepted[] }] }] }`, exactly one band per
  size 1000/2000/3000/5000/8000. Words are lowercase letters only and unique across the yes/no lists. Real words and the
  first recall answer should come from that band's rank range in `frequency/top.txt` (the 5k band = ranks 3001–5000);
  pseudo-words must be pronounceable non-words that are not in `top.txt` (a test checks both). The recall cue shows the
  first letter, so every accepted answer of an item must share it.
  Row ids: `vocab:yn:<size>:<word>` (`data = { word, real }`) and `vocab:recall:<size>:<index>`.
  Ids are sent to the client, so they are positional and never contain an answer.
- `grammar.json`: `{ items: [{ id, cefr: A2|B1|B2|C1, prompt, accepted[], errorTag }] }`, exactly 6 per level. `prompt`
  contains a `___` gap; `accepted` lists every valid variant (graded like typed answers: case, punctuation and
  contractions are normalised, but no typo tolerance: list contracted forms typed after the subject, e.g. `'ve lived`, `'d known`); `errorTag` must exist in `ERROR_TAGS` (misses become `error_events` with source
  `assessment`). Row id `grammar:<level>:<index within level>` (the `id` is only for validation), presented in file order.
- `reading.json`: `{ texts: [{ id, cefr: B1|B2|C1, title, body, questions: [{ id, prompt, options[], accepted[] }] }] }`,
  one text per level, 4–5 multiple-choice questions each; `accepted` must be among `options`.
  Row ids `reading:<level>` (the text) and `reading:<level>:<question index>`.

## `frequency/top.txt`
One word per line, most frequent first (`#` comments allowed). Used for reading difficulty.
Licence: top 20,000 words of FrequencyWords (Hermit Dave, OpenSubtitles 2018, `content/2018/en/en_50k.txt`),
licensed CC BY-SA 4.0 (https://creativecommons.org/licenses/by-sa/4.0/). Source URL, licence and attribution are in the
file header. The list was lowercased, filtered to letters and apostrophes, deduplicated and truncated; counts were dropped.
It comes from film/TV subtitles, so it favours spoken English and contains some proper names.
`pnpm build-seed` also regenerates `apps/server/src/reading/frequency.generated.ts` (the lemmas ranked ≤ 3000, ~20 KB),
bundled into the Worker so texts pasted by the user get the same `difficulty` as seeded readings; a test checks it is in sync.
