---
slug: modal-verbs
category: Modal Verbs
cefr: B1
title: "Modal verbs: can, could, would, should, must, have to, might"
order: 2
examples:
  - sentenceEn: "Could you send me the logs from last night?"
    translationEs: "¿Podrías enviarme los logs de anoche?"
    contextLabel: team chat
  - sentenceEn: "You don't have to join the call if you're busy."
    translationEs: "No hace falta que te unas a la llamada si estás ocupado."
    contextLabel: meeting
  - sentenceEn: "You mustn't share production credentials in Slack."
    translationEs: "No debes compartir credenciales de producción en Slack."
    contextLabel: onboarding
  - sentenceEn: "The tests pass locally, so the problem must be in the CI config."
    translationEs: "Los tests pasan en local, así que el problema tiene que estar en la configuración de CI."
    contextLabel: debugging
  - sentenceEn: "It might be a caching issue, but I'm not sure."
    translationEs: "Puede que sea un problema de caché, pero no estoy seguro."
    contextLabel: debugging
  - sentenceEn: "We should have written tests before refactoring."
    translationEs: "Deberíamos haber escrito tests antes de refactorizar."
    contextLabel: retrospective
  - sentenceEn: "I would choose a managed database for this project."
    translationEs: "Yo elegiría una base de datos gestionada para este proyecto."
    contextLabel: architecture discussion
mistakes:
  - wrong: "I must to finish this today."
    right: "I must finish this today."
    explanation: "Los modales (can, could, must, should, will, would, might) van seguidos de infinitivo sin 'to'. Excepción: have to, need to, ought to."
  - wrong: "She cans speak three languages."
    right: "She can speak three languages."
    explanation: "Los modales no llevan -s en tercera persona."
  - wrong: "You mustn't come to the office on Fridays (= no es obligatorio)."
    right: "You don't have to come to the office on Fridays."
    explanation: "'Mustn't' es prohibición (no debes). 'Don't have to' es ausencia de obligación (no hace falta). En español 'no tener que' suena parecido, pero en inglés el significado cambia por completo."
  - wrong: "Yesterday I could finish the migration."
    right: "Yesterday I was able to finish the migration. / Yesterday I managed to finish the migration."
    explanation: "Para un logro concreto en el pasado no se usa 'could' afirmativo; se usa was/were able to o managed to. 'Could' sirve para capacidad general ('I could read at four') y en negativa ('I couldn't finish it')."
  - wrong: "Do you can help me?"
    right: "Can you help me?"
    explanation: "Los modales forman la pregunta invirtiendo el orden, sin 'do'."
  - wrong: "We should had tested it."
    right: "We should have tested it."
    explanation: "Para el pasado: modal + have + participio (should have, could have, must have, might have)."
exercises:
  - id: mv-1
    type: cloze
    prompt:
      text: "You _____ push directly to main; always open a pull request."
      instruction: "It's forbidden. Use a negative modal."
    answer:
      accepted: ["mustn't", "must not", "can't", "cannot", "can not"]
      explanation: "Prohibición: mustn't (o can't). 'Don't have to' significaría que no es necesario, que es otra cosa."
    errorTag: grammar.modal_verbs.must_vs_have_to
  - id: mv-2
    type: cloze
    prompt:
      text: "You _____ come to the office on Fridays; working from home is fine."
      instruction: "It isn't necessary (no obligation)."
    answer:
      accepted: ["don't have to", "do not have to", "don't need to", "do not need to", "needn't", "need not"]
      explanation: "Ausencia de obligación: don't have to / don't need to / needn't. 'Mustn't' sería prohibir venir."
    errorTag: grammar.modal_verbs.must_vs_have_to
  - id: mv-3
    type: cloze
    prompt:
      text: "Could you _____ me the logs, please?"
      instruction: "Complete with the verb 'send' in the correct form."
    answer:
      accepted: ["send"]
      explanation: "Modal + infinitivo sin 'to': could you send, nunca 'could you to send'."
    errorTag: grammar.modal_verbs.modal_form
  - id: mv-4
    type: cloze
    prompt:
      text: "The tests pass on my machine, so the problem _____ be in the CI configuration."
      instruction: "Logical deduction: you are almost sure. One modal."
    answer:
      accepted: ["must", "has to"]
      explanation: "Deducción con mucha seguridad: must be (en inglés americano también 'has to be'). (La negativa de esta deducción es can't be.)"
    errorTag: grammar.modal_verbs.modal_form
  - id: mv-5
    type: cloze
    prompt:
      text: "I'm not sure yet; the outage _____ be related to the DNS change."
      instruction: "Possibility (maybe). One modal."
    answer:
      accepted: ["might", "may", "could"]
      explanation: "Posibilidad sin seguridad: might / may / could be."
    errorTag: grammar.modal_verbs.modal_form
  - id: mv-6
    type: cloze
    prompt:
      text: "We _____ tests before refactoring. It was a mistake not to."
      instruction: "Criticism of the past: modal + have + participle of 'write'."
    answer:
      accepted: ["should have written", "should've written", "ought to have written"]
      explanation: "Crítica o arrepentimiento sobre el pasado: should have + participio (deberíamos haber escrito)."
    errorTag: grammar.modal_verbs.modal_form
  - id: mv-7
    type: cloze
    prompt:
      text: "Ana _____ three languages."
      instruction: "Use 'can' + 'speak' in the correct form."
    answer:
      accepted: ["can speak"]
      explanation: "Los modales no llevan -s ni 'to': she can speak."
    errorTag: grammar.modal_verbs.modal_form
  - id: mv-8
    type: cloze
    prompt:
      text: "Last year we _____ the migration on time, despite all the problems."
      instruction: "A specific achievement in the past. Use 'was/were able to' or 'managed to' + 'finish'."
    answer:
      accepted: ["were able to finish", "managed to finish"]
      explanation: "Logro puntual en el pasado: were able to / managed to. 'Could finish' en afirmativa suena incorrecto aquí."
    errorTag: grammar.modal_verbs.modal_form
  - id: mv-9
    type: transform
    prompt:
      text: "It is necessary for us to update the dependencies."
      instruction: "Rewrite starting with 'We' and using 'have to'."
    answer:
      accepted: ["We have to update the dependencies."]
      explanation: "Obligación (a menudo externa): have to + infinitivo."
    errorTag: grammar.modal_verbs.must_vs_have_to
  - id: mv-10
    type: cloze
    prompt:
      text: "If I were you, I _____ ask for a second opinion before merging."
      instruction: "Advice in a hypothetical situation. One modal."
    answer:
      accepted: ["would", "'d"]
      explanation: "'If I were you, I would...' es la fórmula típica para dar un consejo."
    errorTag: grammar.modal_verbs.would_vs_could
  - id: mv-11
    type: reorder
    prompt:
      text: "Reorder the words to make a polite request."
      words: ["mind", "you", "my", "reviewing", "would", "pull request"]
    answer:
      accepted: ["Would you mind reviewing my pull request?"]
      explanation: "'Would you mind + -ing?' es una petición muy educada. Fíjate en el -ing después de 'mind'."
    errorTag: grammar.modal_verbs.modal_form
