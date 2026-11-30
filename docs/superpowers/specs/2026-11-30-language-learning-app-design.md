# Personal Language Learning System — Diseño (Fase 1 + modelo global)

Fecha: 2026-11-30 · Estado: aprobado (2026-11-30)

## 1. Intención y por qué

Aplicación web privada, de un único usuario, que actúa como entrenador personal de inglés. El estudiante (nativo de español, B1 estimado) quiere llegar a un B2 sólido y después a C1 para trabajar en empresas internacionales de software: reuniones, entrevistas técnicas, comunicación con equipos extranjeros.

Dificultades prioritarias: comprensión a velocidad natural, bloqueos al hablar, traducción mental, matices contextuales, gramática en uso y vocabulario **activo**.

La app se basa en SRS (FSRS), active recall, comprehensible input, output practice, aprendizaje contextual y feedback explicativo. Todos los módulos comparten un mismo historial de aprendizaje. "Actividad completada" nunca equivale a "conocimiento dominado".

Los requisitos funcionales del usuario se resumen en el Apéndice A (enumeraciones, campos y criterios de calidad). Este diseño fija **cómo** se construye y detalla la **Fase 1**. Las fases 2–5 tendrán cada una su propio diseño, pero el modelo de datos ya las contempla.

## 2. Objetivos, no-objetivos, anti-objetivos

**Objetivos (Fase 1)**
- Estructura general, navegación y autenticación de un solo usuario.
- Perfil del estudiante y evaluación inicial (las habilidades evaluables sin IA ni audio).
- Vocabulary: fichas editables, diccionario personal, SRS con FSRS, varias modalidades de práctica y estadísticas por estado.
- Grammar: biblioteca de temas con contenido semilla, ejercicios y Compare Expressions estático.
- Reading: biblioteca, lector interactivo y actividades posteriores.
- Dashboard con plan diario basado en reglas.
- Persistencia real, exportación y copia de seguridad.
- App instalable como PWA y empaquetable con PWABuilder.

**No-objetivos (por ahora):** integración con LLM (Fase 2), audio, Listening y TTS de proveedor (Fase 3), Speaking, STT y análisis de pronunciación (Fase 4), analítica avanzada y evaluaciones periódicas (Fase 5).

**Anti-objetivos (es un fracaso aunque funcione):**
- Gamificación, puntos, rachas como motivador principal, leaderboards.
- Multiusuario, registro público, pagos, funciones comerciales.
- Dashboard saturado de estadísticas irrelevantes.
- Marcar una palabra como dominada por un único acierto.
- Presentar estimaciones MCER como certificaciones oficiales.
- Interfaces con datos ficticios: todo lo que se muestra sale de datos persistidos reales.
- Lógica de aprendizaje (SRS, estadísticas, plan) que dependa de llamadas a IA.

## 3. Restricciones

- Alojada en internet y usable desde cualquier PC, móvil o tablet. El usuario no tiene VPS ni dominio, así que se prefiere un plan gratuito sin servidor que mantener.
- Se sirve por HTTPS, imprescindible para PWA y, en la Fase 4, para el micrófono.
- Las API keys solo existen en el backend, en variables de entorno.
- Los datos personales, conversaciones y grabaciones son privados. Nada es accesible sin sesión.
- Debe poder exportarse todo y hacerse copia de seguridad.
- La IA queda detrás de una capa de proveedores intercambiable.

## 4. Enfoques considerados

