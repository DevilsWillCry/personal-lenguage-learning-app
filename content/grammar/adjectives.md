---
slug: adjectives
category: Adjectives
cefr: B1
title: "Adjectives: position, comparatives, -ed vs -ing"
order: 9
examples:
  - sentenceEn: "We tested it on different browsers."
    translationEs: "Lo probamos en distintos navegadores."
    contextLabel: QA
  - sentenceEn: "The new framework is more flexible than the old one."
    translationEs: "El framework nuevo es más flexible que el antiguo."
    contextLabel: architecture discussion
  - sentenceEn: "This is the worst outage we've had this year."
    translationEs: "Esta es la peor caída que hemos tenido este año."
    contextLabel: postmortem
  - sentenceEn: "I was bored in the meeting because it was really boring."
    translationEs: "Me aburrí en la reunión porque era muy aburrida."
    contextLabel: conversation
  - sentenceEn: "We had a two-hour meeting about the roadmap."
    translationEs: "Tuvimos una reunión de dos horas sobre el roadmap."
    contextLabel: meeting
  - sentenceEn: "Our app is not as fast as theirs, but it's more reliable."
    translationEs: "Nuestra app no es tan rápida como la suya, pero es más fiable."
    contextLabel: product meeting
mistakes:
  - wrong: "We need a server more powerful."
    right: "We need a more powerful server."
    explanation: "El adjetivo va delante del sustantivo, no detrás como en español."
  - wrong: "We tested it on differents browsers."
    right: "We tested it on different browsers."
    explanation: "Los adjetivos no tienen plural ni género."
  - wrong: "This solution is more easy."
    right: "This solution is easier."
    explanation: "Adjetivos de una sílaba y de dos acabados en -y forman el comparativo con -er (easier, faster, cheaper); los largos con more (more flexible)."
  - wrong: "The new version is more better."
    right: "The new version is better. / The new version is much better."
    explanation: "'Better' ya es comparativo; no se añade 'more'. Para intensificar: much better."
  - wrong: "I'm very boring in this meeting."
    right: "I'm very bored in this meeting."
    explanation: "-ed = cómo te sientes (bored, interested, tired); -ing = cómo es algo (boring, interesting, tiring). 'I'm boring' significa 'soy aburrido'."
  - wrong: "It's faster that the old one."
    right: "It's faster than the old one."
    explanation: "El comparativo se forma con 'than', no con 'that'."
exercises:
  - id: aj-1
    type: cloze
    prompt:
      text: "This solution is _____ than the previous one."
      instruction: "Comparative of 'easy'."
    answer:
      accepted: ["easier"]
      explanation: "Adjetivo de dos sílabas acabado en -y: -y pasa a -ier (easier, happier, busier)."
    errorTag: grammar.adjectives.adjective_form
  - id: aj-2
    type: cloze
    prompt:
      text: "This is the _____ outage we've had this year."
      instruction: "Superlative of 'bad'."
    answer:
      accepted: ["worst"]
      explanation: "Irregular: bad, worse, the worst (good, better, the best)."
    errorTag: grammar.adjectives.adjective_form
  - id: aj-3
    type: cloze
    prompt:
      text: "The new framework is _____ than the old one."
      instruction: "Comparative of 'flexible'."
    answer:
      accepted: ["more flexible"]
      explanation: "Adjetivo largo (tres sílabas o más): more + adjetivo."
    errorTag: grammar.adjectives.adjective_form
  - id: aj-4
    type: cloze
    prompt:
      text: "Your code is _____ than mine; the functions are short and well named."
      instruction: "Comparative of 'clean'."
    answer:
      accepted: ["cleaner"]
      explanation: "Adjetivo de una sílaba: -er."
    errorTag: grammar.adjectives.adjective_form
  - id: aj-5
    type: cloze
    prompt:
      text: "Our app is not as fast _____ theirs."
      instruction: "One word."
    answer:
      accepted: ["as"]
      explanation: "Comparación de igualdad: as + adjetivo + as (tan... como)."
    errorTag: grammar.adjectives.adjective_form
  - id: aj-6
    type: cloze
    prompt:
      text: "The meeting was so _____ that I almost fell asleep."
      instruction: "Adjective from the verb 'bore'."
    answer:
      accepted: ["boring"]
      explanation: "La reunión causa aburrimiento: boring (-ing describe lo que produce el sentimiento)."
    errorTag: grammar.adjectives.adjective_form
  - id: aj-7
    type: cloze
    prompt:
      text: "I'm really _____ in machine learning."
      instruction: "Adjective from the verb 'interest'."
    answer:
      accepted: ["interested"]
      explanation: "La persona siente el interés: interested (-ed describe cómo te sientes)."
    errorTag: grammar.adjectives.adjective_form
  - id: aj-8
    type: cloze
    prompt:
      text: "This task is _____ difficult for a junior; let's pair on it."
      instruction: "'very' or 'too'? The difficulty is excessive."
    answer:
      accepted: ["too"]
      explanation: "'Too' = demasiado (con consecuencia negativa); 'very' = muy."
    errorTag: grammar.adjectives.adjective_form
  - id: aj-9
    type: transform
    prompt:
      text: "We tested it on differents browsers."
      instruction: "Correct the sentence."
    answer:
      accepted: ["We tested it on different browsers."]
      explanation: "Los adjetivos son invariables: no llevan -s."
    errorTag: grammar.adjectives.adjective_form
  - id: aj-10
    type: transform
    prompt:
      text: "We had a meeting of two hours."
      instruction: "Rewrite using a compound adjective before 'meeting'."
    answer:
      accepted: ["We had a two-hour meeting."]
      explanation: "Adjetivo compuesto con número: two-hour (con guion y sin -s), delante del sustantivo."
    errorTag: grammar.adjectives.adjective_form
  - id: aj-11
    type: reorder
    prompt:
      text: "Reorder the words to make a sentence."
      words: ["reliable", "a", "need", "database", "we", "more"]
    answer:
      accepted: ["We need a more reliable database."]
      explanation: "Artículo + more + adjetivo + sustantivo. El adjetivo va delante del sustantivo."
    errorTag: grammar.adjectives.adjective_form