---
## Explanation
Los verbos modales (can, could, will, would, shall, should, must, may, might) añaden un matiz al verbo principal: capacidad, permiso, obligación, consejo, posibilidad o deducción. Tienen tres reglas de forma que en español no existen:

1. **No llevan "to" detrás:** *I must finish*, no *I must to finish*. (Ojo: *have to*, *need to* y *ought to* sí lo llevan, porque no son modales "puros".)
2. **No llevan -s en tercera persona:** *she can*, no *she cans*.
3. **No usan "do" en preguntas ni negaciones:** *Can you help me?*, *I can't come*.

Usos principales en el trabajo:
- **Peticiones:** *Can you...?* (directo), *Could you...?* (más educado), *Would you mind + -ing?* (muy educado).
- **Consejo y recomendación:** *You should add a test for this.* *I would use a queue here.*
- **Obligación:** *must* (obligación que siente quien habla o normas escritas) y *have to* (obligación externa: reglas, jefe, cliente). En conversación, *have to* es lo más frecuente.
- **Prohibición vs no obligación:** *You mustn't* = está prohibido. *You don't have to* = no hace falta. Es uno de los errores más habituales de los hispanohablantes, porque "no tienes que" puede significar las dos cosas en español.
- **Posibilidad:** *might / may / could* (quizá). **Deducción:** *must be* (seguro que sí), *can't be* (seguro que no).
- **Pasado:** modal + *have* + participio. *We should have tested it* (deberíamos haberlo probado), *It might have been the cache* (puede que fuera la caché), *It must have been the deploy* (seguro que fue el deploy).

## Structure
- Afirmativa: sujeto + modal + infinitivo sin to → *You should restart the service.*
- Negativa: modal + not → *You shouldn't / can't / mustn't / won't...*
- Pregunta: modal + sujeto + infinitivo → *Should we postpone the release?*
- Pasado: modal + have + participio → *She could have warned us.*
- Semimodales con "to": *have to / don't have to*, *need to / don't need to*, *be able to*, *ought to*.

| Significado | Presente | Pasado |
|---|---|---|
| Capacidad | can | could (general) / was able to, managed to (logro concreto) |
| Obligación | must / have to | had to |
| No obligación | don't have to / needn't | didn't have to |
| Prohibición | mustn't / can't | couldn't / wasn't allowed to |
| Consejo | should | should have + participio |

## Contrasts
- *must* vs *have to*: casi iguales en afirmativa, opuestos en negativa (*mustn't* ≠ *don't have to*). Además *must* no tiene pasado: se usa *had to*. Ver comparación *must-vs-have-to*.
- *would* vs *could*: *would* es voluntad o resultado hipotético (*I would do it* = lo haría); *could* es posibilidad o capacidad (*I could do it* = podría hacerlo). Ver comparación *would-vs-could*.
- *can* vs *be able to*: *can* solo tiene presente y *could*; para otros tiempos usa *be able to* (*I've been able to fix it*, *I'll be able to join*).
- *should* vs *must*: *should* es un consejo (puedes no hacerlo); *must* es una obligación fuerte.
- *may* vs *might*: casi intercambiables para posibilidad; *may* también es permiso formal (*May I ask a question?*).

## Situations
- **Code review:** *You should extract this into a function. You don't have to do it in this PR, though.*
- **Pedir ayuda en el chat:** *Could you take a look at this error when you have a minute?*
- **Debugging en equipo:** *It can't be the network; the other services are fine. It might be the new config.*
- **Retrospectiva:** *We should have communicated the delay earlier.*
- **Entrevista:** *I can work with both SQL and NoSQL databases. In my last job I had to lead the migration.*

## Free production
Escribe 5 frases para el documento de normas de tu equipo: una prohibición (mustn't), algo que no es obligatorio (don't have to), un consejo (should), una petición educada a un compañero (could / would you mind) y una reflexión sobre un error pasado (should have + participio).