| Enfoque | Ventajas | Inconvenientes |
|---|---|---|
| A. SPA Vite+React + API Hono + SQLite, Docker en VPS | Un contenedor y un archivo de datos. Backup y exportación triviales. Datos en un solo sitio. Sin límites de tiempo para streaming y audio en fases futuras. | Hay que mantener un VPS (poco trabajo) y cuesta unos 4–6 €/mes. |
| B. Next.js + Postgres gestionado (Vercel + Neon) | Sin servidor propio y plan gratuito. | Timeouts serverless que molestan en conversaciones y audio. Grabaciones en un storage aparte. Datos repartidos entre 2–3 proveedores. |
| C. Local-first (IndexedDB + sync) | Totalmente offline. | La sincronización multi-dispositivo es un proyecto en sí. Desproporcionado para una app personal. |
| **D. SPA + API Hono en Cloudflare Workers + D1 (SQLite) + R2** | Gratis, sin servidor que mantener y con HTTPS en `*.workers.dev` sin dominio. Hono y Drizzle (dialecto SQLite) igual que en A. Datos en un único proveedor. | 10 ms de CPU por petición en el plan gratuito. D1 no admite transacciones interactivas (se usa `batch`). R2 pide registrar una tarjeta. |
| Supabase + Vercel / Firebase | Gratis. | Supabase pausa el proyecto tras 7 días sin uso y obliga a migrar a Postgres. Firestore es NoSQL, encaja mal con el modelo relacional, y sus Functions exigen el plan de pago. |

El usuario eligió primero A. Al no disponer de VPS, **cambió a D (Cloudflare)**.

## 5. Arquitectura

```
[Navegador / PWA instalada]
   React SPA (Vite, vite-plugin-pwa)
        │  HTTPS, cookie de sesión
        ▼
[Cloudflare Worker]  Hono  (https://<nombre>.<cuenta>.workers.dev)
   ├─ /api/*      rutas REST (validadas con zod)
   ├─ /*          Workers Static Assets: build de la SPA (fallback SPA)
   ├─ cron        Cron Trigger diario: backup JSON → R2
   ├─ domain/     lógica pura: srs, mastery, planner, assessment, errors
   ├─ ai/         capa de proveedores (interfaces en F1, implementaciones en F2+)
   └─ db/         Drizzle ORM → D1 (SQLite), migraciones con drizzle-kit + wrangler
[R2]  backups/ (F1) · recordings/, audio-cache/ (F3–F4)
```

**Monorepo pnpm**
- `apps/web`: SPA React + TypeScript, React Router, TanStack Query y Tailwind.
- `apps/server`: Worker Hono, Drizzle, migraciones, `wrangler.jsonc` y seeds. El seed se genera como SQL desde `content/` y se aplica con `wrangler d1 execute`, tanto en local como en remoto.
- `packages/shared`: esquemas zod y tipos compartidos entre cliente y servidor (DTOs, enums de dominio).
- `content/`: contenido semilla versionado (gramática, lecturas, banco de evaluación) en Markdown/JSON, que se importa con un script de seed idempotente.

**Lógica de dominio:** se escribe en funciones puras sin acceso a la BD y se testea con Vitest. SRS, maestría, planner y scoring de evaluación no conocen HTTP ni IA.

**Autenticación:** un solo usuario. La contraseña se guarda como hash PBKDF2-SHA256 (WebCrypto, 100k+ iteraciones; argon2 nativo no existe en Workers) en un secret de Wrangler (`APP_PASSWORD_HASH`). Un script local genera el hash. Sesión en cookie `httpOnly`, `Secure`, `SameSite=Lax`, firmada, con duración larga (30 días). Límite de intentos de login: contador en D1 y bloqueo temporal tras 5 fallos en 15 min. No hay registro.

**Capa de IA (solo interfaces en F1):** `LLMProvider`, `SpeechToTextProvider`, `TextToSpeechProvider` y `PronunciationProvider`, cada una con una implementación `null` que responde "no disponible". La UI desactiva las funciones de IA cuando el proveedor es `null`. Las tablas `ai_interactions` (consumo y coste) se crean ya, para que la Fase 2 solo añada implementaciones.

**PWA:** manifest, iconos y service worker con `vite-plugin-pwa`. Shell de la app en caché y peticiones `/api` network-first. No hay modo offline de datos en F1. Si no hay red, se muestra un aviso claro. PWABuilder genera el paquete Android (TWA) desde la URL pública.

