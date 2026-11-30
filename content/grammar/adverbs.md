---
slug: adverbs
category: Adverbs
cefr: B1
title: "Adverbs: form, position, already / yet / still / just"
order: 10
examples:
  - sentenceEn: "She explained the problem very clearly."
    translationEs: "Explicó el problema con mucha claridad."
    contextLabel: meeting
  - sentenceEn: "The team worked really well this sprint."
    translationEs: "El equipo trabajó muy bien este sprint."
    contextLabel: retrospective
  - sentenceEn: "I always check the logs before deploying."
    translationEs: "Siempre reviso los logs antes de desplegar."
    contextLabel: stand-up
  - sentenceEn: "She speaks English very well."
    translationEs: "Habla inglés muy bien."
    contextLabel: conversation
  - sentenceEn: "We haven't deployed the hotfix yet, but it's already approved."
    translationEs: "Todavía no hemos desplegado el hotfix, pero ya está aprobado."
    contextLabel: team chat
  - sentenceEn: "We are currently migrating our backend to Kotlin."
    translationEs: "Actualmente estamos migrando nuestro backend a Kotlin."
    contextLabel: job interview
mistakes:
  - wrong: "I speak very well English."
    right: "I speak English very well."
    explanation: "El adverbio de modo no se pone entre el verbo y su objeto: verbo + objeto + adverbio."
  - wrong: "I go always to the stand-up."
    right: "I always go to the stand-up."
    explanation: "Los adverbios de frecuencia (always, usually, often, never) van delante del verbo principal..."
  - wrong: "I always am on time."
    right: "I am always on time."
    explanation: "...pero detrás del verbo 'be' y detrás del primer auxiliar (I have never seen, she can always ask)."
  - wrong: "You did it very good."
    right: "You did it very well."
    explanation: "'Good' es adjetivo; el adverbio es 'well'."
  - wrong: "Actually we use React. (= actualmente)"
    right: "Currently we use React. / At the moment we use React."
    explanation: "Falso amigo: 'actually' = en realidad. 'Actualmente' = currently / at the moment / nowadays."
  - wrong: "I worked hardly on this feature."
    right: "I worked hard on this feature."
    explanation: "'Hard' es a la vez adjetivo y adverbio. 'Hardly' significa 'apenas' (I hardly slept = apenas dormí)."
exercises:
  - id: av-1
    type: cloze
    prompt:
      text: "She explained the problem very _____."
      instruction: "Adverb from 'clear'."
    answer:
      accepted: ["clearly"]
      explanation: "Adjetivo + -ly = adverbio de modo: clear → clearly."
    errorTag: grammar.adverbs.adverb_form
  - id: av-2
    type: cloze
    prompt:
      text: "The team worked really _____ this sprint."
      instruction: "Adverb from 'good'."
    answer:
      accepted: ["well"]
      explanation: "El adverbio de 'good' es 'well' (irregular)."
    errorTag: grammar.adverbs.adverb_form
  - id: av-3
    type: cloze
    prompt:
      text: "We worked very _____ to meet the deadline."
      instruction: "Adverb meaning 'mucho, con esfuerzo'."
    answer:
      accepted: ["hard"]
      explanation: "'Hard' es también adverbio. 'Hardly' significa 'apenas', no 'duramente'."
    errorTag: grammar.adverbs.adverb_form
  - id: av-4
    type: cloze
    prompt:
      text: "We are _____ migrating our backend to Kotlin."
      instruction: "One adverb meaning 'actualmente'."
    answer:
      accepted: ["currently"]
      explanation: "'Actualmente' = currently. 'Actually' es un falso amigo: significa 'en realidad'."
    errorTag: vocab.false_friend
  - id: av-5
    type: cloze
    prompt:
      text: "We haven't deployed the hotfix _____."
      instruction: "'yet', 'already' or 'still'?"
    answer:
      accepted: ["yet"]
      explanation: "'Yet' en negativas y preguntas, al final: todavía no."
    errorTag: grammar.adverbs.adverb_form
  - id: av-6
    type: cloze
    prompt:
      text: "I _____ can't reproduce the bug, and I've been trying all morning."
      instruction: "'yet', 'already' or 'still'?"
    answer:
      accepted: ["still"]
      explanation: "'Still' = todavía (la situación continúa). Va delante del verbo o del auxiliar negativo."
    errorTag: grammar.adverbs.adverb_form
  - id: av-7
    type: cloze
    prompt:
      text: "The service has _____ crashed. We're looking into it right now."
      instruction: "Adverb meaning 'acaba de'."
    answer:
      accepted: ["just"]
      explanation: "'Acabar de + infinitivo' = have just + participio."
    errorTag: grammar.adverbs.adverb_form
  - id: av-8
    type: cloze
    prompt:
      text: "I've been very busy _____."
      instruction: "One adverb meaning 'últimamente'."
    answer:
      accepted: ["lately", "recently"]
      explanation: "'Últimamente' = lately / recently (con present perfect). No confundir con 'late' (tarde)."
    errorTag: grammar.adverbs.adverb_form
  - id: av-9
    type: reorder
    prompt:
      text: "Reorder the words to make a sentence."
      words: ["English", "well", "she", "very", "speaks"]
    answer:
      accepted: ["She speaks English very well."]
      explanation: "Verbo + objeto + adverbio de modo. Nunca entre el verbo y el objeto."
    errorTag: grammar.adverbs.adverb_form
  - id: av-10
    type: reorder
    prompt:
      text: "Reorder the words to make a sentence."
      words: ["check", "deploying", "always", "the logs", "I", "before"]
    answer:
      accepted: ["I always check the logs before deploying.", "Before deploying, I always check the logs."]
      explanation: "Adverbio de frecuencia delante del verbo principal: I always check."
    errorTag: grammar.adverbs.adverb_form
  - id: av-11
    type: reorder
    prompt:
      text: "Reorder the words to make a sentence."
      words: ["is", "down", "the staging server", "usually", "on Mondays"]
    answer:
      accepted: ["The staging server is usually down on Mondays.", "On Mondays, the staging server is usually down."]
      explanation: "Con el verbo 'be', el adverbio de frecuencia va detrás: is usually."
    errorTag: grammar.adverbs.adverb_form
