---
slug: conditionals
category: Conditionals
cefr: B1
title: "Conditionals: zero, first, second and third"
order: 3
examples:
  - sentenceEn: "If the health check fails, the load balancer removes the instance."
    translationEs: "Si el health check falla, el balanceador quita la instancia."
    contextLabel: documentation
  - sentenceEn: "If the tests pass, we'll merge the PR this afternoon."
    translationEs: "Si los tests pasan, haremos merge de la PR esta tarde."
    contextLabel: stand-up
  - sentenceEn: "If I had more time, I would rewrite this module from scratch."
    translationEs: "Si tuviera más tiempo, reescribiría este módulo desde cero."
    contextLabel: code review
  - sentenceEn: "If we had monitored the queue, we would have detected the problem earlier."
    translationEs: "Si hubiéramos monitorizado la cola, habríamos detectado el problema antes."
    contextLabel: postmortem
  - sentenceEn: "We won't release on Friday unless QA approves it."
    translationEs: "No sacaremos la versión el viernes a menos que QA la apruebe."
    contextLabel: planning meeting
  - sentenceEn: "If you have any questions, let me know."
    translationEs: "Si tienes alguna pregunta, dímelo."
    contextLabel: email
mistakes:
  - wrong: "If it will fail, we will roll back."
    right: "If it fails, we'll roll back."
    explanation: "En la parte del 'if' no se usa will para hablar del futuro: if + presente, will en la otra parte."
  - wrong: "If I would have more time, I would do it."
    right: "If I had more time, I would do it."
    explanation: "En el segundo condicional la parte del 'if' va en past simple (equivale al subjuntivo español 'si tuviera'), nunca con would."
  - wrong: "If we would have tested it, we would have found the bug."
    right: "If we had tested it, we would have found the bug."
    explanation: "Tercer condicional: if + past perfect (had + participio), y would have + participio en la otra parte."
  - wrong: "When I will finish, I'll call you."
    right: "When I finish, I'll call you."
    explanation: "Igual que con 'if': tras when, as soon as, until, before y after se usa presente para el futuro (en español usamos subjuntivo: 'cuando termine')."
  - wrong: "Unless you don't have questions, we can finish."
    right: "Unless you have questions, we can finish."
    explanation: "'Unless' ya significa 'if... not' (a menos que); no se añade otra negación."
exercises:
  - id: cd-1
    type: cloze
    prompt:
      text: "If the tests _____, we'll merge the PR."
      instruction: "Complete with the correct form of 'pass'."
    answer:
      accepted: ["pass"]
      explanation: "Primer condicional: if + present simple, will + infinitivo. Nunca 'if the tests will pass'."
    errorTag: grammar.conditionals.conditional_form
  - id: cd-2
    type: cloze
    prompt:
      text: "If the server _____ out of memory, it restarts automatically."
      instruction: "General fact (zero conditional). Use 'run'."
    answer:
      accepted: ["runs"]
      explanation: "Condicional cero (hecho general, comportamiento del sistema): if + presente, presente."
    errorTag: grammar.conditionals.conditional_form
  - id: cd-3
    type: cloze
    prompt:
      text: "If I _____ more time, I would rewrite this module from scratch."
      instruction: "Complete with the correct form of 'have'."
    answer:
      accepted: ["had"]
      explanation: "Segundo condicional (hipótesis presente): if + past simple ('si tuviera'), would + infinitivo."
    errorTag: grammar.conditionals.conditional_form
  - id: cd-4
    type: cloze
    prompt:
      text: "If we _____ the migration in staging, we wouldn't have lost data."
      instruction: "Complete with the correct form of 'test'. The situation is in the past."
    answer:
      accepted: ["had tested", "'d tested"]
      explanation: "Tercer condicional (pasado irreal): if + had + participio ('si hubiéramos probado')."
    errorTag: grammar.conditionals.conditional_form
  - id: cd-5
    type: cloze
    prompt:
      text: "What would you do if the database _____ down during the demo?"
      instruction: "Complete with the correct form of 'go'. It's an imaginary situation."
    answer:
      accepted: ["went"]
      explanation: "Situación imaginaria: if + past simple. 'Went' es el pasado irregular de 'go'."
    errorTag: grammar.conditionals.conditional_form
  - id: cd-6
    type: cloze
    prompt:
      text: "If I _____ you, I'd ask for a code review before deploying."
      instruction: "Complete with the correct form of 'be'."
    answer:
      accepted: ["were", "was"]
      explanation: "'If I were you' es la forma estándar para aconsejar; 'if I was you' también se oye en conversación informal."
    errorTag: grammar.conditionals.conditional_form
  - id: cd-7
    type: cloze
    prompt:
      text: "I'll send you the report when I _____ the analysis."
      instruction: "Complete with the correct form of 'finish'."
    answer:
      accepted: ["finish", "have finished", "'ve finished"]
      explanation: "Tras 'when' con valor de futuro: presente (o present perfect), nunca will."
    errorTag: grammar.conditionals.conditional_form
  - id: cd-8
    type: cloze
    prompt:
      text: "We won't release on Friday _____ the QA team approves it."
      instruction: "One word meaning 'if... not' / 'a menos que'."
    answer:
      accepted: ["unless"]
      explanation: "'Unless' = if... not. El verbo que sigue va en afirmativa."
    errorTag: grammar.conditionals.conditional_form
  - id: cd-9
    type: transform
    prompt:
      text: "We didn't monitor the queue, so we didn't detect the problem."
      instruction: "Rewrite as a third conditional starting with 'If'. Use 'would'."
    answer:
      accepted:
        - "If we had monitored the queue, we would have detected the problem."
        - "If we'd monitored the queue, we would have detected the problem."
        - "If we had monitored the queue, we'd have detected the problem."
        - "If we'd monitored the queue, we'd have detected the problem."
      explanation: "Hechos pasados que no ocurrieron: if + past perfect, would have + participio. Las frases originales son negativas, así que el condicional es afirmativo."
    errorTag: grammar.conditionals.conditional_form
  - id: cd-10
    type: transform
    prompt:
      text: "I don't know the answer, so I can't help you."
      instruction: "Rewrite as a second conditional starting with 'If I knew'. Use 'could'."
    answer:
      accepted: ["If I knew the answer, I could help you."]
      explanation: "Hipótesis sobre el presente: if + past simple, could/would + infinitivo. La realidad es negativa, la hipótesis afirmativa."
    errorTag: grammar.conditionals.conditional_form
  - id: cd-11
    type: reorder
    prompt:
      text: "Reorder the words to make a sentence."
      words: ["know", "if", "have", "me", "any questions", "let", "you"]
    answer:
      accepted: ["If you have any questions, let me know.", "Let me know if you have any questions."]
      explanation: "Condicional con imperativo: if + presente, imperativo. La parte del 'if' puede ir al principio (con coma) o al final."
    errorTag: grammar.conditionals.conditional_form