**Despliegue:** un único Worker con assets estáticos, desplegado con `wrangler deploy`. Bindings: `DB` (D1) y `BACKUPS` (R2). Secrets: `APP_PASSWORD_HASH`, `SESSION_SECRET` y, más adelante, las keys de IA. El desarrollo local usa `wrangler dev` (Miniflare, D1 local) con Vite. Si R2 no está activado (requiere tarjeta), el cron de backup se desactiva y queda la exportación manual. Un dominio propio es opcional en el futuro.

**Límites a respetar:** el plan gratuito da 10 ms de CPU por petición, y la espera de red no cuenta. Las operaciones pesadas (exportación completa, recálculo de estados) se paginan o se calculan de forma incremental. Las escrituras que deben ser atómicas (un repaso: log + tarjeta + estado del ítem) van en `db.batch()`.

## 6. Modelo de datos

Todas las tablas incluyen `id` y `created_at`. ✅ = se implementa en F1 · ⏳ = se crea en su fase (está aquí para validar que el modelo encaja).

**Perfil y progreso**
- ✅ `profile` (una fila): idioma nativo y objetivo, nivel declarado, objetivo MCER, objetivo profesional, minutos diarios preferidos, modo de corrección por defecto.
- ✅ `skill_estimates`: `skill` (reading|listening|speaking|writing|vocabulary|grammar|pronunciation), `cefr` (A1–C2), `score` 0–100 dentro de la banda, `confidence` (none|low|medium|high), `source` (declared|assessment|activity), `updated_at`.
- ✅ `skill_estimate_history`: snapshots para la evolución temporal.
- ✅ `assessments`: `kind` (placement|periodic), `started_at`, `finished_at`, `results` JSON por habilidad.
- ✅ `study_sessions`: `started_at`, `ended_at`, `planned_minutes`, `actual_minutes`, `perceived_difficulty` 1–5 (se pregunta al terminar), `plan` JSON.
- ✅ `activity_log`: evento genérico (`module`, `activity_type`, `ref_id`, `duration_s`, `score`). Alimenta el tiempo de estudio y las actividades completadas.

**Vocabulario**
- ✅ `lexical_items`: `term`, `kind` (word|phrase|phrasal_verb|idiom|collocation), `pos`, `ipa`, `audio_url`, `cefr`, `notes`, `origin` (manual|dictionary|ai|seed), `status` (se deriva y se cachea, ver §7.2).
- ✅ `senses`: `item_id`, `definition_en`, `translation_es`, `usage_context` (por ejemplo "petición cortés" o "hipótesis"), `register` (formal|neutral|informal).
- ✅ `examples`: `item_id`, `sense_id?`, `sentence_en`, `translation_es?`, `context_label`, `origin` (saved_context|dictionary|manual|ai|seed), `source_type` + `source_id` + `source_offset` (de dónde se guardó: una lectura, un tema de gramática…).
- ✅ `item_relations`: `item_id`, `relation` (synonym|antonym|related|variation), `term`, `related_item_id?`.
- ✅ `common_mistakes`: `target_type` (item|grammar_topic), `target_id`, `wrong`, `right`, `explanation`.

**SRS**
- ✅ `srs_cards`: una por (`item_id`, `card_type`). `card_type` puede ser `recognition` (EN→ES / significado), `recall` (ES→EN, definición→palabra), `cloze` (completar en contexto), `production` (construir oración), `audio` (⏳ F3) y `reconstruction` (reordenar o reconstruir la expresión). También admite `grammar_topic_id` para tarjetas de estructuras gramaticales. Incluye los campos FSRS (`due`, `stability`, `difficulty`, `elapsed_days`, `scheduled_days`, `reps`, `lapses`, `state`, `last_review`) y `suspended`.
- ✅ `review_logs`: `card_id`, `rating` (again|hard|good|easy), `response_text`, `was_correct`, `response_ms`, `reviewed_at` y un snapshot FSRS previo y posterior.

Los campos que pide el requisito 3.1 se cubren así: incorporación = `created_at`; última y próxima revisión = `last_review` y `due`; repeticiones = `reps`; errores = `lapses` + logs incorrectos; historial = `review_logs`; dificultad = `difficulty`; estado = `state` + `status` del ítem.

