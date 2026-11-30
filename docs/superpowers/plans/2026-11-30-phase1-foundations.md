# Fase 1 — Fundamentos: plan de implementación

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Construir la Fase 1 de la app personal de inglés: auth de un solo usuario, vocabulario con SRS (FSRS), gramática, lectura interactiva, evaluación inicial, plan diario, progreso, exportación/backup y PWA desplegable en Cloudflare.

**Architecture:** Monorepo pnpm. Un Worker de Cloudflare con Hono sirve `/api/*` y los assets estáticos de una SPA React (Vite). Los datos viven en D1 (SQLite) mediante Drizzle. Hay un backup diario a R2 por Cron Trigger. La lógica de aprendizaje está en funciones puras testeadas con Vitest. La IA solo existe como interfaces con implementación nula.

**Tech Stack:** TypeScript estricto, pnpm workspaces, Hono 4, Drizzle ORM (sqlite-core, driver D1) + drizzle-kit, Wrangler 4, `@cloudflare/vitest-pool-workers`, `ts-fsrs` 5+, zod, React 18 + Vite + React Router + TanStack Query + Tailwind, `vite-plugin-pwa`, Vitest + Testing Library.

**Spec:** `docs/superpowers/specs/2026-11-30-language-learning-app-design.md` (léelo entero antes de cada tarea; las secciones §N citadas abajo son de ese documento).

## Global Constraints

- Un solo usuario. Sin registro, multiusuario, pagos, leaderboards, puntos ni rachas.
- Todo `/api/*` exige sesión, excepto `POST /api/auth/login` y `GET /api/health`.
- Los secrets (`APP_PASSWORD_HASH`, `SESSION_SECRET`, futuras keys de IA) solo viven en Wrangler secrets o en `.dev.vars` (git-ignored). Nunca se envían al cliente.
- Toda entrada de la API se valida con zod. Los esquemas viven en `packages/shared`.
- Ninguna lógica de SRS, estado, planner, evaluación o estadísticas llama a IA.
- No hay datos ficticios en la UI: todo sale de D1. El contenido semilla real se carga con el seed.
- CPU del plan gratuito: 10 ms por petición. Nada de bucles sobre tablas completas en una petición. Exportación paginada. El estado del ítem se recalcula solo para el ítem afectado.
- Las escrituras atómicas usan `db.batch([...])`. D1 no admite transacciones interactivas.
- IDs: `text` con `crypto.randomUUID()`. Timestamps: `integer` en ms (`mode: 'timestamp_ms'`).
- El "día" del usuario se calcula en `profile.timezone` (por defecto `Europe/Madrid`), nunca en UTC.
- Las estimaciones MCER siempre se muestran con la etiqueta "Estimación orientativa, no certificación".
- UI en inglés. Las explicaciones de gramática y errores pueden ir en español.
- Mobile-first: navegación inferior en móvil (<768px) y lateral en escritorio. Modo claro/oscuro. Un solo color de acento.
- Umbrales fijados por el spec: `request_retention` 0.9 · 10 nuevas/día · desbloqueo de cloze y production con recall `stability ≥ 3` · learned/mastered con `stability ≥ 21` · 12 s por tarjeta · repaso ≤ 40 % del presupuesto · refuerzo ~20 % · input ~30 % · fatiga: 2 sesiones con `perceived_difficulty ≥ 4` o precisión < 60 % · login: bloqueo tras 5 fallos en 15 min · sesión de 30 días · backups: se conservan 14.

## Review Focus

1. **Límite de día por zona horaria:** un repaso vencido a las 00:30 de Madrid (23:30 UTC del día anterior) cuenta como "hoy" para Madrid. Lo cubre el test de `localDayBounds` (Task 2) y el de la cola (Task 7).
2. **Respuestas tecleadas con apóstrofos tipográficos, contracciones o espacios extra:** `don’t` = `don't`, `"  Would  "` = `would`, y `do not` se acepta si `don't` está entre las respuestas. Lo cubre `gradeTypedAnswer` (Task 4).
3. **Guardar dos veces la misma palabra (o una forma flexionada) desde lecturas distintas:** se añade un `example` al ítem existente y no se duplican el ítem ni sus tarjetas. Test en Task 6.
4. **Reintento de un repaso tras un fallo de red:** el mismo `idempotencyKey` no crea dos `review_logs` ni reprograma dos veces. Test en Task 7.
5. **Texto pegado por el usuario con HTML o de gran tamaño:** se muestra escapado (sin XSS) y se rechaza por encima de 60 000 caracteres con un error 413 legible. Tests en Task 11.

---

### Task 1: Monorepo, Worker Hono, SPA y capa de IA nula

**Files:**
- Create: `package.json`, `pnpm-workspace.yaml`, `tsconfig.base.json`, `.gitignore` (`node_modules`, `dist`, `.wrangler`, `.dev.vars`), `README.md`
- Create: `packages/shared/{package.json,tsconfig.json,src/index.ts}`
- Create: `apps/server/{package.json,tsconfig.json,wrangler.jsonc,vitest.config.ts,.dev.vars.example,src/index.ts,src/app.ts,src/env.ts}`
- Create: `apps/server/src/ai/{types.ts,null-providers.ts,registry.ts}`
- Create: `apps/web/{package.json,vite.config.ts,index.html,tailwind.config.ts,src/main.tsx,src/App.tsx,src/api/client.ts,src/components/AppShell.tsx}`
- Test: `apps/server/test/health.test.ts`, `apps/server/test/ai.test.ts`, `apps/web/src/components/AppShell.test.tsx`

**Interfaces:**
- Produces:
  - `type Env = { DB: D1Database; BACKUPS?: R2Bucket; APP_PASSWORD_HASH: string; SESSION_SECRET: string }` en `apps/server/src/env.ts`.
  - `createApp(): Hono<{ Bindings: Env; Variables: { db: DB } }>` en `app.ts`.
  - `src/index.ts` exporta `default { fetch: app.fetch, scheduled }` (`scheduled` es un no-op hasta Task 14).
  - Interfaces de IA: `LLMProvider`, `SpeechToTextProvider`, `TextToSpeechProvider`, `PronunciationProvider`, cada una con `readonly available: boolean`. `getAiCapabilities(env: Env): { llm: boolean; stt: boolean; tts: boolean; pronunciation: boolean }`.
  - `GET /api/ai/capabilities` devuelve ese objeto.
  - Web: `api<T>(path: string, init?: RequestInit): Promise<T>` (lanza `ApiError { status, message }`), `useAiCapabilities()` y `<AppShell>` con navegación Dashboard · Learn · Practice · Library · AI Tutor · Progress · Settings.