---
## Explanation
Los adverbios dicen **cómo, cuándo, con qué frecuencia o en qué grado** pasa algo. Los problemas para un hispanohablante son la forma y, sobre todo, la **posición**, que en inglés es mucho más rígida que en español.

**Forma.** La mayoría se forman con adjetivo + *-ly*: *clear → clearly, quick → quickly, careful → carefully, easy → easily*. Irregulares: *good → well*; *fast, hard, late, early* no cambian (*She works hard. The train arrived late.*). Ojo: *hardly* = apenas, *lately* = últimamente.

**Posición (lo más importante):**
- **Modo** (*well, carefully, quickly*): detrás del verbo y de su objeto. *She speaks English very well* (no *speaks very well English*).
- **Frecuencia** (*always, usually, often, sometimes, rarely, never*): delante del verbo principal, pero detrás de *be* y del primer auxiliar. *I always test it. I'm always late. I have never used Rust.*
- **Tiempo y lugar** (*yesterday, today, at the office*): normalmente al final, o al principio para dar énfasis. Orden habitual: modo + lugar + tiempo (*She worked hard at the office yesterday*).

**Already / yet / still / just** (muy usados con el present perfect):
- *already* = ya (antes de lo esperado): *I've already merged it.*
- *yet* = ya (en preguntas) / todavía no (en negativas), al final: *Have you finished yet? I haven't finished yet.*
- *still* = todavía (algo continúa): *It's still failing. I still can't log in.*
- *just* = acabar de: *I've just pushed the fix.*

**Falsos amigos:** *actually* = en realidad (no "actualmente" → *currently*); *eventually* = finalmente, al final (no "eventualmente" → *possibly, occasionally*).

## Structure
- Sujeto + adverbio de frecuencia + verbo principal → *We usually deploy on Tuesdays.*
- Sujeto + be / auxiliar + adverbio de frecuencia → *It's often slow. We've never had this problem.*
- Verbo + objeto + adverbio de modo → *She reviewed the code carefully.*
- Grado delante del adjetivo/adverbio → *really fast, quite good, extremely slowly.*
- *yet* al final; *already, still, just* entre el auxiliar y el participio (*I've already done it*), o delante del verbo.

## Contrasts
- Adjetivo vs adverbio: *She's a quick learner* / *She learns quickly*; *The code looks good* (look = parecer, va con adjetivo) / *The code works well*.
- *hard* (duro, mucho) vs *hardly* (apenas): *I worked hard* ≠ *I hardly worked*.
- *late* (tarde) vs *lately* (últimamente).
- *still* (todavía, continúa) vs *yet* (todavía no, aún no ha empezado/terminado) vs *already* (ya).
- *actually* (en realidad) vs *currently* (actualmente).

## Situations
- **Stand-up:** *I've already finished the endpoint, but I haven't written the tests yet. The build is still failing.*
- **Feedback:** *You handled the incident really well. You explained it very clearly.*
- **Procesos:** *We usually deploy on Tuesdays, and we never deploy on Fridays.*
- **Entrevista:** *I'm currently working as a backend developer. Actually, I also do some frontend.*
- **Debugging:** *The service has just restarted. It's working fine now, but it often fails at night.*

## Free production
Describe en 5 frases tu rutina de trabajo y el estado de tus tareas: usa al menos dos adverbios de frecuencia bien colocados, un adverbio de modo (well, carefully...), y already, yet, still y just con el present perfect.