**Gramática**
- ✅ `grammar_topics`: `slug`, `category` (las 14 del requisito), `cefr`, `title`, `explanation_md`, `structure_md`, `contrasts_md`, `situations_md`, `order`. Origen: `content/grammar/*.md` con frontmatter.
- ✅ `grammar_examples` y `common_mistakes` (compartida).
- ✅ `comparisons`: `slug` (por ejemplo `would-vs-could`), `a`, `b`, `explanation_md`, pares de ejemplos contrastivos (JSON) y `topic_ids`.

**Ejercicios y errores**
- ✅ `exercises`: `type` (cloze|transform|reorder|choose_and_justify|translate|free_production|comprehension_q|open_q), `target_type`/`target_id` (item, topic, reading), `cefr`, `prompt` JSON, `answer` JSON (respuestas aceptadas y explicación), `origin` (seed|template|ai), `validated` (bool).
- ✅ `exercise_attempts`: `exercise_id`, `response`, `is_correct` (null = autoevaluado o pendiente de IA), `self_rating?`, `feedback`, `created_at`.
- ✅ `error_events`: `skill`, `error_tag` (taxonomía controlada, por ejemplo `grammar.present_perfect_vs_past`, `vocab.false_friend`, `preposition.collocation`), `target_type`/`target_id?`, `source_type`/`source_id`, `snippet`, `correction?`. La vista "errores recurrentes" agrega por `error_tag` en una ventana de 30 días.

**Lectura**
- ✅ `readings`: `title`, `body`, `cefr`, `topic` (las 8 categorías), `word_count`, `difficulty` (se calcula: % de palabras fuera de las 3k más frecuentes + longitud media de frase), `pedagogical_goal`, `source_kind` (authentic|ai_generated|user), `source_url`, `license`, `author`.
- ✅ `reading_progress`: `reading_id`, `status` (unread|reading|done), `position`, `finished_at`.

**Fases posteriores (⏳)**
- `ai_interactions`: `provider`, `model`, `purpose`, tokens de entrada y salida, `cost_estimate`, `status` y `latency_ms`. Se crea en F1 vacía.
- `conversations`, `conversation_messages`, `conversation_feedback`: F4.
- `audio_assets` (TTS en caché), `listening_items`, `dictation_attempts`: F3.
- `recordings`: clave del objeto en R2 (`recordings/`), `keep` (bool) y borrado automático si no se conserva. F3/F4.
- `writing_submissions`, `writing_corrections`: F2.

## 7. Lógica de dominio

### 7.1 SRS
- Se usa la librería `ts-fsrs` con parámetros por defecto y `request_retention` 0.9 (configurable).
- Cada ítem de vocabulario que entra al diccionario genera tarjetas `recognition` y `recall` de inmediato. Las tarjetas `cloze` y `production` se desbloquean cuando `recall` alcanza `stability ≥ 3 días`. Así se progresa de reconocer a recuperar y después a usar.
- Calificación: en las tarjetas con respuesta tecleada (recall, cloze, reconstruction) el sistema compara la respuesta de forma normalizada (minúsculas, sin puntuación, tolerancia de 1 carácter en palabras de más de 6 letras) y propone la calificación. El usuario puede corregirla. Si el sistema la marca como incorrecta, la nota es `again`. Las tarjetas `production` se autoevalúan con una rúbrica visible ("¿la usé con el sentido correcto?", "¿la estructura es correcta?") hasta que la F2 añada corrección con IA.
- Sesión de repaso: primero las tarjetas vencidas, intercalando tipos e ítems, y un límite diario de nuevas (por defecto 10, configurable).
- **Tarjetas de gramática** *(decisión del asistente)*: `srs_cards` tiene `item_id` y `grammar_topic_id`, ambos nulables, con un CHECK que exige que haya exactamente uno. Al añadir un tema al SRS se crea una única tarjeta de tipo `grammar_cloze`. En cada repaso se elige al azar uno de los ejercicios autocorregibles del tema (cloze, transform o reorder), sin repetir el último. La calificación es la misma que en las tarjetas tecleadas. Estas tarjetas cuentan en los repasos vencidos y en la estimación de 12 s por tarjeta del planner. No influyen en los estados de vocabulario de §7.2.