- [ ] **Step 1:** Crear la carpeta y ejecutar `git init`. Montar el workspace pnpm con los 3 paquetes. En `wrangler.jsonc`: `main: src/index.ts`, `compatibility_date` reciente, `d1_databases: [{ binding: "DB", database_name: "lla", database_id: "local", migrations_dir: "drizzle" }]`, `assets: { directory: "../web/dist", not_found_handling: "single-page-application", run_worker_first: ["/api/*"] }`, `triggers.crons: ["0 3 * * *"]`. Script raíz `pnpm dev` que lanza `vite` (con proxy de `/api` a `wrangler dev`) y `wrangler dev` en paralelo.
- [ ] **Step 2: Tests que fallan.** Dentro de `@cloudflare/vitest-pool-workers` con `SELF.fetch`:
  - `health.test.ts`: `GET /api/health` → `200`, `{ ok: true }`.
  - `ai.test.ts`: `GET /api/ai/capabilities` → `{ llm:false, stt:false, tts:false, pronunciation:false }`. Lleva `it.todo` de auth (se quita en Task 3).
  - `AppShell.test.tsx`: renderiza los 7 enlaces de navegación con esos textos exactos. "AI Tutor" lleva la marca `aria-disabled` y el texto "Phase 2".
- [ ] **Step 3:** Ejecutar `pnpm -r test`. Esperado: FAIL.
- [ ] **Step 4:** Implementar el Worker, `null-providers.ts` (todas con `available = false` y métodos que lanzan `AiUnavailableError`), `registry.ts` y el shell de la SPA (responsive, tema claro/oscuro con `prefers-color-scheme` + override en `localStorage` dentro de try/catch).
- [ ] **Step 5:** Ejecutar `pnpm -r test` y `pnpm --filter web build`. Esperado: PASS y build OK.
- [ ] **Step 6:** Commit `chore: scaffold monorepo, worker, spa shell and null AI layer`.

---

### Task 2: Enums compartidos, esquema D1 y migraciones

**Files:**
- Create: `packages/shared/src/enums.ts`, `packages/shared/src/errorTags.ts`, `packages/shared/src/time.ts`
- Create: `apps/server/src/db/schema.ts`, `apps/server/src/db/client.ts`, `apps/server/drizzle.config.ts`, `apps/server/drizzle/0000_init.sql` (generado)
- Test: `packages/shared/test/time.test.ts`, `packages/shared/test/errorTags.test.ts`, `apps/server/test/schema.test.ts`

**Interfaces:**
- Produces:
  - `enums.ts` (arrays `as const` + tipos):
    - `SKILLS` (7) y `CEFR_LEVELS` `['A1','A2','B1','B2','C1','C2']`.
    - `ITEM_KINDS`.
    - `CARD_TYPES` `['recognition','recall','cloze','production','reconstruction','audio','grammar_cloze']`.
    - `ITEM_STATUSES` `['new','learning','consolidating','learned','mastered','forgotten']`.
    - `READING_TOPICS` (8, Apéndice A) y `GRAMMAR_CATEGORIES` (14, Apéndice A).
    - `EXERCISE_TYPES`, `SOURCE_KINDS`, `RATINGS` `['again','hard','good','easy']`.
  - `ERROR_TAGS: Record<ErrorTag, { skill: Skill; labelEs: string; grammarTopicSlug?: string; comparisonSlug?: string }>`. Lleva al menos un tag por categoría de gramática y por cada comparación semilla, más `vocab.recall_failure`, `vocab.false_friend`, `vocab.wrong_sense`, `reading.comprehension` y `preposition.collocation`.
  - `localDayBounds(now: Date, timeZone: string): { start: Date; end: Date }`, basado en `Intl.DateTimeFormat`.
  - Tablas Drizzle de §6 marcadas ✅, más `ai_interactions`, `login_attempts (id, at, ok)` y `review_idempotency (key PK, card_id, created_at)`. Exporta `type DB = DrizzleD1Database<typeof schema>` y `getDb(env: Env): DB`.
  - Columnas añadidas a §6: `profile.timezone` (default `'Europe/Madrid'`), `profile.request_retention` (default 0.9), `profile.new_cards_per_day` (default 10), `srs_cards.last_exercise_id` (para no repetir ejercicio de gramática), `exercise_attempts.verified_use_item_id` (nulable).
  - `srs_cards`: `item_id` y `grammar_topic_id` nulables, con `CHECK ((item_id IS NULL) <> (grammar_topic_id IS NULL))`, índice único `(item_id, card_type)` e índice en `due`.
  - `lexical_items`: índice único en `lemma` (columna nueva, término normalizado/lematizado, ver Task 6).

- [ ] **Step 1: Tests que fallan.**
  - `localDayBounds(new Date('2026-03-01T23:30:00Z'), 'Europe/Madrid')`: 23:30Z es la 00:30 del 2 de marzo en Madrid, así que `start === '2026-03-01T23:00:00.000Z'` y `end === '2026-03-02T23:00:00.000Z'`.
  - Cambio de hora: `localDayBounds(new Date('2026-03-29T12:00:00Z'),'Europe/Madrid')` → el día dura 23 h.
  - `errorTags.test.ts`: cada `GRAMMAR_CATEGORIES` tiene al menos un tag. Cada `grammarTopicSlug` referenciado sigue el formato kebab-case.
  - `schema.test.ts` (con `applyD1Migrations`): insertar en `srs_cards` con `item_id` y `grammar_topic_id` a la vez lanza error. Sin ninguno de los dos, también lanza error.
- [ ] **Step 2:** Ejecutar `pnpm -r test`. Esperado: FAIL.
- [ ] **Step 3:** Implementar los enums, el esquema y `localDayBounds`. Generar la migración con `drizzle-kit generate` y añadir a mano el CHECK si drizzle-kit no lo emite. Configurar el pool de Vitest para leer `drizzle/` con `readD1Migrations` y aplicarlas en `setupFiles`.
- [ ] **Step 4:** Ejecutar `pnpm -r test` y `pnpm --filter server exec wrangler d1 migrations apply lla --local`. Esperado: PASS y migración aplicada.
- [ ] **Step 5:** Commit `feat: shared enums, error taxonomy and D1 schema`.

---

### Task 3: Autenticación de un solo usuario

**Files:**
- Create: `apps/server/src/auth/{password.ts,session.ts,routes.ts,middleware.ts}`, `apps/server/scripts/hash-password.ts`
- Create: `apps/web/src/pages/Login.tsx`, `apps/web/src/auth/RequireAuth.tsx`
- Modify: `apps/server/src/app.ts`
- Test: `apps/server/test/auth.test.ts`, `apps/server/test/password.test.ts`

**Interfaces:**
- Produces:
  - `hashPassword(pw: string, iterations?: number): Promise<string>` con formato `pbkdf2$sha256$<iter>$<saltB64>$<hashB64>` e `iterations` por defecto 100000.
  - `verifyPassword(pw: string, stored: string): Promise<boolean>`, con comparación en tiempo constante.
  - Rutas: `POST /api/auth/login {password}` → 204 + cookie `sid`; `POST /api/auth/logout` → 204; `GET /api/auth/me` → `{ ok: true }`.
  - Cookie: firmada con `SESSION_SECRET` (`setSignedCookie` de Hono), con payload `{ exp }`, `HttpOnly; Secure; SameSite=Lax; Path=/; Max-Age=2592000`.
  - `requireSession` middleware aplicado a `/api/*` salvo login y health. El script se ejecuta con `pnpm hash-password` y escribe el hash por stdout.