---
## Explanation
Los adjetivos en inglés son más sencillos que en español (no tienen género ni número), pero hay cuatro diferencias que provocan errores constantes:

**1. Posición: delante del sustantivo.** *a reliable service, a long meeting, clean code.* Nunca *a service reliable*. Si hay varios, suelen ir de opinión a hecho: *a nice new laptop, a small open-source library*. Detrás de verbos como *be, seem, look, get, become* también pueden ir solos: *The API seems slow.*

**2. Invariables.** *different browsers*, *other teams*, *new features*: sin -s, nunca *differents* ni *others teams*.

**3. Comparativos y superlativos.**
- Una sílaba: *fast → faster → the fastest*; *big → bigger → the biggest*.
- Dos sílabas acabadas en -y: *easy → easier → the easiest*; *busy → busier*.
- Dos sílabas o más (resto): *flexible → more flexible → the most flexible*; *reliable → more reliable*.
- Irregulares: *good → better → the best*; *bad → worse → the worst*; *far → further → the furthest*.
- Comparativo + **than** (no *that*). Igualdad: **as ... as**. *Not as fast as*.
- Intensificar: *much / a lot / far + comparativo* (*much faster*), nunca *more better*.

**4. -ed vs -ing.** *-ed* describe cómo se siente alguien; *-ing* describe la cosa que provoca el sentimiento. *I'm bored* (estoy aburrido) vs *The meeting is boring* (es aburrida). Igual con *interested/interesting, confused/confusing, tired/tiring, frustrated/frustrating, surprised/surprising*.

## Structure
- Atributivo: artículo + (adverbio) + adjetivo + sustantivo → *a really useful tool*.
- Predicativo: sujeto + be/seem/look + adjetivo → *The new UI looks great.*
- Comparativo: adj-er / more adj + than → *cheaper than, more expensive than*.
- Superlativo: the + adj-est / the most adj → *the cheapest, the most expensive*.
- Igualdad: (not) as + adj + as.
- Adjetivo compuesto: número + sustantivo singular con guion → *a five-minute call, a three-day workshop, a 10-person team*.
- Adjetivo + enough (*fast enough*), too + adjetivo (*too slow*).

## Contrasts
- *bored* (persona) vs *boring* (cosa o persona que aburre).
- *very* (muy) vs *too* (demasiado, con problema): *It's very fast* (bien) / *It's too slow* (problema).
- *the same as* (igual que) vs *similar to* (parecido a) vs *different from* (distinto de).
- Adjetivo vs adverbio: *She's a careful developer* (adjetivo, describe a la persona) vs *She codes carefully* (adverbio, describe la acción). Ver el tema *adverbs*.
- *Actual* es un falso amigo: significa "real", no "actual" (= *current*). *The actual problem is the network* = el problema real es la red.

## Situations
- **Comparar opciones técnicas:** *Postgres is more flexible than MySQL for this use case, but DynamoDB is the cheapest option.*
- **Code review:** *This approach is simpler and easier to test.*
- **Feedback de un proceso:** *The onboarding was a bit confusing, but the documentation is really useful.*
- **Entrevista:** *I'm interested in distributed systems. My last project was challenging.*
- **Estimaciones:** *It's a two-day task, not a two-week one.*

## Free production
Compara dos tecnologías, herramientas o enfoques que conozcas (por ejemplo dos frameworks o dos bases de datos) en 4–5 frases. Usa al menos un comparativo con -er, uno con more, un superlativo, una frase con (not) as ... as y un adjetivo en -ed o -ing.