### 7.2 Estado de un ítem de vocabulario
Se deriva de todas sus tarjetas, nunca de un solo acierto:
- **new**: sin revisiones.
- **learning**: alguna tarjeta en estado learning/relearning de FSRS.
- **consolidating**: recognition y recall en review, pero recall con `stability < 21 días`.
- **learned**: recognition y recall con `stability ≥ 21 días`.
- **mastered**: además, cloze y production con `stability ≥ 21 días`, y al menos un uso correcto **verificado** en un contexto no-SRS. En F1 solo cuenta un acierto autocorregido (`is_correct = true`) en un ejercicio cloze de post-lectura o de gramática distinto de la tarjeta. Las respuestas autoevaluadas no cuentan. En F2 contará la escritura corregida por IA y en F4 la conversación. *(Decisión del asistente: en F1 "mastered" será raro a propósito.)*
- **forgotten**: el último repaso de recall fue `again` después de haber estado en learned o mastered.
- **pending**: subconjunto de los anteriores con tarjetas vencidas hoy. Es un filtro, no un estado excluyente.

### 7.3 Estimación por habilidad
- El valor inicial es el declarado: B1, `confidence: none`.
- La evaluación inicial fija la estimación de vocabulario, gramática y lectura con `confidence: medium`. Listening, speaking, writing y pronunciation quedan "B1 (declarado, sin evaluar)" hasta su fase.
- Las actividades ajustan el `score` de su habilidad de forma suave, con una media móvil exponencial de la precisión en ítems de un nivel MCER conocido. El cambio de banda solo se propone en una evaluación, nunca de forma automática y silenciosa.
- La UI siempre etiqueta las estimaciones como "estimación orientativa, no certificación".

### 7.4 Evaluación inicial (F1, sin IA ni audio)
Banco de ítems estático en `content/assessment/`:
- **Vocabulario:** test de tamaño tipo yes/no con palabras por banda de frecuencia y pseudo-palabras para corregir la sobreestimación. Le siguen 10 ítems de recall (definición→palabra) por banda.
- **Gramática:** unos 30 ítems etiquetados por nivel MCER y `error_tag`, de dificultad creciente con parada temprana tras varios fallos seguidos en una banda. Los fallos generan `error_events` con source `assessment`.
- **Lectura:** 3 textos cortos (B1, B2 y C1) con 4–5 preguntas de comprensión cada uno.

Duración objetivo: unos 20 minutos. Se puede repetir desde Progress.

**Puntuación** *(decisión del asistente; ajustable tras usarla)*:
- **Vocabulario:** se usan 5 bandas de frecuencia (1k, 2k, 3k, 5k y 8k), con 12 palabras reales y 4 pseudo-palabras por banda. Dentro de cada banda, el porcentaje conocido se corrige así: `max(0, (hits − falsas_alarmas_globales_rate × reales) / reales)`. El tamaño estimado de vocabulario se obtiene interpolando entre bandas. Se mapea a nivel así: <2k = A2, 2–3,5k = B1, 3,5–5,5k = B2, 5,5–8k = C1, >8k = C2. Los ítems de recall solo ajustan el `score` dentro de la banda.
- **Gramática:** se usan 6 ítems por nivel (A2, B1, B2, C1), presentados en orden ascendente. El nivel queda fijado por el más alto con ≥ 4/6 aciertos. La prueba se detiene en cuanto un nivel tiene ≤ 2/6. El `score` es el porcentaje de aciertos del nivel siguiente.
- **Lectura:** el nivel es el texto más alto con ≥ 70 % de aciertos. Si ninguno alcanza ese umbral, se asigna A2.
- Los umbrales se guardan como constantes en `domain/assessment` y tienen tests.