- [ ] **Step 1: Tests que fallan.**
  - `verifyPassword('x', await hashPassword('x'))` → `true`. Con `'y'` → `false`.
  - `GET /api/ai/capabilities` sin cookie → 401.
  - Login correcto → 204 con `set-cookie` que contiene `HttpOnly` y `Secure`. Con esa cookie, `GET /api/auth/me` → 200.
  - 5 logins fallidos y después el correcto, todo dentro de 15 min → el sexto responde 429.
  - Cookie con `exp` pasado → 401.
  - Cookie manipulada → 401.
- [ ] **Step 2:** Ejecutar `pnpm --filter server test auth`. Esperado: FAIL.
- [ ] **Step 3:** Implementar. La ventana del rate limit se cuenta en `login_attempts` (solo los fallos de los últimos 15 min). En el test, usar 1000 iteraciones vía `env` para respetar el CPU.
- [ ] **Step 4:** Web: página de login y guard. Un 401 en cualquier `api()` redirige a `/login`.
- [ ] **Step 5:** Ejecutar `pnpm -r test`. Esperado: PASS.
- [ ] **Step 6:** Commit `feat: single-user auth with PBKDF2 and signed session cookie`.

---

### Task 4: Dominio SRS (FSRS + calificación de respuestas)

**Files:**
- Create: `apps/server/src/domain/srs.ts`, `apps/server/src/domain/grading.ts`
- Test: `apps/server/test/domain/srs.test.ts`, `apps/server/test/domain/grading.test.ts`

**Interfaces:**
- Produces:
  - `type CardState = { due: Date; stability: number; difficulty: number; elapsedDays: number; scheduledDays: number; reps: number; lapses: number; state: 'new'|'learning'|'review'|'relearning'; lastReview: Date|null }`.
  - `newCardState(now: Date): CardState`.
  - `scheduleReview(card: CardState, rating: Rating, now: Date, retention: number): { card: CardState; log: { before: CardState; after: CardState } }`. Hace de adaptador sobre `ts-fsrs` (`fsrs({ request_retention })`, `.next(card, now, grade)`), con mapeo explícito de los enums numéricos.
  - `shouldUnlockAdvanced(recall: CardState): boolean` → `recall.stability >= 3`.
  - `gradeTypedAnswer(accepted: string[], given: string): { correct: boolean; suggested: Rating }`.
  - `normalizeAnswer(s: string): string`.
  - `CONTRACTIONS: Record<string,string>` (por ejemplo `"don't" → "do not"`, `"i'm" → "i am"` y una lista de unas 40).

- [ ] **Step 1: Tests que fallan.**
  - `scheduleReview(newCardState(t0), 'good', t0, 0.9).card.state !== 'new'` y `reps === 1`.
  - Tras 'again' sobre una tarjeta en review, `lapses` sube 1 y el estado pasa a `relearning`.
  - Con retención 0.95, `scheduledDays` es menor o igual que con 0.9 en la misma secuencia.
  - `shouldUnlockAdvanced({...s, stability: 2.99})` → false. Con `3` → true.
  - `normalizeAnswer('  Don’t!! ')` → `"do not"`.
  - `gradeTypedAnswer(["don't"], 'do not').correct` → true.
  - `gradeTypedAnswer(['environment'], 'enviroment')` → correct true (1 error de edición, más de 6 letras) y `suggested: 'hard'`.
  - `gradeTypedAnswer(['would'], 'wold')` → false (4 letras: sin tolerancia) y `suggested: 'again'`.
  - Una respuesta exacta → `suggested: 'good'`.
  - `gradeTypedAnswer(['set up'], 'setup')` → false.
- [ ] **Step 2:** Ejecutar `pnpm --filter server test domain/srs domain/grading`. Esperado: FAIL.
- [ ] **Step 3:** Implementar. La tolerancia de edición es por palabra (distancia de Levenshtein ≤ 1 en palabras de más de 6 letras, con el mismo número de palabras).
- [ ] **Step 4:** Ejecutar los tests. Esperado: PASS.
- [ ] **Step 5:** Commit `feat: FSRS scheduling adapter and typed-answer grading`.

---

### Task 5: Dominio de estado de ítem y estimación de habilidad

**Files:**
- Create: `apps/server/src/domain/mastery.ts`, `apps/server/src/domain/skills.ts`
- Test: `apps/server/test/domain/mastery.test.ts`, `apps/server/test/domain/skills.test.ts`

**Interfaces:**
- Consumes: `CardState` (Task 4).
- Produces:
  - `deriveItemStatus(input: { cards: Partial<Record<'recognition'|'recall'|'cloze'|'production', CardState>>; lastRecallRating: Rating|null; previousStatus: ItemStatus; hasVerifiedUse: boolean }): ItemStatus`.
  - `isPending(cards: CardState[], dayEnd: Date): boolean`.
  - `updateSkillScore(prev: { cefr: Cefr; score: number }, accuracy: number, itemCefr: Cefr): { cefr: Cefr; score: number }`. Usa una EMA con α = 0.1 y con objetivo `accuracy*100` solo si `itemCefr === prev.cefr`. Si `itemCefr` está por encima, solo sube. Si está por debajo, solo baja. El valor se limita a 0–100 y **nunca cambia `cefr`** (§7.3).

- [ ] **Step 1: Tests que fallan.** Una tabla de casos de `deriveItemStatus`, uno por estado de §7.2:
  - Sin reps → `new`.
  - recall en `learning` → `learning`.
  - recognition y recall en review con recall.stability 10 → `consolidating`.
  - Ambas ≥ 21 → `learned`.
  - Ambas ≥ 21, cloze y production ≥ 21, pero `hasVerifiedUse: false` → `learned`, **no** `mastered`.
  - Lo mismo con `true` → `mastered`.
  - previousStatus `learned` y lastRecallRating `again` → `forgotten`.
  - Un solo repaso 'easy' de recall y recognition → nunca `learned` (criterio 12).
  - `updateSkillScore({cefr:'B1',score:50}, 1, 'B1')` → `{cefr:'B1', score:55}`.
  - Con 100 llamadas de accuracy 1, `cefr` sigue en `'B1'` y el score ≤ 100.
- [ ] **Step 2:** Ejecutar `pnpm --filter server test domain/mastery domain/skills`. Esperado: FAIL.
- [ ] **Step 3:** Implementar.
- [ ] **Step 4:** Ejecutar. Esperado: PASS.
- [ ] **Step 5:** Commit `feat: item status derivation and skill score update`.

---

### Task 6: Vocabulario — API, diccionario y UI de fichas

**Files:**
- Create: `packages/shared/src/text/{tokenize.ts,lemmatize.ts,irregulars.ts}`, `packages/shared/src/schemas/vocab.ts`
- Create: `apps/server/src/vocab/{routes.ts,repo.ts,dictionary.ts,status.ts}`, `apps/server/src/errors/record.ts`
- Create: `apps/web/src/pages/vocab/{VocabList.tsx,VocabCard.tsx,VocabEditor.tsx}`, `apps/web/src/components/WordPanel.tsx`
- Test: `packages/shared/test/text.test.ts`, `apps/server/test/vocab.test.ts`, `apps/web/src/pages/vocab/VocabEditor.test.tsx`