---
## Explanation
Los condicionales en inglés se parecen mucho a los españoles, pero con una diferencia clave: **en la parte del "if" nunca va "will" ni "would"**. Donde el español usa subjuntivo (*si tuviera*, *si hubiera*), el inglés usa un tiempo pasado.

- **Condicional cero (hechos generales, comportamiento del sistema):** *If the token expires, the API returns 401.* Si siempre ocurre, presente + presente.
- **Primer condicional (posibilidad real en el futuro):** *If the tests pass, we'll merge.* If + presente, will + infinitivo. En español: "si pasan, haremos merge".
- **Segundo condicional (hipótesis sobre el presente o futuro poco probable):** *If I had more time, I would refactor it.* If + past simple, would/could + infinitivo. En español: "si tuviera..., lo refactorizaría".
- **Tercer condicional (pasado imaginario, lo que no pasó):** *If we had tested it, we would have found the bug.* If + past perfect, would have + participio. En español: "si lo hubiéramos probado, habríamos encontrado el bug". Muy útil en postmortems.

La misma regla de "no will" se aplica a *when, as soon as, before, after, until* cuando hablamos del futuro: *I'll call you when I finish* ("cuando termine").

**Unless** = *if... not* (a menos que): *We won't deploy unless the build is green.*

## Structure
| Tipo | Parte "if" | Resultado | Ejemplo |
|---|---|---|---|
| Cero | present simple | present simple | If you push to main, the pipeline runs. |
| Primero | present simple | will / can / imperativo | If it fails, we'll roll back. |
| Segundo | past simple (were) | would / could + infinitivo | If I were the lead, I'd split the team. |
| Tercero | had + participio | would / could have + participio | If we'd had alerts, we could have reacted faster. |

- El orden puede invertirse: *We'll roll back if it fails.* Con "if" al principio se pone coma.
- *If I were* es la forma estándar en el segundo condicional; *if I was* es informal.
- Contracciones: *we'd* puede ser *we had* (en la parte del if) o *we would* (en el resultado).

## Contrasts
- *If it fails, we'll roll back* (es posible y real) vs *If it failed, we would roll back* (lo veo poco probable o es hipotético).
- *If* vs *when*: *if* = puede que pase; *when* = seguro que pasa. *When the release is ready, I'll tell you* (seguro que estará lista).
- *If* vs *unless*: *unless* = *if not*. *Unless you object, I'll merge it.*
- *If* vs *in case*: *Take the laptop in case they ask for a demo* (por si acaso, como precaución) ≠ *if they ask* (solo si lo piden).
- Segundo condicional con *would* vs *could*: *If we had budget, we would hire* (lo haríamos) vs *we could hire* (podríamos). Ver comparación *would-vs-could*.

## Situations
- **Documentación técnica:** *If the request is not authenticated, the server returns a 401 error.*
- **Planificación de un release:** *If QA finds a blocker, we'll postpone the release until Monday.*
- **Debate de arquitectura:** *If we used event sourcing, we would have a full audit log.*
- **Postmortem:** *If we had set up an alert on disk usage, we would have avoided the outage.*
- **Entrevista (preguntas hipotéticas):** *What would you do if you disagreed with your tech lead?*

## Free production
Escribe un mini postmortem de un incidente (real o inventado) con 4 frases: una regla del sistema con condicional cero, un plan para la próxima vez con primer condicional, una mejora hipotética con segundo condicional y una reflexión sobre lo que habría pasado con tercer condicional.