### 7.5 Plan diario (reglas, sin IA)
Entradas: minutos disponibles (15/25/40/60), tarjetas vencidas, habilidades débiles (la estimación más baja), errores recurrentes (los 3 `error_tag` principales de 30 días), dificultad percibida y precisión de las 2 últimas sesiones, y la fecha de la última actividad de cada módulo.

Algoritmo:
1. Repaso SRS: tiempo estimado = vencidas × 12 s, con un tope del 40 % del presupuesto. Las que no caben se priorizan por retrievability más baja.
2. Refuerzo de error recurrente: un tema de gramática o ejercicio enlazado al `error_tag` principal (unos 20 % del tiempo).
3. Input: una lectura en el nivel actual de lectura, o uno por encima si la última sesión fue fácil (unos 30 %).
4. El resto se dedica a palabras nuevas o a producción.
- **Fatiga:** si las 2 últimas sesiones tienen `perceived_difficulty ≥ 4` o precisión < 60 %, se reduce a la mitad el límite de nuevas y no se sube el nivel de input.
- Solo propone módulos que existen. No obliga a hacer todos los módulos cada día.

Salida: lista ordenada de bloques con duración estimada y motivo visible ("porque tienes 34 repasos vencidos", "porque fallas present perfect vs past simple").

### 7.6 Errores recurrentes
Cualquier módulo registra `error_events` con la taxonomía de `packages/shared/errorTags.ts`. Cada `error_tag` se mapea a un tema de gramática o a una comparación, de modo que el planner y Grammar pueden proponer refuerzo. En F2 el LLM clasificará errores con esa misma taxonomía.

## 8. Módulos en F1 (comportamiento)

**Navegación:** Dashboard · Learn (Grammar, temas) · Practice (Reviews, ejercicios) · Library (Reading y diccionario personal) · AI Tutor (desactivado con la explicación "Fase 2") · Progress · Settings.

**Dashboard:** estimación general y por habilidad (con su confianza), objetivo actual, tiempo de estudio de la semana, conteos de vocabulario por estado, repasos vencidos, los 3 errores recurrentes, progreso semanal (minutos y repasos por día) y plan diario con selector de 15/25/40/60 min. Nada más.

**Vocabulary**
- Ficha con todos los campos del requisito. Todos son editables a mano.
- Autocompletado opcional desde dictionaryapi.dev (gratuito, sin key; aporta IPA, audio, definiciones, sinónimos y antónimos) en el momento de crear la ficha, con `origin: dictionary`. La traducción al español y los contextos se rellenan a mano en F1 y con IA en F2.
- Pronunciación con el audio del diccionario si existe y, como fallback, `speechSynthesis` del navegador.
- Modalidades de práctica de F1: EN→ES, ES→EN, definición→palabra, construcción de oración, completar espacios y reconstrucción. "Audio→identificación" llega en F3.
- Estadísticas por estado (§7.2) y lista filtrable.

**Reading**
- Biblioteca filtrable por MCER, tema, extensión, dificultad y origen.
- Insignia visible de origen: Auténtico / Generado por IA / Propio.
- El usuario puede pegar textos propios (título, texto, URL y licencia opcionales).
- Lector: el texto se tokeniza. Tocar una palabra o seleccionar una expresión abre un panel con la ficha propia si existe, o con la consulta al diccionario, la pronunciación y el botón "Guardar". Al guardar se crea un `example` con la frase de contexto exacta y la referencia a la lectura. Resaltado de palabras: conocida (learned/mastered), en aprendizaje o desconocida, según el lema o la forma (lematización simple con una tabla de flexiones irregulares + reglas -s/-ed/-ing).
- Lectura en voz alta con `speechSynthesis`, frase a frase.
- Traducción contextual e identificación gramatical: botón desactivado con la nota "requiere IA (Fase 2)".
- Post-lectura: preguntas de comprensión e ideas principales (las que vienen en el contenido semilla, autocorregidas); ejercicios cloze generados por plantilla a partir de frases de la lectura que contienen palabras guardadas; pregunta abierta y resumen (se guardan y se autoevalúan con rúbrica; en F2 los corregirá la IA).