**Interfaces:**
- Consumes: `newCardState`, `deriveItemStatus`, `isPending`, `localDayBounds`.
- Produces:
  - `tokenize(text: string): Token[]` con `Token = { text: string; start: number; end: number; isWord: boolean; sentenceIndex: number }`.
  - `sentenceAt(text: string, offset: number): string`.
  - `lemmatize(word: string): string`, que usa la tabla de irregulares y las reglas -s/-es/-ies, -ed/-ied y -ing con consonante doble.
  - `lemmaKey(term: string): string`, que lematiza cada palabra y une con espacio.
  - Esquemas zod: `LexicalItemInput` (todos los campos de la ficha del Apéndice A, con anidados senses, examples, relations y mistakes) y `SaveFromContextInput { term; sentence; sourceType: 'reading'|'grammar'|'manual'; sourceId?; sourceOffset? }`.
  - Rutas:
    - `GET /api/vocab?status=&q=&pending=1`
    - `GET /api/vocab/stats` → `Record<ItemStatus|'pending', number>`
    - `GET /api/vocab/:id`, `POST /api/vocab`, `PUT /api/vocab/:id`, `DELETE /api/vocab/:id`
    - `POST /api/vocab/save-from-context` → `{ item, created: boolean }`
    - `GET /api/dictionary/:term` → `{ ipa?, audioUrl?, senses: {pos, definitionEn}[], synonyms, antonyms } | 404`. Hace de proxy a `https://api.dictionaryapi.dev/api/v2/entries/en/<term>`, con caché de 7 días vía `caches.default`.
  - `refreshItemStatus(db, itemId, now): Promise<ItemStatus>` en `status.ts`. Lee las tarjetas, el último log de recall y los verified uses, y escribe `lexical_items.status`.
  - `recordError(db, e: { skill; errorTag; targetType?; targetId?; sourceType; sourceId; snippet; correction? }): Promise<void>` en `errors/record.ts`.
  - Crear un ítem inserta en batch el ítem y las tarjetas `recognition` y `recall`. El ítem empieza en status `new`.
  - UI: lista con filtros por estado, contadores, ficha completa (IPA, botón de audio con `audioUrl` o, si no hay, `speechSynthesis`), editor manual con todos los campos y botón "Autofill from dictionary". `WordPanel` es reutilizable por Reading y Grammar: recibe `{ term, sentence, source }`, muestra la ficha propia si existe y si no la consulta al diccionario, y tiene un botón Save.

- [ ] **Step 1: Tests que fallan.**
  - `lemmatize('running')==='run'`, `lemmatize('studies')==='study'`, `lemmatize('went')==='go'`, `lemmatize('better')==='good'`.
  - `lemmaKey('Gave Up')==='give up'`.
  - `tokenize("I don’t know.")`: 3 tokens de palabra (`don’t` es un solo token) y offsets correctos.
  - `sentenceAt('A b. C d e. F.', 6)==='C d e.'`.
  - API: `POST /api/vocab` con ficha *would* (ejemplo del Apéndice A) → 201 y existen 2 `srs_cards` (recognition y recall).
  - `save-from-context` con `'deployed'` dos veces desde lecturas distintas → la segunda vez responde `created:false`, hay 1 ítem (lemma `deploy`), 2 `examples` con `origin:'saved_context'` y las 2 tarjetas siguen siendo 2.
  - `PUT` cambia `translation_es` y lo persiste.
  - `GET /api/vocab/stats` refleja los estados.
  - `/api/dictionary/xyzzyq` con fetch mockeado a 404 → 404.
  - Web: el editor envía el payload con los senses añadidos.
- [ ] **Step 2:** Ejecutar `pnpm -r test`. Esperado: FAIL.
- [ ] **Step 3:** Implementar. En `save-from-context`, el ítem nuevo guarda `term` tal como aparece en el diccionario (si lo encuentra) o el lema, y `origin:'dictionary'` si hubo autofill. La tabla `irregulars.ts` incluye unos 150 verbos irregulares y comparativos.
- [ ] **Step 4:** Ejecutar `pnpm -r test`. Esperado: PASS.
- [ ] **Step 5:** Verificación manual: `pnpm dev`, crear *would* a mano, autocompletar *deploy* y comprobar que aparecen en la lista con estado `new`.
- [ ] **Step 6:** Commit `feat: vocabulary cards, personal dictionary and dictionary lookup`.

---

### Task 7: Sesión de repaso (cola, modalidades, registro)

**Files:**
- Create: `apps/server/src/reviews/{routes.ts,queue.ts,apply.ts,prompt.ts}`, `packages/shared/src/schemas/review.ts`
- Create: `apps/web/src/pages/practice/{ReviewSession.tsx,cards/RecognitionCard.tsx,cards/RecallCard.tsx,cards/ClozeCard.tsx,cards/ProductionCard.tsx,cards/ReconstructionCard.tsx,cards/GrammarClozeCard.tsx}`
- Test: `apps/server/test/reviews.test.ts`, `apps/server/test/domain/queue.test.ts`, `apps/web/src/pages/practice/ReviewSession.test.tsx`

**Interfaces:**
- Consumes: `scheduleReview`, `gradeTypedAnswer`, `shouldUnlockAdvanced`, `refreshItemStatus`, `recordError`, `localDayBounds`.
- Produces:
  - `buildQueue(due: QueueCard[], fresh: QueueCard[], newLimit: number, newDoneToday: number): QueueCard[]`. Función pura. Las vencidas van primero, ordenadas por `due`. Intercala de forma que no haya dos tarjetas del mismo `itemId` seguidas si se puede evitar y alterna `cardType`. Las nuevas se limitan a `max(0, newLimit - newDoneToday)`.
  - `GET /api/reviews/queue?limit=50` → `ReviewPrompt[]`, donde `ReviewPrompt = { cardId; cardType; prompt: {...}; accepted?: string[] }`. Las tarjetas production no llevan `accepted`. Las `grammar_cloze` traen un ejercicio elegido al azar entre los autocorregibles del tema, distinto de `last_exercise_id`.
  - `prompt.ts`: `buildPrompt(cardType, item|topicExercise): ReviewPrompt['prompt']`. Por modalidad:
    - recognition: muestra el término y una frase de ejemplo; se pide el significado.
    - recall: muestra la `translation_es` o la definición; se pide el término.
    - cloze: frase de `examples` con el término tapado.
    - production: muestra el término y la rúbrica.
    - reconstruction: muestra las palabras barajadas de un ejemplo.
  - `POST /api/reviews/:cardId { rating, responseText?, responseMs, idempotencyKey }` → `{ nextDue, itemStatus? }`. En un único `db.batch` hace: idempotencia, `review_logs`, la actualización de la tarjeta, el desbloqueo de cloze y production si `shouldUnlockAdvanced` (se insertan como nuevas) y `activity_log`. Después llama a `refreshItemStatus`. Si `was_correct=false` registra `recordError` con `vocab.recall_failure`, o con el `errorTag` del ejercicio en las de gramática.
  - Web: la sesión muestra la nota sugerida por `gradeTypedAnswer` (cliente, compartido) y deja cambiarla. Atajos 1–4 y Enter. Si el envío falla, lo reintenta con el mismo `idempotencyKey` y no pierde la respuesta. Sin puntos ni rachas.

