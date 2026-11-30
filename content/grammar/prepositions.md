---
slug: prepositions
category: Prepositions
cefr: B1
title: "Prepositions: time, place and dependent prepositions"
order: 6
examples:
  - sentenceEn: "The demo is on Monday at 10 am."
    translationEs: "La demo es el lunes a las 10 de la mañana."
    contextLabel: calendar invite
  - sentenceEn: "We launched the product in 2019."
    translationEs: "Lanzamos el producto en 2019."
    contextLabel: job interview
  - sentenceEn: "Please send me the report by Friday."
    translationEs: "Por favor, envíame el informe como muy tarde el viernes."
    contextLabel: email
  - sentenceEn: "The API will be in maintenance mode until 6 pm."
    translationEs: "La API estará en modo mantenimiento hasta las 6 de la tarde."
    contextLabel: status page
  - sentenceEn: "The release depends on the security audit."
    translationEs: "El release depende de la auditoría de seguridad."
    contextLabel: planning meeting
  - sentenceEn: "Who is responsible for the deployment pipeline?"
    translationEs: "¿Quién es responsable del pipeline de despliegue?"
    contextLabel: onboarding
  - sentenceEn: "I've been waiting for your answer since Monday."
    translationEs: "Llevo esperando tu respuesta desde el lunes."
    contextLabel: email
mistakes:
  - wrong: "It depends of the budget."
    right: "It depends on the budget."
    explanation: "'Depender de' es 'depend on'. Calco frecuente del español 'de'."
  - wrong: "We need to discuss about the architecture."
    right: "We need to discuss the architecture."
    explanation: "'Discuss' no lleva preposición. Sí la lleva 'talk about' o 'a discussion about'."
  - wrong: "I arrived to the office at nine."
    right: "I arrived at the office at nine."
    explanation: "'Arrive' va con 'at' (un lugar concreto) o 'in' (ciudad o país), nunca con 'to'."
  - wrong: "The meeting is in Monday."
    right: "The meeting is on Monday."
    explanation: "Días y fechas: on. Meses, años y partes del día: in. Horas: at."
  - wrong: "I'm waiting the client."
    right: "I'm waiting for the client."
    explanation: "'Esperar a alguien/algo' es 'wait for'."
  - wrong: "Send it until Friday."
    right: "Send it by Friday."
    explanation: "'By' es un plazo límite (como muy tarde); 'until' es la duración de una situación que continúa hasta ese momento."
exercises:
  - id: pr-1
    type: cloze
    prompt:
      text: "The demo is _____ Monday."
      instruction: "One preposition."
    answer:
      accepted: ["on"]
      explanation: "Días de la semana y fechas: on."
    errorTag: grammar.prepositions.wrong_preposition
  - id: pr-2
    type: cloze
    prompt:
      text: "The sprint review starts _____ 3 pm."
      instruction: "One preposition."
    answer:
      accepted: ["at"]
      explanation: "Horas exactas: at."
    errorTag: grammar.prepositions.wrong_preposition
  - id: pr-3
    type: cloze
    prompt:
      text: "We launched the first version _____ 2019."
      instruction: "One preposition."
    answer:
      accepted: ["in"]
      explanation: "Años, meses y estaciones: in."
    errorTag: grammar.prepositions.wrong_preposition
  - id: pr-4
    type: cloze
    prompt:
      text: "The release depends _____ the security audit."
      instruction: "One preposition."
    answer:
      accepted: ["on", "upon"]
      explanation: "Depend on (o upon, más formal). Nunca 'depend of'."
    errorTag: preposition.collocation
  - id: pr-5
    type: cloze
    prompt:
      text: "Who is responsible _____ the deployment pipeline?"
      instruction: "One preposition."
    answer:
      accepted: ["for"]
      explanation: "Responsible for. En español 'responsable de', en inglés 'for'."
    errorTag: preposition.collocation
  - id: pr-6
    type: cloze
    prompt:
      text: "I've been waiting _____ your answer since Monday."
      instruction: "One preposition."
    answer:
      accepted: ["for"]
      explanation: "Wait for something / someone."
    errorTag: preposition.collocation
  - id: pr-7
    type: cloze
    prompt:
      text: "Please send me the report _____ Friday at the latest."
      instruction: "One preposition: a deadline."
    answer:
      accepted: ["by"]
      explanation: "Plazo límite ('como muy tarde el viernes'): by."
    errorTag: grammar.prepositions.wrong_preposition
  - id: pr-8
    type: cloze
    prompt:
      text: "The API will be in maintenance mode _____ 6 pm; after that, it will work normally."
      instruction: "One preposition: the situation continues up to that moment."
    answer:
      accepted: ["until", "till"]
      explanation: "Situación que dura hasta un momento: until."
    errorTag: grammar.prepositions.wrong_preposition
  - id: pr-9
    type: cloze
    prompt:
      text: "She's very good _____ explaining complex topics."
      instruction: "One preposition."
    answer:
      accepted: ["at"]
      explanation: "Good at + sustantivo o -ing."
    errorTag: preposition.collocation
  - id: pr-10
    type: cloze
    prompt:
      text: "We arrived _____ the client's office twenty minutes late."
      instruction: "One preposition."
    answer:
      accepted: ["at"]
      explanation: "Arrive at + lugar concreto (arrive in + ciudad o país). Nunca 'arrive to'."
    errorTag: preposition.collocation
  - id: pr-11
    type: cloze
    prompt:
      text: "I'm really interested _____ the backend position."
      instruction: "One preposition."
    answer:
      accepted: ["in"]
      explanation: "Interested in. Ojo: 'interesado en' coincide, pero muchos dicen 'interested on' por error."
    errorTag: preposition.collocation
  - id: pr-12
    type: transform
    prompt:
      text: "We need to discuss about the new architecture."
      instruction: "Correct the sentence."
    answer:
      accepted: ["We need to discuss the new architecture."]
      explanation: "'Discuss' es transitivo: no lleva 'about'."
    errorTag: preposition.collocation
