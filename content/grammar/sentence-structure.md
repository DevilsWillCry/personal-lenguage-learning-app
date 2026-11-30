---
slug: sentence-structure
category: Sentence Structure
cefr: B1
title: "Sentence structure: word order and verb patterns"
order: 12
examples:
  - sentenceEn: "I want you to review my code before Friday."
    translationEs: "Quiero que revises mi código antes del viernes."
    contextLabel: team chat
  - sentenceEn: "My manager made me rewrite the whole report."
    translationEs: "Mi manager me hizo reescribir todo el informe."
    contextLabel: conversation
  - sentenceEn: "Our company lets us work from home twice a week."
    translationEs: "Nuestra empresa nos deja trabajar desde casa dos días a la semana."
    contextLabel: job interview
  - sentenceEn: "We should avoid deploying on Fridays."
    translationEs: "Deberíamos evitar desplegar los viernes."
    contextLabel: retrospective
  - sentenceEn: "She suggested using a feature flag."
    translationEs: "Sugirió usar un feature flag."
    contextLabel: architecture discussion
  - sentenceEn: "We deployed the fix to production last night."
    translationEs: "Anoche desplegamos el arreglo en producción."
    contextLabel: stand-up
  - sentenceEn: "I think we made a mistake in the estimation."
    translationEs: "Creo que cometimos un error en la estimación."
    contextLabel: retrospective
mistakes:
  - wrong: "I want that you review my code."
    right: "I want you to review my code."
    explanation: "Want, need, expect, would like + persona + to + infinitivo. En español usamos 'que + subjuntivo'; en inglés eso no existe con estos verbos."
  - wrong: "My manager made me to rewrite it."
    right: "My manager made me rewrite it."
    explanation: "Make y let + persona + infinitivo sin 'to'."
  - wrong: "She suggested me to use a feature flag."
    right: "She suggested using a feature flag. / She suggested that I use a feature flag."
    explanation: "'Suggest' no admite persona + to + infinitivo: suggest + -ing o suggest that + frase."
  - wrong: "I sent yesterday the report to the client."
    right: "I sent the report to the client yesterday."
    explanation: "Verbo y objeto van juntos; las expresiones de tiempo van al final (o al principio), no entre el verbo y el objeto."
  - wrong: "We need to do a decision today."
    right: "We need to make a decision today."
    explanation: "Colocación fija: make a decision, make a mistake, make progress; do a task, do a favor, do research."
  - wrong: "I'm thinking in changing jobs."
    right: "I'm thinking about changing jobs. / I'm thinking of changing jobs."
    explanation: "Detrás de una preposición el verbo va en -ing; y 'pensar en' es 'think about/of', no 'think in'."
exercises:
  - id: ss-1
    type: transform
    prompt:
      text: "I want that you review my code."
      instruction: "Correct the sentence."
    answer:
      accepted: ["I want you to review my code."]
      explanation: "Want + persona + to + infinitivo."
    errorTag: grammar.sentence_structure.verb_pattern
  - id: ss-2
    type: cloze
    prompt:
      text: "My manager made me _____ the whole report."
      instruction: "Correct form of 'rewrite'."
    answer:
      accepted: ["rewrite"]
      explanation: "Make + persona + infinitivo sin 'to' (obligar a)."
    errorTag: grammar.sentence_structure.make_vs_let
  - id: ss-3
    type: cloze
    prompt:
      text: "Our company doesn't _____ developers push to main without a review; it's blocked in the repository settings."
      instruction: "'make' or 'let'? It isn't allowed."
    answer:
      accepted: ["let"]
      explanation: "Let = permitir, dejar. Let + persona + infinitivo sin 'to'."
    errorTag: grammar.sentence_structure.make_vs_let
  - id: ss-4
    type: cloze
    prompt:
      text: "We should avoid _____ on Fridays."
      instruction: "Correct form of 'deploy'."
    answer:
      accepted: ["deploying"]
      explanation: "Avoid + -ing (igual que enjoy, finish, mind, suggest, consider, keep)."
    errorTag: grammar.sentence_structure.verb_pattern
  - id: ss-5
    type: cloze
    prompt:
      text: "We decided _____ to a microservices architecture."
      instruction: "Correct form of 'migrate'."
    answer:
      accepted: ["to migrate"]
      explanation: "Decide + to + infinitivo (igual que plan, agree, refuse, need, want, hope, promise)."
    errorTag: grammar.sentence_structure.verb_pattern
  - id: ss-6
    type: cloze
    prompt:
      text: "She suggested _____ a feature flag."
      instruction: "Correct form of 'use'."
    answer:
      accepted: ["using"]
      explanation: "Suggest + -ing. Nunca 'suggested to use' ni 'suggested me to use'."
    errorTag: grammar.sentence_structure.verb_pattern
  - id: ss-7
    type: cloze
    prompt:
      text: "Can you _____ me a favor and review this PR?"
      instruction: "'do' or 'make'?"
    answer:
      accepted: ["do"]
      explanation: "Colocación fija: do someone a favor."
    errorTag: grammar.sentence_structure.do_vs_make
  - id: ss-8
    type: cloze
    prompt:
      text: "I think we _____ a mistake in the estimation."
      instruction: "'do' or 'make', past simple."
    answer:
      accepted: ["made"]
      explanation: "Colocación fija: make a mistake (no 'do a mistake')."
    errorTag: grammar.sentence_structure.do_vs_make
  - id: ss-9
    type: reorder
    prompt:
      text: "Reorder the words to make a sentence."
      words: ["sent", "yesterday", "I", "the report", "you"]
    answer:
      accepted: ["I sent you the report yesterday.", "Yesterday I sent you the report."]
      explanation: "Sujeto + verbo + objeto indirecto + objeto directo + tiempo. El tiempo no va entre el verbo y los objetos."
    errorTag: grammar.sentence_structure.word_order
  - id: ss-10
    type: reorder
    prompt:
      text: "Reorder the words to make a sentence."
      words: ["the fix", "last night", "deployed", "to production", "we"]
    answer:
      accepted: ["We deployed the fix to production last night.", "Last night we deployed the fix to production."]
      explanation: "Orden básico: sujeto + verbo + objeto + lugar + tiempo."
    errorTag: grammar.sentence_structure.word_order
  - id: ss-11
    type: cloze
    prompt:
      text: "I'm looking forward to _____ with your team."
      instruction: "Correct form of 'work'."
    answer:
      accepted: ["working"]
      explanation: "En 'look forward to', 'to' es preposición: va seguida de -ing."
    errorTag: grammar.sentence_structure.verb_pattern