- [ ] **Step 1: Tests que fallan.**
  - `buildQueue` con 3 vencidas del mismo ítem y 2 de otro → no hay adyacentes del mismo ítem cuando es posible.
  - Con `newLimit 10` y `newDoneToday 8`, solo entran 2 nuevas.
  - API: una tarjeta con `due` = 23:30Z del 1 de marzo, `now` = 23:40Z y timezone Madrid → aparece en la cola. El conteo "hoy" usa `localDayBounds`.
  - El mismo `idempotencyKey` enviado dos veces → 1 `review_logs` y `reps === 1`.
  - Un repaso de recall que deja `stability ≥ 3` → existen las tarjetas `cloze` y `production`.
  - Un repaso con `rating 'again'` en recall → hay una fila en `error_events` con `vocab.recall_failure`.
  - Tarjeta `grammar_cloze` en dos colas consecutivas → los `exerciseId` son distintos (con un tema de ≥ 2 ejercicios).
  - Web: respuesta tecleada "dont" para el accepted "don't" → se muestra la sugerencia "Good".
- [ ] **Step 2:** Ejecutar `pnpm -r test`. Esperado: FAIL.
- [ ] **Step 3:** Implementar. Mover `gradeTypedAnswer` y `normalizeAnswer` a `packages/shared/src/grading.ts` (el servidor lo reexporta) para que el cliente lo use.
- [ ] **Step 4:** Ejecutar `pnpm -r test`. Esperado: PASS.
- [ ] **Step 5:** Verificación manual: repasar 3 tarjetas en un viewport de móvil.
- [ ] **Step 6:** Commit `feat: review queue, modalities and idempotent review logging`.

---

### Task 8: Pipeline de contenido semilla

**Files:**
- Create: `content/README.md` (formatos), `content/grammar/`, `content/comparisons/`, `content/readings/`, `content/assessment/`, `content/frequency/`
- Create: `packages/shared/src/schemas/content.ts`, `apps/server/scripts/build-seed.ts`, script raíz `pnpm seed` (`build-seed` + `wrangler d1 execute lla --local --file=.seed/seed.sql`) y `pnpm seed:remote`
- Test: `apps/server/test/seed.test.ts`

**Interfaces:**
- Produces:
  - Formatos:
    - `content/grammar/<slug>.md`: frontmatter `{slug, category, cefr, title, order, examples[], mistakes[{wrong,right,explanation}], exercises[{id,type,prompt,answer:{accepted[],explanation},errorTag}]}`. El cuerpo tiene secciones `## Explanation`, `## Structure`, `## Contrasts`, `## Situations` y `## Free production`.
    - `content/comparisons/<slug>.json`: `{slug,a,b,explanationMd,pairs:[{a,b,noteEs}],topicSlugs[]}`.
    - `content/readings/<slug>.md`: frontmatter `{slug,title,cefr,topic,sourceKind,sourceUrl?,license?,author?,pedagogicalGoal,questions:[{id,type:'comprehension_q'|'main_idea',prompt,options?,accepted[],explanation}],openQuestion}`.
    - `content/assessment/{vocab.json,grammar.json,reading.json}` (formato en Task 10).
    - `content/frequency/top.txt`: una palabra por línea por orden de frecuencia, con la licencia anotada en `content/README.md`.
  - `buildSeedSql(contentDir: string): string`. Valida con zod (y falla con el nombre de archivo si algo no es válido) y genera `INSERT ... ON CONFLICT(slug) DO UPDATE` para el contenido. Los ids son estables, derivados del slug. **Nunca toca tablas de usuario.**
  - `difficultyOf(text: string, rank: Map<string, number>): number` en `packages/shared/src/text/difficulty.ts`. Se calcula como `round(100 * (0.7 * pctOutside3k + 0.3 * min(avgSentenceLen/30, 1)))`, donde `pctOutside3k` es la fracción de lemas con rango > 3000 o ausentes.

- [ ] **Step 1: Tests que fallan.**
  - Un tema de gramática sin `category` válida hace que `buildSeedSql` lance un error que contiene el nombre del archivo.
  - Ejecutar dos veces el SQL generado sobre D1 → el mismo número de filas en `grammar_topics`.
  - El seed no borra un `exercise_attempts` existente.
  - `difficultyOf` sobre un texto de solo palabras top-100 y frases cortas → < 15.
  - Cada `errorTag` de los ejercicios existe en `ERROR_TAGS`.
- [ ] **Step 2:** Ejecutar `pnpm --filter server test seed`. Esperado: FAIL.
- [ ] **Step 3:** Implementar con fixtures mínimos en `apps/server/test/fixtures/content/`.
- [ ] **Step 4:** Ejecutar. Esperado: PASS.
- [ ] **Step 5:** Commit `feat: validated, idempotent seed content pipeline`.

---

### Task 9: Contenido semilla real

**Files:**
- Create:
  - `content/grammar/*.md`: 14 temas, uno por categoría, nivel B1–B2, cada uno con 8–12 ejercicios autocorregibles + 1 de producción libre.
  - `content/comparisons/*.json`: las 6 del Apéndice A + `make-vs-let`, `say-vs-tell`, `will-vs-going-to` y `used-to-vs-would`.
  - `content/readings/*.md`: 12 lecturas B1–C1. Software Development ×3, Technology ×2, y una de cada una de las otras 6 categorías + 1 extra de Business. Todas con `sourceKind: ai_generated` y 4–6 preguntas.
  - `content/frequency/top.txt`.
- Test: `pnpm seed` (la validación del pipeline es el test).

**Interfaces:**
- Consumes: los formatos de Task 8.

- [ ] **Step 1:** Redactar el contenido. Ejemplos contextualizados en entornos de software y trabajo (reuniones, code review, entrevistas). Las explicaciones de gramática van en español claro, y los ejemplos en inglés con su traducción. Cada error frecuente apunta a un `errorTag`, añadiendo tags nuevos en `ERROR_TAGS` si hace falta.
- [ ] **Step 2:** Ejecutar `pnpm seed`. Esperado: termina sin errores de validación y `SELECT count(*) FROM grammar_topics` → 14, `readings` → 12, `comparisons` → 10.
- [ ] **Step 3:** Commit `content: seed grammar topics, comparisons, readings and frequency list`.

---

### Task 10: Evaluación inicial

**Files:**
- Create: `apps/server/src/domain/assessment.ts`, `apps/server/src/assessment/routes.ts`, `content/assessment/{vocab.json,grammar.json,reading.json}`
- Create: `apps/web/src/pages/assessment/{AssessmentIntro.tsx,VocabStep.tsx,GrammarStep.tsx,ReadingStep.tsx,AssessmentResult.tsx}`
- Test: `apps/server/test/domain/assessment.test.ts`, `apps/server/test/assessment.test.ts`