**Grammar**
- Biblioteca por categoría y nivel MCER.
- Cada tema incluye explicación, estructura, contraste, ejemplos, situaciones, errores frecuentes, ejercicios autocorregibles y una tarea de producción libre (autoevaluada).
- Los fallos generan `error_events`.
- Un tema puede añadirse al SRS como tarjetas de estructura.
- Compare Expressions: comparaciones semilla (las 6 del requisito y algunas más), con ejemplos contrastivos. En F2 la IA podrá generar comparaciones nuevas a demanda, que se guardan tras validarse.

**Progress:** estimaciones por habilidad con historial, retención (porcentaje de aciertos en repasos de tarjetas en review, por semana), errores recurrentes, tiempo de estudio, actividades completadas y repetición de la evaluación inicial.

**Settings:** perfil, retención objetivo de FSRS, límite de nuevas al día, tema claro u oscuro, exportación y backup, y cierre de sesión.

## 9. Contenido semilla

- **Gramática:** los 14 temas de categoría a nivel B1–B2 (cada uno con 8–12 ejercicios) y las 6+ comparaciones. Se redactan junto con el código, sin esperar a una revisión previa. El usuario los corrige mientras usa la app; todo el contenido es editable.
- **Lecturas:** unas 12 lecturas originales B1–C1 repartidas en las 8 categorías, con prioridad para Software Development y Technology. Se marcan como `ai_generated`, porque las redacta el asistente al construir la app. Las fuentes auténticas abiertas (por ejemplo textos con licencia CC) se añaden pegándolas con su URL y licencia. No hay scraping automático en F1.
- **Evaluación:** banco de ítems descrito en §7.4.
- **Frecuencia léxica:** lista de las palabras más frecuentes del inglés (fuente con licencia abierta) para la dificultad de las lecturas y el test de vocabulario.

## 10. Datos: exportación y backup

- `GET /api/export`: JSON completo versionado con todas las tablas de usuario.
- Copia completa de la BD: `wrangler d1 export` (se documenta un script `pnpm backup:pull` que la descarga en local).
- D1 Time Travel: restauración a cualquier punto de los últimos 7 días en el plan gratuito.
- Backup automático diario: un Cron Trigger escribe el JSON de exportación en R2 (`backups/app-YYYY-MM-DD.json`). Se conservan los últimos 14.
- Importación desde el JSON de exportación (restauración).

## 11. UX

- Estética minimalista estilo Linear/Notion: tipografía cuidada para lectura larga, un solo color de acento y modo claro/oscuro.
- Mobile-first: navegación inferior en móvil y lateral en escritorio.
- El momento de repaso puede tener la fluidez de Duolingo (feedback inmediato, teclado listo, atajos), sin puntos ni rachas.
- Idioma de la UI: inglés (inmersión). Las explicaciones de gramática y los errores van en español cuando aportan claridad. *(Decisión del asistente; corregible.)*

## 12. Calidad y pruebas

- Vitest para la lógica de dominio: SRS, cálculo de estado, planner, scoring de evaluación, normalización de respuestas, tokenización y lematización del lector.
- Tests de integración de la API con `@cloudflare/vitest-pool-workers` (D1 local en Miniflare).
- Validación con zod en todas las entradas de la API y en el contenido semilla al importarlo.
- Verificación manual en navegador de los flujos principales antes de dar la fase por cerrada.

## 13. Roadmap

| Fase | Contenido | Diseño propio |
|---|---|---|
| 1 | Este documento | ✅ |
| 2 | LLM provider (Claude/OpenAI intercambiables), AI Tutor con contexto del estudiante, generación y validación de ejercicios, fichas automáticas, corrector de textos, Writing básico, traducción contextual en el lector, control de consumo | pendiente |
| 3 | TTS de proveedor con caché, Listening lab, dictation, shadowing con grabación | pendiente |
| 4 | Conversaciones con IA (modos Natural/Learning/Strict), STT, Pronunciation Lab (requiere un proveedor con evaluación fonética, por ejemplo Azure Pronunciation Assessment; una transcripción correcta no prueba una buena pronunciación), Writing avanzado | pendiente |
| 5 | Analítica avanzada, aprendizaje adaptativo, evaluaciones periódicas, recomendaciones, PWA offline mejorada | pendiente |