---
## Explanation
El inglés tiene un orden de palabras **mucho más fijo** que el español, y cada verbo exige un **patrón** concreto para el verbo que le sigue. Dos fuentes de errores muy típicas de hispanohablantes.

**1. Orden básico: Sujeto + Verbo + Objeto + (Lugar) + (Tiempo).**
- El sujeto es obligatorio (ver el tema *pronouns*).
- El verbo y su objeto van juntos: nada entre ellos. *I sent the report yesterday*, no *I sent yesterday the report*.
- Con dos objetos: *send someone something* (*I sent you the link*) o *send something to someone* (*I sent the link to you*).
- Lugar antes que tiempo: *I'll be at the office tomorrow.*

**2. Patrones verbales.** Cuando un verbo va detrás de otro, el segundo puede ir en:
- **to + infinitivo**: *want, need, decide, plan, agree, refuse, hope, promise, expect, manage, try* → *We decided to migrate.*
- **-ing**: *avoid, enjoy, finish, mind, suggest, consider, keep, recommend*, y siempre detrás de una preposición → *Avoid deploying on Fridays. Thanks for helping.*
- **persona + to + infinitivo**: *want, need, ask, tell, expect, allow, help, would like* → *I want you to review it.* (Nunca *I want that you...*: es un calco del subjuntivo español "quiero que revises".)
- **persona + infinitivo sin to**: *make* (obligar) y *let* (dejar) → *They made us wait. They let us choose.* También *help* admite ambas formas (*help me (to) fix it*).

**3. Make vs do (colocaciones).** No es gramática pura, pero es estructura fija:
- **make** = crear, producir, decidir: *make a decision, make a mistake, make a change, make progress, make a plan, make sure, make money*.
- **do** = realizar una tarea o actividad: *do a task, do the work, do research, do a code review, do someone a favor, do your best, do business*.

## Structure
| Patrón | Verbos | Ejemplo |
|---|---|---|
| V + to-inf | want, need, decide, plan, agree, hope, manage | We managed to fix it. |
| V + -ing | avoid, enjoy, finish, suggest, consider, mind, keep | I finished writing the tests. |
| V + persona + to-inf | want, ask, tell, expect, allow, encourage | She asked me to join. |
| V + persona + inf | make, let (help) | Let me check. They made us redo it. |
| Preposición + -ing | interested in, good at, before, after, without, look forward to | Thanks for reviewing. |
| suggest / recommend | + -ing, o + that + sujeto + verbo | I suggest that we postpone it. |

## Contrasts
- *make someone do* (obligar) vs *let someone do* (permitir) vs *allow someone to do* (permitir, más formal, con 'to'). Ver comparación *make-vs-let*.
- *make* vs *do*: ver comparación *do-vs-make*.
- *stop to do* (parar para hacer otra cosa) vs *stop doing* (dejar de hacer): *We stopped to have lunch* ≠ *We stopped using Jenkins*.
- *remember to do* (acordarse de hacer algo pendiente) vs *remember doing* (recordar algo que pasó): *Remember to tag the release* / *I remember tagging it*.
- *try to do* (intentar) vs *try doing* (probar a hacer): *Try restarting the server.*

## Situations
- **Delegar en un chat:** *I need you to update the docs. Let me know if you have questions.*
- **Retrospectiva:** *We made a few mistakes in the planning. Let's avoid committing to so many tickets.*
- **Debate técnico:** *I suggest using a queue. It would let us retry failed jobs.*
- **Entrevista:** *My manager encouraged me to lead the migration, and I managed to finish it on time.*
- **Email:** *Thanks for helping us. I look forward to hearing from you.*

## Free production
Escribe 5 frases sobre las normas o la cultura de tu equipo usando patrones verbales distintos: algo que tu empresa te deja hacer (let), algo que te obligan a hacer (make), algo que alguien quiere que hagas (want someone to), algo que conviene evitar (avoid + -ing) y una decisión que tomasteis (decide to / make a decision).