**Interfaces:**
- Consumes: `recordError`, `ERROR_TAGS`.
- Produces:
  - Formato del banco:
    - `vocab.json`: `{ bands: [{ size: 1000|2000|3000|5000|8000, real: string[12], pseudo: string[4], recall: [{definitionEn, accepted[]}] }] }`, con 5 bandas.
    - `grammar.json`: `{ items: [{id, cefr:'A2'|'B1'|'B2'|'C1', prompt, accepted[], errorTag}] }`, 6 por nivel.
    - `reading.json`: 3 textos B1/B2/C1 con 4–5 preguntas cada uno.
  - Puntuación (constantes exportadas `ASSESSMENT_THRESHOLDS`; las fórmulas son de §7.4):
    - `scoreVocab(answers: { band: number; real: Record<string, boolean>; pseudo: Record<string, boolean>; recallCorrect: number }[]): { estimatedSize: number; cefr: Cefr; score: number }`.
    - `scoreGrammar(answers: { cefr: Cefr; correct: boolean }[]): { cefr: Cefr; score: number; stopAfter?: Cefr }`.
    - `nextGrammarLevel(answersSoFar): Cefr | 'stop'`.
    - `scoreReading(results: { cefr: Cefr; correct: number; total: number }[]): { cefr: Cefr; score: number }`.
  - Rutas: `POST /api/assessments` → `{id}`; `GET /api/assessments/:id/next` → el siguiente bloque; `POST /api/assessments/:id/answers`; `POST /api/assessments/:id/finish`. Al terminar se escriben `skill_estimates` (vocabulary, grammar y reading con `confidence:'medium'`, `source:'assessment'`), `skill_estimate_history` y `error_events` de los fallos de gramática con `sourceType:'assessment'`. Las otras 4 habilidades quedan intactas (B1, `confidence:'none'`).
  - La primera vez que se abre la app sin perfil, `GET /api/profile` crea el perfil por defecto y las 7 `skill_estimates` en B1/`declared`/`none`, y el Dashboard ofrece la evaluación.

- [ ] **Step 1: Tests que fallan.**
  - `scoreVocab` con todas las reales sí y todas las pseudo no en las bandas 1k–3k, y todo no en 5k y 8k → `estimatedSize` ≈ 3000 (±250) y `cefr: 'B1'`.
  - El mismo caso marcando todas las pseudo como "sí" → `estimatedSize` < 1500 (penalización).
  - `scoreGrammar` con B1 6/6, B2 4/6 y C1 2/6 → `cefr:'B2'`, `score ≈ 33`.
  - `nextGrammarLevel` tras A2 1/6 → `'stop'`.
  - `scoreReading` con B1 4/5, B2 3/5 y C1 1/4 → `B1`.
  - Si ninguno llega al 70 % → `A2`.
  - API: el flujo completo deja la `skill_estimates.reading` con `source:'assessment'` y la de `listening` sin cambios.
- [ ] **Step 2:** Ejecutar `pnpm --filter server test assessment`. Esperado: FAIL.
- [ ] **Step 3:** Implementar el dominio, las rutas, el contenido del banco (seed ampliado: la evaluación se lee de tablas `assessment_items` que crea una nueva migración en esta tarea) y la UI del asistente (unos 20 min, con barra de progreso, sin feedback de acierto durante la prueba). El resultado lleva la etiqueta "Estimación orientativa, no certificación".
- [ ] **Step 4:** Ejecutar `pnpm -r test`. Esperado: PASS.
- [ ] **Step 5:** Commit `feat: initial placement assessment with scored skill estimates`.

---

### Task 11: Reading — biblioteca, lector y post-lectura

**Files:**
- Create: `apps/server/src/reading/{routes.ts,cloze.ts}`, `packages/shared/src/schemas/reading.ts`
- Create: `apps/web/src/pages/library/{Library.tsx,Reader.tsx,PostReading.tsx,AddText.tsx}`, `apps/web/src/components/ReaderText.tsx`
- Test: `apps/server/test/reading.test.ts`, `apps/server/test/domain/cloze.test.ts`, `apps/web/src/components/ReaderText.test.tsx`

**Interfaces:**
- Consumes: `tokenize`, `sentenceAt`, `lemmaKey`, `difficultyOf`, `WordPanel`, `updateSkillScore`, `refreshItemStatus`, `recordError`.
- Produces:
  - `GET /api/readings?cefr=&topic=&length=short|medium|long&sourceKind=&maxDifficulty=` (short < 400 palabras, medium < 900, long el resto).
  - `GET /api/readings/:id` → la lectura, el progreso y `knownLemmas: Record<string, ItemStatus>` (solo los lemas presentes en el texto).
  - `POST /api/readings` (texto del usuario `{title, body, cefr?, topic, sourceUrl?, license?}`): `sourceKind:'user'`, calcula `word_count` y `difficulty`. Si `body.length > 60000` responde 413 `{ message: 'Text too long (max 60,000 characters)' }`.
  - `PUT /api/readings/:id/progress {status, position}`.
  - `buildClozeExercises(body: string, terms: { itemId: string; lemma: string }[], max = 5): { itemId; sentence; blanked; accepted: string[] }[]`. Para cada término busca la primera frase que contiene una forma con ese lema, tapa esa forma y acepta la forma tal como aparece.
  - `GET /api/readings/:id/activities` → las preguntas semilla, `openQuestion` y los clozes generados con los ítems guardados desde esta lectura (se persisten como `exercises` con `origin:'template'` y `validated:true`).
  - `POST /api/exercises/:id/attempt {response, selfRating?}` → `{ isCorrect: boolean|null, explanation }`:
    - Si la respuesta es autocorregible y correcta en un cloze de un ítem, guarda `verified_use_item_id` y llama a `refreshItemStatus`.
    - Si falla una pregunta de comprensión, `recordError('reading.comprehension')`.
    - Actualiza la habilidad reading con `updateSkillScore` y la precisión del intento.
    - Las respuestas abiertas o los resúmenes guardan `is_correct:null` con la autoevaluación.
  - `ReaderText`: renderiza los tokens como `<span>` (nunca `dangerouslySetInnerHTML`). Clases según `knownLemmas`: known = learned/mastered, learning = el resto de estados, unknown = sin ítem. Al tocar una palabra se abre `WordPanel`. Una selección de varias palabras forma una expresión. "Read aloud" usa `speechSynthesis` frase a frase. Los botones "Translate in context" y "Explain grammar" aparecen desactivados con el texto "Requires AI (Phase 2)". Insignia de origen: Authentic / AI-generated / Your text.

- [ ] **Step 1: Tests que fallan.**
  - `buildClozeExercises('We deployed it yesterday. Deploying is easy.', [{itemId:'1', lemma:'deploy'}])` → `blanked === 'We ____ it yesterday.'`, `accepted: ['deployed']`.
  - `POST /api/readings` con body de 60 001 caracteres → 413.
  - `POST /api/readings` con `body: '<img src=x onerror=alert(1)>'` → 201. En el render de `ReaderText` no hay ningún elemento `img` y el texto aparece literal.
  - Un intento correcto de un cloze → `exercise_attempts.verified_use_item_id` coincide con el `itemId`.
  - Un fallo en una pregunta de comprensión → hay una fila en `error_events` con `reading.comprehension`.
  - Un texto propio aparece en la biblioteca con `sourceKind:'user'` y su difficulty calculada.
  - `ReaderText` marca `deploy` como clase `learning` si `knownLemmas.deploy='consolidating'`.
