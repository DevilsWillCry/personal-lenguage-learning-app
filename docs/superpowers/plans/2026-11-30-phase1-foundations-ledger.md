# SDD ledger — plan: docs/superpowers/plans/2026-11-30-phase1-foundations.md
Spec: docs/superpowers/specs/2026-11-30-language-learning-app-design.md
Branch: phase1-foundations (base b179d9c on main). Ruling: branch in place instead of worktree — fresh repo, no other work to isolate — cost if wrong: none.

## Pre-flight scan
| Rows | Produces vs consumes / self-consistency | Finding |
|---|---|---|
| T1 self | Step 1 says `git init` | Already done by controller. Ruling: skip git init. |
| T1↔T3 | T1 ai.test unauthenticated; T3 adds requireSession | T3 must update ai.test to log in. Consistent. |
| T2 self | tests vs schema | Consistent. CHECK may need hand edit (stated). |
| T3 self | "1000 iterations via env" but Env (T1) lacks field | Ruling: add optional `PBKDF2_ITERATIONS?: string` to Env; default 100000. Risk: 100k PBKDF2 may exceed free-plan 10 ms CPU at login — cost if wrong: lower via env at deploy. |
| T4↔T7 | T7 moves gradeTypedAnswer/normalizeAnswer to shared | Ruling: T4 writes them directly in `packages/shared/src/grading.ts`; server `domain/grading.ts` re-exports. T7 skips the move. |
| T4↔T5 | CardState, Rating | Consistent. |
| T5 self | deriveItemStatus precedence unstated | Ruling: evaluate forgotten > learning > mastered > learned > consolidating > new; forgotten only when previousStatus∈{learned,mastered} and lastRecallRating='again'. |
| T5↔T6 | refreshItemStatus uses deriveItemStatus + verified_use_item_id (T2) | Consistent. |
| T6↔T11/T12 | WordPanel, save-from-context (sourceType reading/grammar) | Consistent. |
| T7↔T8/T9/T12 | grammar_cloze needs topic exercises before content exists | Ruling: T7 tests insert fixture topic+exercises directly. |
| T8↔T10 | T10 extends seed builder with assessment_items + new migration | Consistent. |
| T10 self | scoreGrammar test omits A2 answers | Ruling: cefr = highest answered level with ≥4/6; unanswered lower levels ignored. |
| T11↔T12 | T11 creates POST /api/exercises/:id/attempt; T12 consumes | Consistent; T12 adds grammar errorTag/skill handling via exercise target_type. |
| T13 self | 25 min, 500 due → reviews 10 min (40%) | Consistent. |
| T14↔T1 | scheduled handler stub in T1, filled in T14 | Consistent. |
| T15 self | consistent | — |

