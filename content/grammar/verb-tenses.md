---
slug: verb-tenses
category: Verb Tenses
cefr: B1
title: "Verb tenses: present, past, present perfect and future"
order: 1
examples:
  - sentenceEn: "I've worked as a backend developer since 2021."
    translationEs: "Trabajo como desarrollador backend desde 2021."
    contextLabel: job interview
  - sentenceEn: "We deployed the hotfix yesterday at 6 pm."
    translationEs: "Desplegamos el hotfix ayer a las 6 de la tarde."
    contextLabel: incident report
  - sentenceEn: "Right now I'm reviewing Marta's pull request."
    translationEs: "Ahora mismo estoy revisando la pull request de Marta."
    contextLabel: stand-up
  - sentenceEn: "I was writing the migration when the server went down."
    translationEs: "Estaba escribiendo la migración cuando se cayó el servidor."
    contextLabel: incident report
  - sentenceEn: "The build is failing? Don't worry, I'll have a look."
    translationEs: "¿Está fallando la build? Tranquilo, le echo un vistazo."
    contextLabel: team chat
  - sentenceEn: "We're going to migrate to PostgreSQL next quarter."
    translationEs: "Vamos a migrar a PostgreSQL el próximo trimestre."
    contextLabel: planning meeting
  - sentenceEn: "At my first company we used to deploy manually every Friday."
    translationEs: "En mi primera empresa desplegábamos a mano todos los viernes."
    contextLabel: job interview
mistakes:
  - wrong: "I work here since 2021."
    right: "I've worked here since 2021."
    explanation: "En español usamos presente con 'desde' ('trabajo aquí desde'), pero en inglés una situación que empezó en el pasado y sigue ahora va en present perfect."
  - wrong: "I have finished the ticket yesterday."
    right: "I finished the ticket yesterday."
    explanation: "Con un momento pasado terminado (yesterday, last week, in 2020, ago) se usa past simple, aunque en español de España digamos 'lo he terminado'."
  - wrong: "She work on the payments team."
    right: "She works on the payments team."
    explanation: "En present simple, la tercera persona del singular (he, she, it) lleva -s."
  - wrong: "Now I write the documentation."
    right: "Now I'm writing the documentation."
    explanation: "Para algo que está pasando en este momento se usa present continuous; el present simple es para hábitos y hechos generales."
  - wrong: "When I will finish, I will tell you."
    right: "When I finish, I'll tell you."
    explanation: "Después de when, as soon as, before, after o until se usa presente aunque hablemos del futuro (en español usaríamos subjuntivo: 'cuando termine')."
  - wrong: "I'm agree with you."
    right: "I agree with you."
    explanation: "'Agree' es un verbo, no un adjetivo: no lleva 'be'."