- [ ] **Step 2:** Ejecutar `pnpm -r test`. Esperado: FAIL.
- [ ] **Step 3:** Implementar el servidor y la UI. Tipografía de lectura cómoda: 18–20px, `max-width: 68ch`, interlineado 1.6. En móvil, `WordPanel` es una hoja inferior.
- [ ] **Step 4:** Ejecutar `pnpm -r test`. Esperado: PASS.
- [ ] **Step 5:** Verificación manual: abrir una lectura semilla, guardar 3 palabras (con la frase de contexto) y comprobar que entran en el SRS y que el resaltado cambia.
- [ ] **Step 6:** Commit `feat: reading library, interactive reader and post-reading activities`.

---

### Task 12: Grammar — biblioteca, ejercicios, SRS y Compare Expressions

**Files:**
- Create: `apps/server/src/grammar/routes.ts`
- Create: `apps/web/src/pages/learn/{GrammarIndex.tsx,GrammarTopic.tsx,CompareIndex.tsx,Compare.tsx}`
- Test: `apps/server/test/grammar.test.ts`

**Interfaces:**
- Consumes: `POST /api/exercises/:id/attempt` (Task 11), `newCardState`, `recordError`, `updateSkillScore`.
- Produces:
  - `GET /api/grammar?category=&cefr=` (lista agrupada por categoría, con un indicador "in SRS" y el porcentaje de aciertos de los últimos intentos).
  - `GET /api/grammar/:slug` (tema completo con sus ejercicios, sin `accepted`, y los errores frecuentes).
  - `POST /api/grammar/:slug/srs` → crea una tarjeta `grammar_cloze` y responde 201. Si ya existe responde 200.
  - `GET /api/comparisons`, `GET /api/comparisons/:slug`.
  - En un intento fallido de un ejercicio de gramática, `recordError` con el `errorTag` del ejercicio. Toda corrección de gramática actualiza la habilidad grammar.
  - UI del tema, en este orden: Explicación → Estructura → Contraste → Ejemplos → Situaciones → Errores frecuentes → Ejercicios (feedback inmediato con explicación) → Producción libre (texto guardado con rúbrica autoevaluada) → botón "Add to reviews". Las palabras de los ejemplos se pueden tocar (`WordPanel`, `sourceType:'grammar'`).

- [ ] **Step 1: Tests que fallan.**
  - `GET /api/grammar` devuelve las 14 categorías.
  - `GET /api/grammar/:slug` no incluye `accepted` en ningún ejercicio.
  - Dos `POST /api/grammar/:slug/srs` seguidos → una sola tarjeta.
  - Un intento incorrecto → hay una fila en `error_events` con el `errorTag` del ejercicio.
  - `GET /api/comparisons/would-vs-could` incluye pares contrastivos.
- [ ] **Step 2:** Ejecutar `pnpm --filter server test grammar`. Esperado: FAIL.
- [ ] **Step 3:** Implementar el servidor y la UI.
- [ ] **Step 4:** Ejecutar `pnpm -r test`. Esperado: PASS.
- [ ] **Step 5:** Commit `feat: grammar library, exercises, SRS cards and compare expressions`.

---

### Task 13: Plan diario, sesiones de estudio y Dashboard

**Files:**
- Create: `apps/server/src/domain/planner.ts`, `apps/server/src/dashboard/routes.ts`, `apps/server/src/sessions/routes.ts`, `apps/server/src/errors/recurring.ts`
- Create: `apps/web/src/pages/Dashboard.tsx`, `apps/web/src/components/{PlanBlocks.tsx,SkillLevels.tsx,SessionFinishDialog.tsx}`
- Test: `apps/server/test/domain/planner.test.ts`, `apps/server/test/dashboard.test.ts`

**Interfaces:**
- Consumes: `localDayBounds`, `ERROR_TAGS`.
- Produces:
  - `buildDailyPlan(input: { minutes: 15|25|40|60; dueCount: number; newAvailable: number; newLimit: number; skills: { skill: Skill; cefr: Cefr; score: number }[]; topErrors: { tag: ErrorTag; count: number }[]; lastSessions: { perceivedDifficulty: number|null; accuracy: number|null }[]; readingCefr: Cefr; lastActivityByModule: Partial<Record<'reviews'|'grammar'|'reading'|'vocab', Date>> }): PlanBlock[]`.
  - `PlanBlock = { kind: 'reviews'|'grammar_reinforcement'|'reading'|'new_words'|'production'; minutes: number; reasonEs: string; target?: { slug?: string; cefr?: Cefr; count?: number } }`.
  - Algoritmo (§7.5):
    - El repaso ocupa `min(due*12s, 40%)`.
    - El refuerzo (~20 %) va al tema del `topErrors[0]` vía `ERROR_TAGS` (si no hay errores, al tema de la habilidad más débil entre grammar y vocabulary).
    - La lectura (~30 %) va al `readingCefr`, o al nivel siguiente si la última sesión tuvo `perceivedDifficulty ≤ 2` y no hay fatiga.
    - El resto va a `new_words` (o a `production` si no quedan nuevas).
    - Con fatiga (las 2 últimas sesiones con `perceivedDifficulty ≥ 4` o precisión < 0.6) se reduce a la mitad `newLimit` y no se sube el nivel.
    - La suma de minutos es igual a `minutes`. Los bloques de 0 minutos se omiten.
  - `recurringErrors(db, now, days = 30, limit = 3): Promise<{ tag; labelEs; count; topicSlug? }[]>`, con un `GROUP BY` en SQL.
  - `POST /api/sessions {plannedMinutes, plan}` → `{id}`; `POST /api/sessions/:id/finish {perceivedDifficulty}` (calcula `actual_minutes` y la precisión a partir de los `review_logs` y `exercise_attempts` del intervalo).
  - `GET /api/dashboard?minutes=25` → `{ overall: {cefr, label}, skills[], goal, studyMinutesWeek, vocabStats, dueToday, recurringErrors, weekly: {date, minutes, reviews}[7], plan: PlanBlock[] }`. El nivel general es la mediana de las habilidades con `confidence ≠ 'none'` (o B1 declarado si no hay ninguna).
  - Dashboard UI: solo esos bloques. Selector 15/25/40/60. Cada bloque del plan es un enlace a su actividad. Al pulsar "Start" se crea la sesión. Al terminar aparece el diálogo de dificultad percibida (1–5). Las habilidades sin evaluar muestran "Not assessed yet".

- [ ] **Step 1: Tests que fallan.**
  - `buildDailyPlan({minutes:25, dueCount:500, ...})` → el bloque de reviews dura 10 minutos y la suma total es 25.
  - Con `dueCount:0` no hay bloque de reviews.
  - Con `topErrors[0].tag='grammar.present_perfect_vs_past'`, el bloque de refuerzo apunta al slug mapeado y `reasonEs` menciona ese error.
  - Con fatiga, el bloque de lectura tiene `cefr === readingCefr` aunque la última sesión fuese fácil, y `new_words.count ≤ newLimit/2`.
  - `minutes:15` → la suma es 15.
  - Dashboard API: con 3 `error_events` de un tag y 1 de otro → `recurringErrors[0].count === 3`.
  - `weekly` tiene 7 entradas con los días locales de Madrid.