## Tasks
Task 1: impl 169d086 (DONE_WITH_CONCERNS). Ruling: use `@cloudflare/vitest-plugin` (successor of deprecated vitest-pool-workers), vitest 4, Tailwind v3 — plan names old package; spec only requires Workers-pool tests — cost if wrong: config churn.
Task 1: complete (commits b179d9c..169d086, review clean). Minors noted: mobile theme toggle (covered by Settings theme in T14), cramped 7-item bottom nav (T15 polish), weak AppShell label assertions, add app.onError mapping AiUnavailableError (T3 when touching app.ts).
Task 2: impl 77d22d1 (DONE). Note for T9: grammar topic slugs come from ERROR_TAGS grammarTopicSlug values (packages/shared/src/errorTags.ts).
Task 2: minor (deferred): unique-index test lacks grammar-topic dup case + bare toThrow; /CHECK/ regex loose; autumn DST test only length; localMidnight comment for midnight-DST zones; error_tag column untyped.
Task 2: fix round 1/5 dispatched (ERROR_TAGS Record typing; shared tests typecheck; commits 77d22d1..e62928a)
Task 2: fix round 1/5 (2 addressed, 0 open; commits 77d22d1..e62928a)
Task 2: complete (commits 169d086..e62928a, review clean)
Task 3: impl dd9a25c (DONE_WITH_CONCERNS: .mjs hash script duplicating password.ts logic; leftover stub hash-password.ts; no RED run). .superpowers not committed (ignored) — verified.
Task 3: minor (deferred): login check-then-insert race + unpruned attempts; tampered-cookie test weak; Login page untested (success/error/429) and no redirect when signed in; TEST_PASSWORD duplicated in tests.
Task 3: Ruling: hash script stays `.ts`, run with `node --experimental-strip-types` (Node 22.22 supports it) importing src/auth/password.ts — removes duplication — cost if wrong: script invocation change only.
Task 3: Ruling: logout requires session (constraint text) — cost if wrong: expired-session user gets 401 on logout, harmless.
Task 3: Ruling revised: node strip-types unavailable (node_use_amaro=false; my earlier check was invalid). Script runs via jiti — must be a declared devDependency, not transitive.
Task 3: fix round 1/5 (4 addressed, 1 open — jiti runner undeclared; commits dd9a25c..8010542)
Task 3: fix round 2/5 (2 addressed, 0 open; commits 8010542..3148200). Controller ran pnpm -r test: 38/38 pass.
Task 3: complete (commits e62928a..3148200, review clean)
Task 4: impl 77fdf61 (DONE_WITH_CONCERNS). Ruling: CardState gains learningSteps (ts-fsrs 6 needs it); Task 7 must add migration column srs_cards.learning_steps INTEGER NOT NULL DEFAULT 0 — cost if wrong: one column.
Task 4: minor (deferred): two-edit grading test passes for wrong reason; can't→cannot vs "can not" asymmetry; hyphen→space untested; retention test ≤ trivially passes; no learningSteps carry-through test.
Task 4: complete (commits 3148200..77fdf61, review clean)
Task 5: impl 192a60b (amended trailer to Opus 5.5; was 45086a9). Decisions: precedence forgotten>learning>new>mastered>learned>consolidating>fallback learning; isPending excludes new.
Task 5: minor (deferred): criterion-12 test uses stability 15 (no reps>=2 guard); NaN accuracy → NaN score; review-state reps 0 assumption; weak 100-iteration test.
Task 5: complete (commits 77fdf61..192a60b, review clean)
Ruling: Task 6 (first to persist cards) adds migration column srs_cards.learning_steps INTEGER NOT NULL DEFAULT 0 (moved from T7).
Task 6: impl c2fbf27 (DONE_WITH_CONCERNS: extra helper files, zod dep, manual browser check not run). Reuse: db/cards.ts cardRowToState/cardStateToRow; vocab/status.ts refreshItemStatus; errors/record.ts recordError; migration 0001 learning_steps.
Task 6: Ruling: save-from-context stores lemma as term (lookup is by lemma, so dictionary spelling = lemma) — cost if wrong: display of term differs from headword in rare cases.
Task 6: minor (deferred): unique-lemma race → 500 (should fallback/409); '.'/'..' terms, non-JSON 200 → 404, no 5xx/encoding tests; updateItem drops deletes past 90 silently; POS stored in senses.usageContext; updateItem ignores origin; duplicate findByLemma; :term/:id not zod-validated; redundant invalidate; split Link import; refreshItemStatus tests lack lastRecallRating/hasVerifiedUse; dictionary tests share cache.
Task 6: fix round 1/5 (2 addressed, 0 open; commits c2fbf27..0e458dc)
Task 6: minor (deferred): -oes plurals outside ES_STRIP (mosquitoes); pendingExists inlined twice.
Task 6: complete (commits 192a60b..0e458dc, review clean)
Task 7: impl 2c41e12 (DONE_WITH_CONCERNS: normalizeAnswer extended for apostrophe-less contractions; GET /queue writes last_exercise_id; due until end of local day; manual mobile check not run).
Task 7: minor (deferred): `tag in ERROR_TAGS` prototype keys; recordError/refreshItemStatus after batch lost on retry; replay returns current due; production 'again' tagged recall_failure; ReviewSession retries 4xx forever (no skip); learning cards return before due on "check for more"; ReviewResult.itemStatus typed string.
Task 7: fix round 1/5 (2 addressed, 0 open; commits 2c41e12..da2aa3e)
Task 7: minor (deferred): POST without exerciseId falls back to lastExerciseId (old race for non-web clients).
Task 7: complete (commits 0e458dc..da2aa3e, review clean)
Task 8: impl eb444d9 (DONE_WITH_CONCERNS: buildSeedSql(files[]) pure + node loader; main_idea → comprehension_q kind; errorTag in answer JSON; top.txt bootstrap list — T9 must replace).
Task 8: minor (deferred): escaping test only apostrophe (no backslash/newline/;/--/JSON quotes, no wrangler --file run); grammar mistakes wiped on re-seed (no origin column), no vocab-mistake-survives test; topic id invariant topic:<slug> undocumented; difficulty null silently when top.txt missing.
Task 8: complete (commits da2aa3e..eb444d9, review clean)
Ruling: Task 9 split in two sequential dispatches — 9a grammar topics + comparisons (opus, pedagogical accuracy), 9b readings + frequency list (sonnet) — size; one review covering both.
Task 9a: impl c85e068 (DONE_WITH_CONCERNS: remapped 8 errorTag grammarTopicSlugs to real topics + 2 new tags; 's/'d ambiguity handled by explicit accepted variants; ar-4 two blanks).
Task 9b: impl 6a51ec5 (DONE). Difficulty compressed 13–33; one B2 (30) > one C1 (29).
Task 9: Ruling: every "natural correct answer rejected" item is the same defect class as ph-11 (learner marked wrong + false error event) → vt-9, pv-9, pn-11, cn-12, cn-3 join the fix round with cd-9/ph-11; plus vt-8 unnatural English. — cost if wrong: small extra edits.
Task 9: minor (deferred): vt-10/vt-12 errorTag fit; mv-10; cd-7≈vt-11 dup; av-4 vocab tag in grammar; adjectives 2-syllable -er rule; there-is "del que"; reading nits (sleep-and-memory invented detail, open-source unnamed incident, subscription dated, why-we-forget q2/q3, first-week q5, first-hire q5, phone-battery q1).
Task 9: fix round 1/5 (all addressed, 0 open; commits 6a51ec5..774243b)
Task 9: complete (commits eb444d9..774243b, review clean)
Task 10: impl d96f457 (DONE_WITH_CONCERNS: 4 recall/band not 10; scoring constants for open cases; profile insert inlines server values; double-finish race).
Task 10: Ruling: 4 recall items/band (not spec's 10) accepted — keeps ~20 min target from same §7.4 — cost if wrong: noisier recall score (30% weight).
Task 10: Ruling: grading-correctness minors join fix round (same class as Task 9 ruling): grammar typo tolerance accepts wrong inflections; "'ve lived"/"'d known" rejected; b2-backshift plain "finished".
Task 10: minor (deferred): C2 tail optimistic (no threshold test); option position bias/no shuffle; result label "/100 within level" wrong for grammar/reading; answers cap 100 vs 80 block; concurrent finish double-write; /answers not restricted to current block; web never calls GET /api/profile (T13).
Task 10: minor (deferred): b2-backshift now weak (accepts plain 'finished') — reword item later.
Task 10: fix round 1/5 (all addressed, 0 open; commits d96f457..f2fc349)
Task 10: minor (deferred): grammar ids positional → reordering file remaps historical answers; leak test skips reading prompts.
Task 10: complete (commits 774243b..f2fc349, review clean)
Task 11: impl 058b06f (DONE_WITH_CONCERNS: generic exercises/routes.ts attempt route; generated top-3000 lemma module; phrases not highlighted; activity skill updates write no history snapshot — T14 progress history consideration).
Task 11: Ruling: minors 3 (cloze upsert rewrites exercises with attempts), 4 (verified use gameable after seeing correctAnswer — undermines §7.2/criterion 12) and 6 (null ex.cefr guessed into EMA — §7.3, load-bearing for T12) join fix round.
Task 11: minor (deferred): skill RMW across two batches + fragile destructuring; summary lookup limit 500 crash; progress PUT per tap; activities idempotency test gap; reading.test exercises not cleared between tests.
Task 11: fix round 1/5 (5 addressed, 0 open; commits 058b06f..b2804b1)
Task 11: minor (deferred): no body limit on reviews/assessment/vocab write routes (carry: global 64 KB bodyLimit on /api/* writes in T12 dispatch); concurrent double first-correct both verified.
Task 11: complete (commits f2fc349..b2804b1, review clean)
Task 12: impl 1425d53 (DONE_WITH_CONCERNS: react-markdown dep; reused PostReading components; global 64 KB body limit added).
Task 12: minor (deferred): body-limit tests lack chunked + readings 64–512KB exemption case; Contrasts position untested; inline SAFE_METHODS exemption; reorder/transform free-text UX.
Task 12: fix round 1/5 (2 addressed, 0 open; commits 1425d53..9d5d6ac)
Task 12: minor (deferred): INDEXED BY hard-fails if migration 0003 missing — T15 deploy guide must apply migrations before deploy (carry); equal created_at tie-break arbitrary.
Task 12: complete (commits b2804b1..9d5d6ac, review clean)
Task 13: impl ac6e887 (DONE_WITH_CONCERNS: actual_minutes uncapped wall time; weekly max(session, activity); migration 0004 accuracy col + time indexes).
Task 13: Ruling: placement-assessment CTA on Dashboard accepted (spec §7.4/T10 brief: "el Dashboard ofrece la evaluación").
Task 13: Ruling: actual_minutes = min(wall, lastEvent−start (ceil, ≥1 if any event), plannedMinutes×2); no events → min(wall, plannedMinutes). Minor 3 (vocab-weakest fallback links to grammar) joins fix round — user-facing mismatch.
Task 13: minor (deferred): fragile [, , profiles] destructuring; itemStats outside batch + full lexical_items GROUP BY; concurrent active sessions allowed; no test for unfinished session between hard ones; weekly test may flake at Madrid midnight; Dashboard web test not test-first.
Task 13: fix round 1/5 (2 addressed, 0 open; commits ac6e887..9bcb675)
Task 13: complete (commits 9d5d6ac..9bcb675, review clean)
Ruling (T14): skill evolution — daily Cron also snapshots current skill_estimates into skill_estimate_history (once per local day, idempotent), since activity score updates write no history (T11) — cost if wrong: one extra small write/day.
Task 14: impl de829c7 (DONE_WITH_CONCERNS: import 1 MB own limit; merge-only import; runBackup builds whole export in memory in one cron run).
Task 14: Ruling (cron, finding 3): chunked multi-invocation backup — cron "*/10 3 * * *" (one trigger), cursor persisted in D1 (new small table backup_state via migration), fixed budget per run (≤ ~10 batched queries, several tables per db.batch), chunk objects backups/YYYY-MM-DD/<table>-<n>.json, manifest.json written last, prune keeping 14 complete dates; snapshot step stays once/local day; failures rethrown (AggregateError). README: pnpm backup:pull + D1 Time Travel are the full backup — cost if wrong: more cron runs (still free).
Task 14: Ruling: import upserts with ON CONFLICT DO UPDATE (no REPLACE cascade), profile imported into the existing singleton row; minors 4 (per-row mixed-table filter on import), 6 (rethrow cron failures), 7 (defer revokeObjectURL) join fix round.
Task 14: minor (deferred): no field-level validation of imported values (e.g. profile.request_retention).
Task 14: fix round 1/5 (6 addressed, 1 new open — backup throughput 1 page/run of current table; commits de829c7..d99caa1)
Task 14: minor (deferred): DO UPDATE secondary-key clash aborts table batch (400 mid-import); non-FK refs (common_mistakes.target_id) dangle when item skipped; snapshot runs 6×/night (idempotent).
Task 14: fix round 2/5 (1 addressed, 0 open; commits d99caa1..a2ca8bf)
Task 14: complete (commits 9bcb675..a2ca8bf, review clean)
Task 15: impl eb8b14b (DONE_WITH_CONCERNS: 'pnpm run deploy' (pnpm deploy is builtin); bundle ~585 KiB chunk warning).
Task 15: minor (deferred): README hash-password Ctrl-D/echo note; secret put before first deploy prompt; no test 500 leaves banner hidden; aria-label "Dashboard" vs visible "Home" (WCAG 2.5.3); <title> vs manifest name; App.tsx indentation.
Task 15: complete (commits a2ca8bf..eb8b14b, review clean)
Final review: With fixes. Important 1–6 + ledger fix-soon (T7 4xx skip, T14 import profile validation) + minors 1,2,6,8 → one fix wave.
Ruling (final #4): reconstruction card unlocks together with cloze/production when the item has ≥1 example of ≥3 words — cost if wrong: extra card type per item.
Ruling (final #5): document PBKDF2_ITERATIONS (+ CPU check via wrangler tail) in README; PAGES_PER_RUN default 3, overridable via env BACKUP_PAGES_PER_RUN — cost if wrong: slower backup sets.
Ruling (final #2): pass plan newLimit to queue (?newLimit=, server clamps to ≤ profile limit) and reorder due cards by lowest retrievability (FSRS) only within the bounded due window — or reword reason if retrievability is too costly; newAvailable counts grammar cards too.
Final review: deferred (not in wave): minors 3,4,5,7,9,10 and remaining ledger minors.
Final fix wave: commits eb8b14b..f7b0467 (12 items; hash-password min iterations lowered to 10000; migrations 0006, 0007 added).
Final fix wave re-review: all 12 addressed, no new Critical/Important.
Final: parked — reviews plan block lacks newLimit (fatigue halving bypassable) — Ruling: real, deferred to follow-up; due reviews unaffected.
Final: parked — PBKDF2_ITERATIONS > 100000 would produce an unverifiable hash on Workers (lockout) — Ruling: real, deferred; default 100000 is safe; user told not to raise it.
Final: parked — extra examples SELECT per recall review; new_words reason text wording — Ruling: cosmetic/cheap, deferred.