exercises:
  - id: vt-1
    type: cloze
    prompt:
      text: "I _____ here since 2021."
      instruction: "Complete with the correct form of 'work'. The situation continues now."
    answer:
      accepted: ["have worked", "'ve worked", "have been working", "'ve been working"]
      explanation: "'since + punto de inicio' con una situación que sigue ahora: present perfect (simple o continuo), nunca presente simple."
    errorTag: grammar.verb_tenses.tense_choice
  - id: vt-2
    type: cloze
    prompt:
      text: "We _____ the new version yesterday at 6 pm."
      instruction: "Complete with the correct form of 'deploy'."
    answer:
      accepted: ["deployed"]
      explanation: "'yesterday at 6 pm' es un momento pasado terminado: past simple."
    errorTag: grammar.verb_tenses.present_perfect_vs_past
  - id: vt-3
    type: cloze
    prompt:
      text: "She joined the team two months _____."
      instruction: "One word: 'hace dos meses'."
    answer:
      accepted: ["ago"]
      explanation: "'hace + tiempo' se dice 'tiempo + ago' y va siempre con past simple."
    errorTag: grammar.verb_tenses.present_perfect_vs_past
  - id: vt-4
    type: cloze
    prompt:
      text: "Right now Ana _____ a bug in the payment service, so she can't join the call."
      instruction: "Complete with the correct form of 'fix'."
    answer:
      accepted: ["is fixing", "'s fixing"]
      explanation: "Acción en curso en este momento ('right now'): present continuous."
    errorTag: grammar.verb_tenses.tense_choice
  - id: vt-5
    type: cloze
    prompt:
      text: "The CI pipeline usually _____ about ten minutes."
      instruction: "Complete with the correct form of 'take'."
    answer:
      accepted: ["takes"]
      explanation: "Hábito o hecho general ('usually'): present simple, con -s en tercera persona."
    errorTag: grammar.verb_tenses.tense_choice
  - id: vt-6
    type: cloze
    prompt:
      text: "I _____ the migration script when the server crashed."
      instruction: "Complete with the correct form of 'write'. The action was in progress."
    answer:
      accepted: ["was writing"]
      explanation: "Acción en curso interrumpida por otra: past continuous (was writing) + past simple (crashed)."
    errorTag: grammar.verb_tenses.tense_choice
  - id: vt-7
    type: cloze
    prompt:
      text: "A: The build is failing again. B: Don't worry, I _____ a look at it."
      instruction: "Complete with the correct form of 'have'. B decides right now."
    answer:
      accepted: ["will have", "'ll have"]
      explanation: "Decisión tomada en el momento de hablar (ofrecimiento espontáneo): will."
    errorTag: grammar.verb_tenses.will_vs_going_to
  - id: vt-8
    type: cloze
    prompt:
      text: "We've already made the decision: I _____ this module next sprint."
      instruction: "Complete with the correct form of 'refactor'. It's a plan made before speaking."
    answer:
      accepted: ["am going to refactor", "'m going to refactor", "am refactoring", "'m refactoring"]
      explanation: "Plan decidido antes de hablar: going to (o present continuous si ya está organizado). 'Will' sería una decisión del momento."
    errorTag: grammar.verb_tenses.will_vs_going_to
  - id: vt-9
    type: transform
    prompt:
      text: "We deployed manually every Friday (but we don't anymore)."
      instruction: "Rewrite the sentence with 'used to'."
    answer:
      accepted: ["We used to deploy manually every Friday.", "We used to manually deploy every Friday.", "Every Friday we used to deploy manually.", "Every Friday we used to manually deploy."]
      explanation: "Hábito pasado que ya no ocurre: used to + infinitivo. En negativa y en pregunta pierde la -d: didn't use to, did you use to?"
    errorTag: grammar.verb_tenses.used_to_vs_would
  - id: vt-10
    type: transform
    prompt:
      text: "how long / you / work / for this company?"
      instruction: "Write the question in the present perfect (simple or continuous)."
    answer:
      accepted: ["How long have you worked for this company?", "How long have you been working for this company?"]
      explanation: "'¿Cuánto tiempo llevas...?' = How long have you (been) + participio/-ing. Nunca 'How long do you work...?'."
    errorTag: grammar.verb_tenses.present_perfect_vs_past
  - id: vt-11
    type: cloze
    prompt:
      text: "I'll send you the report as soon as I _____ the analysis."
      instruction: "Complete with the correct form of 'finish'."
    answer:
      accepted: ["finish", "have finished", "'ve finished"]
      explanation: "Tras as soon as / when / after se usa presente (o present perfect) con valor de futuro, nunca will."
    errorTag: grammar.verb_tenses.tense_choice
  - id: vt-12
    type: reorder
    prompt:
      text: "Reorder the words to make a sentence."
      words: ["reviewed", "we", "yet", "haven't", "the", "pull request"]
    answer:
      accepted: ["We haven't reviewed the pull request yet.", "We haven't yet reviewed the pull request."]
      explanation: "Present perfect negativo + 'yet' al final: algo que esperamos que ocurra pero todavía no ha pasado."
    errorTag: grammar.verb_tenses.present_perfect_vs_past
---
## Explanation
En inglés el tiempo verbal no depende solo de *cuándo* pasa algo, sino de **cómo lo ves**: si es un hábito o algo en curso, si está conectado con el presente o cerrado en el pasado, si es un plan o una decisión del momento. Estos son los contrastes que más fallan a un hispanohablante:

- **Present simple vs present continuous.** En español "trabajo en el backend" sirve para todo. En inglés, *I work on the backend* es un hecho estable o un hábito; *I'm working on the login bug* es algo que está pasando ahora o durante esta temporada.
- **Present perfect vs past simple.** El present perfect (*I've deployed*) conecta el pasado con el ahora: experiencia, resultado actual o periodo no terminado. El past simple (*I deployed it yesterday*) habla de un momento terminado. Si aparece un marcador de tiempo terminado (*yesterday, last week, in 2020, two days ago*), va en past simple, aunque en España digamos "lo he desplegado esta mañana".
- **"Llevo X tiempo" / "desde".** Donde el español usa presente (*trabajo aquí desde 2021*), el inglés usa present perfect: *I've worked here since 2021*, *I've been working here for three years*.
- **Past simple vs past continuous.** *I was writing the migration when the server crashed*: el continuous es el fondo (acción en curso) y el simple es el evento que la interrumpe.
- **Futuro.** *Will* para decisiones del momento, promesas y predicciones; *going to* para planes ya decididos y predicciones con evidencia; present continuous para citas y planes organizados (*We're meeting the client on Monday*). Tras *when, as soon as, until, before, after* no se usa *will*: *when I finish*.
- **Hábitos pasados.** *Used to* + infinitivo para hábitos y estados que ya no son verdad (*I used to work with PHP*). *Would* solo para acciones repetidas, no para estados.

## Structure
| Tiempo | Afirmativa | Negativa | Pregunta |
|---|---|---|---|
| Present simple | I work / she work**s** | I don't work / she doesn't work | Do you work...? / Does she work...? |
| Present continuous | I'm working | I'm not working | Are you working...? |
| Past simple | I worked / I wrote | I didn't work | Did you work...? |
| Past continuous | I was working | I wasn't working | Were you working...? |
| Present perfect | I've worked / she's written | I haven't worked | Have you worked...? |
| Present perfect continuous | I've been working | I haven't been working | Have you been working...? |
| Future (will) | I'll check | I won't check | Will you check...? |
| Future (going to) | I'm going to check | I'm not going to check | Are you going to check...? |
| Used to | I used to work | I didn't use to work | Did you use to work...? |

- *since* + punto de inicio (since Monday, since 2021); *for* + duración (for two weeks).
- *ago* va con past simple: *two days ago*.

## Contrasts
- *I've fixed the bug* (el bug ya no está; importa el resultado ahora) vs *I fixed the bug yesterday* (relato de un momento pasado).
- *Have you ever worked with Kafka?* (experiencia en tu vida, sin fecha) vs *Did you work with Kafka at your last job?* (periodo cerrado).
- *I work from home on Fridays* (hábito) vs *I'm working from home this week* (situación temporal).
- *I'll call the client* (decido ahora) vs *I'm going to call the client* (ya lo tenía pensado) vs *I'm calling the client at 3* (está agendado).
- *I used to work at Indra* (ya no) vs *I'm used to working under pressure* (estoy acostumbrado: be used to + -ing). No los confundas.
- Ver también las comparaciones *present-perfect-vs-past-simple*, *since-vs-for*, *will-vs-going-to* y *used-to-vs-would*.

## Situations
- **Entrevista técnica:** *I've been working with React for four years. Before that, I worked as a QA engineer.*
- **Daily stand-up:** *Yesterday I finished the API endpoint. Today I'm writing the tests. I haven't started the docs yet.*
- **Informe de incidente (postmortem):** *At 14:05 the database was running a backup when the traffic spike hit. We rolled back at 14:20.*
- **Planificación:** *We're going to split the monolith next quarter. I'll create the tickets after this meeting.*
- **Code review:** *Have you run the integration tests? I've left a few comments.*

## Free production
Escribe un mini update de stand-up (4–6 frases) en inglés: qué hiciste ayer (past simple), en qué estás ahora (present continuous), algo que ya has terminado o todavía no (present perfect con already/yet), y un plan para mañana (going to) más una decisión espontánea (will). Incluye al menos una frase con 'since' o 'for'.