- [ ] **Step 2:** Ejecutar `pnpm --filter server test planner dashboard`. Esperado: FAIL.
- [ ] **Step 3:** Implementar.
- [ ] **Step 4:** Ejecutar `pnpm -r test`. Esperado: PASS.
- [ ] **Step 5:** Verificación manual en móvil y en escritorio: el Dashboard no muestra nada que no salga de D1.
- [ ] **Step 6:** Commit `feat: rule-based daily plan, study sessions and dashboard`.

---

### Task 14: Progress, Settings, exportación y backup

**Files:**
- Create: `apps/server/src/progress/routes.ts`, `apps/server/src/settings/routes.ts`, `apps/server/src/backup/{export.ts,import.ts,cron.ts}`, script raíz `backup:pull` (`wrangler d1 export lla --remote --output=backups/lla-$(date +%F).sql`)
- Create: `apps/web/src/pages/{Progress.tsx,Settings.tsx}`
- Modify: `apps/server/src/index.ts` (`scheduled` → `runBackup`)
- Test: `apps/server/test/progress.test.ts`, `apps/server/test/backup.test.ts`

**Interfaces:**
- Produces:
  - `GET /api/progress` → `{ skills: { skill, history: {date, cefr, score}[] }[], retentionWeekly: { week, pct }[], recurringErrors, studyMinutesWeekly, activitiesCompleted: Record<module, number>, assessments[] }`. `retentionWeekly` es el porcentaje de `review_logs` con `rating ≠ 'again'` sobre tarjetas que antes estaban en `review`.
  - `GET/PUT /api/settings` → `{ profile fields, timezone, requestRetention (0.8–0.97), newCardsPerDay (0–50) }`.
  - `USER_TABLES: readonly string[]` en `export.ts`: todas las tablas de usuario (no las de contenido semilla).
  - `exportPage(db, table, cursor?): Promise<{ rows; nextCursor? }>`.
  - `GET /api/export?table=&cursor=` (paginado, 500 filas). El cliente compone el archivo `lla-export-YYYY-MM-DD.json` con el formato `{ version: 1, exportedAt, tables: Record<string, row[]> }`.
  - `POST /api/import` (por tabla y por lotes, `INSERT OR REPLACE`, con validación de `version`).
  - `runBackup(env, now)`: si `env.BACKUPS` existe, escribe `backups/app-YYYY-MM-DD.json` en R2 y borra los que excedan 14. Si no existe, no hace nada y lo deja en el log.
  - Settings UI: perfil, zona horaria, retención, nuevas al día, tema, "Export data", "Import data" (con confirmación explícita, porque sobrescribe) y "Log out".

- [ ] **Step 1: Tests que fallan.**
  - Exportar y después importar en una D1 vacía → mismo conteo de filas por tabla de `USER_TABLES`.
  - `runBackup` con 15 objetos previos en un R2 de Miniflare → quedan 14 y el más antiguo ha desaparecido.
  - `runBackup` sin binding → no lanza error.
  - `PUT /api/settings` con `requestRetention: 0.99` → 400.
  - `retentionWeekly` con 3 good y 1 again en tarjetas en review → 75.
- [ ] **Step 2:** Ejecutar `pnpm --filter server test progress backup`. Esperado: FAIL.
- [ ] **Step 3:** Implementar. Añadir el binding R2 `BACKUPS` en `wrangler.jsonc` (comentado, con una nota en el README si R2 no está activado).
- [ ] **Step 4:** Ejecutar `pnpm -r test`. Esperado: PASS.
- [ ] **Step 5:** Commit `feat: progress analytics, settings, export/import and R2 backups`.

---

### Task 15: PWA y despliegue en Cloudflare

**Files:**
- Modify: `apps/web/vite.config.ts` (`VitePWA`), `apps/web/index.html`
- Create: `apps/web/public/icons/{icon-192.png,icon-512.png,maskable-512.png}`, `apps/web/src/components/OfflineBanner.tsx`
- Modify: `README.md` (despliegue paso a paso)
- Test: `apps/web/src/components/OfflineBanner.test.tsx`

**Interfaces:**
- Produces:
  - Manifest: `name: "Language Coach"`, `short_name: "Coach"`, `display: "standalone"`, `start_url: "/"`, iconos (incluido el maskable) y `theme_color` del acento.
  - Service worker: `registerType: 'autoUpdate'`, precache del shell y `navigateFallbackDenylist: [/^\/api\//]`. `/api/*` nunca se cachea.
  - `OfflineBanner` aparece cuando `navigator.onLine === false` o cuando un `api()` falla por red.

- [ ] **Step 1: Test que falla.** Al disparar el evento `offline`, `OfflineBanner` muestra "You're offline — changes won't be saved until you reconnect".
- [ ] **Step 2:** Ejecutar `pnpm --filter web test OfflineBanner`. Esperado: FAIL.
- [ ] **Step 3:** Implementar la PWA y el banner.
- [ ] **Step 4:** Ejecutar `pnpm -r test` y `pnpm --filter web build`. Esperado: PASS, y `dist/manifest.webmanifest` y `dist/sw.js` existen.
- [ ] **Step 5:** Escribir los pasos del README en orden exacto:
  1. `pnpm dlx wrangler login`.
  2. `wrangler d1 create lla` y copiar el `database_id` en `wrangler.jsonc`.
  3. `wrangler d1 migrations apply lla --remote`.
  4. `pnpm seed:remote`.
  5. `pnpm hash-password` y después `wrangler secret put APP_PASSWORD_HASH`.
  6. `wrangler secret put SESSION_SECRET` con 32+ bytes aleatorios.
  7. Opcional: `wrangler r2 bucket create lla-backups` y descomentar el binding.
  8. `pnpm deploy` (build de la web + `wrangler deploy`).
  9. Abrir `https://<worker>.<cuenta>.workers.dev` e instalar la PWA. Para Android, introducir la URL en pwabuilder.com y generar el paquete.
- [ ] **Step 6:** Verificación local: `pnpm build && pnpm --filter server exec wrangler dev` y Lighthouse PWA "installable" en Chrome.
- [ ] **Step 7:** Commit `feat: PWA manifest, offline banner and Cloudflare deployment guide`.

---

## Self-review (hecho)

- **Cobertura del spec:**
  - §5 arquitectura, auth, IA nula y PWA → T1, T3 y T15.
  - §6 → T2 (+ `assessment_items` en T10).
  - §7.1 → T4 y T7.
  - §7.2 → T5, T6 y T11 (uso verificado).
  - §7.3 → T5, T10, T11 y T12.
  - §7.4 → T10.
  - §7.5 → T13.
  - §7.6 → T2, T6, T7, T11, T12 y T13.
  - §8 → T6, T7, T11, T12, T13 y T14.
  - §9 → T8 y T9.
  - §10 → T14.
  - §11 → T1 y en cada UI.
  - §12 → todas las tareas.
- **Tipos coherentes:** `CardState`, `Rating`, `ItemStatus`, `ErrorTag`, `refreshItemStatus`, `recordError` y `localDayBounds` se definen una vez y se consumen con la misma firma.
- **Review Focus:** los 5 puntos tienen su test en T2, T4, T6, T7 y T11.