---
## Explanation
Las preposiciones son de lo más difícil para un hispanohablante porque **no se traducen una a una**: el español "en" puede ser *in*, *on* o *at*, y "de" puede ser *of*, *from*, *on* o *about* según el verbo. La estrategia es aprenderlas en bloques.

**Tiempo: at / on / in** (de lo más concreto a lo más amplio)
- **at** + hora o momento puntual: *at 3 pm, at noon, at the end of the sprint, at the weekend (BrE)*.
- **on** + día o fecha: *on Monday, on May 5th, on Friday morning, on the weekend (AmE)*.
- **in** + mes, año, estación, periodo: *in June, in 2019, in the morning, in Q3*. También *in two weeks* = dentro de dos semanas.

**Plazos y duración**
- **by** = como muy tarde (deadline): *by Friday*.
- **until** = hasta (la situación continúa hasta ese momento): *until Friday*.
- **for** + duración: *for three days*. **since** + punto de inicio: *since Monday*.
- **during** + sustantivo: *during the meeting* (no *during two hours* → *for two hours*).

**Lugar: at / on / in**
- **at** + punto o lugar como función: *at the office, at work, at home, at the desk*.
- **on** + superficie o línea: *on the screen, on the page, on the second floor, on Slack, on GitHub*.
- **in** + espacio cerrado o contenedor: *in the meeting room, in the repo, in the file, in Madrid*.

**Preposiciones dependientes** (van con un verbo, adjetivo o sustantivo concreto): *depend on, responsible for, interested in, good at, wait for, ask for, listen to, explain to, consist of, focus on, deal with, agree with (someone) / on (something), apply for (a job), different from, familiar with, experience in/with*. Y verbos que **no llevan preposición** aunque en español sí: *discuss, enter, call (someone), attend (a meeting), answer, approach*.

## Structure
- Preposición + sustantivo / pronombre: *for the team, with her*.
- Preposición + verbo en **-ing** (nunca infinitivo): *before deploying, interested in joining, good at debugging*.
- Verbo + preposición en preguntas: la preposición suele ir al final: *What are you working on? Who are you waiting for?*

## Contrasts
- *by Friday* (como tarde el viernes) vs *until Friday* (hasta el viernes, sin parar).
- *for two weeks* (duración) vs *since Monday* (punto de inicio). Ver comparación *since-vs-for*.
- *in time* (con margen, a tiempo para algo) vs *on time* (puntual, a la hora prevista).
- *at the end* (en el momento final: *at the end of the meeting*) vs *in the end* (al final, finalmente).
- *arrive at / in* vs *get to*: *We got to the office at nine* = *We arrived at the office at nine*.
- *on the phone*, *on a call*, *in a meeting*, *on Slack*, *by email*.

## Situations
- **Agendar:** *Can we move the call to Thursday at 4? I'm in a meeting until 3:30.*
- **Plazos:** *We need the designs by Wednesday so we can finish the sprint on time.*
- **Responsabilidades:** *Who's responsible for the on-call rotation? It depends on the team.*
- **Entrevista:** *I have experience in backend development and I'm familiar with AWS.*
- **Chat:** *I'm waiting for the build to finish. I'll ping you on Slack.*

## Free production
Escribe un mensaje de 4–5 frases para organizar una reunión y repartir tareas: indica día y hora (on/at), un plazo (by), cuánto durará algo (for/until) y quién es responsable de qué (responsible for, depend on, work on).