## 14. Decisiones que quedan al constructor

- Estructura interna de componentes React, estilos concretos y librería de iconos.
- Nombres exactos de rutas de la API y de columnas, respetando las entidades de §6.
- Elección concreta de la lista de frecuencia y de la tabla de flexiones irregulares (con licencia compatible).
- Detalles de `wrangler.jsonc` y nombres de recursos de Cloudflare.

## 15. Pendiente del usuario (no bloquea el desarrollo)

- Crear una cuenta gratuita de Cloudflare y autenticar Wrangler (`wrangler login`) cuando toque desplegar. Para el backup automático en R2, registrar una tarjeta (el uso queda dentro de lo gratuito).

## Apéndice A. Requisitos de referencia (del documento del usuario)

**Perfil inicial:** nativo español · objetivo inglés · B1 estimado · meta B2 sólido y luego C1 · ámbito profesional: desarrollo de software, arquitectura y tecnología (reuniones, entrevistas técnicas, colaboración internacional). No se asume el mismo nivel en todas las habilidades.

**Habilidades (7):** reading, listening, speaking, writing, vocabulary, grammar, pronunciation.

**Ficha de vocabulario (campos):** palabra o expresión · IPA · audio · categoría gramatical · significados · contextos de uso · ejemplos reales · traducción de los ejemplos · sinónimos · antónimos · expresiones relacionadas · variaciones · errores frecuentes · nivel MCER.
Ejemplo de referencia: *would*, modal verb, /wʊd/. Usos: hipótesis, cortesía, hábitos pasados. "Would you help me?" = "¿Me ayudarías?" (petición cortés). Variaciones: wouldn't, would have, would like.

**Campos SRS (3.1):** fecha de incorporación · última revisión · próxima revisión · nº de repeticiones · nº de errores · historial de respuestas · dificultad estimada · estado de aprendizaje.

**Modalidades de vocabulario:** EN→ES · ES→EN · audio→identificación (F3) · definición→palabra · palabra→oración · completar espacios · reconstrucción de expresiones.

**Estados de vocabulario (estadísticas):** nuevas · aprendidas · en consolidación · pendientes · olvidadas · dominadas.

**Categorías de lectura (8):** Technology · Science · Psychology · Business · History · Culture · Everyday Life · Software Development. Filtros: MCER, temática, extensión, dificultad, vocabulario y objetivo pedagógico.

**Categorías de gramática (14):** Verb Tenses · Modal Verbs · Conditionals · Passive Voice · Reported Speech · Prepositions · Articles · Pronouns · Adjectives · Adverbs · Phrasal Verbs · Sentence Structure · Questions · Connectors.
Cada tema tiene: explicación · estructura · diferencias con estructuras relacionadas · ejemplos contextualizados · situaciones de uso · errores frecuentes · ejercicios · producción libre.

**Compare Expressions (semilla mínima):** Would vs Could · Since vs For · Do vs Make · There is vs It is · Must vs Have to · Present Perfect vs Past Simple.

**Dashboard:** nivel MCER general y por habilidad · objetivo actual · tiempo de estudio · vocabulario aprendido · pendientes de repaso · errores recurrentes · progreso semanal · actividades recomendadas · plan diario de 15/25/40/60 min.

**Navegación:** Dashboard · Learn · Practice · Library · AI Tutor · Progress · Settings.

**Criterios de calidad:**
1. Todos los módulos comparten el historial.
2. El vocabulario se guarda desde cualquier módulo.
3. Los repasos se programan solos.
4. Se detectan los errores recurrentes.
5. El tutor personaliza con los datos del estudiante.
6. La dificultad se adapta.
7. Las conversaciones son naturales.
8. Las correcciones explican.
9. El progreso se mide por habilidad.
10. Los datos son privados.
11. Funciona sin IA donde no hace falta.
12. Actividad completada ≠ conocimiento dominado.
