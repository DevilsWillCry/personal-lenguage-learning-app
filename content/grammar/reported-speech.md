---
slug: reported-speech
category: Reported Speech
cefr: B2
title: "Reported speech: say, tell, ask and tense changes"
order: 5
examples:
  - sentenceEn: "She told me that the deploy was ready."
    translationEs: "Me dijo que el deploy estaba listo."
    contextLabel: team chat
  - sentenceEn: "He said he would be late for the stand-up."
    translationEs: "Dijo que llegaría tarde al stand-up."
    contextLabel: stand-up
  - sentenceEn: "The client asked us when the feature would be available."
    translationEs: "El cliente nos preguntó cuándo estaría disponible la funcionalidad."
    contextLabel: client meeting
  - sentenceEn: "My manager asked me if I had run the migrations."
    translationEs: "Mi manager me preguntó si había ejecutado las migraciones."
    contextLabel: one-on-one
  - sentenceEn: "The tech lead told us not to merge anything before the release."
    translationEs: "El tech lead nos dijo que no hiciéramos merge de nada antes del release."
    contextLabel: meeting
  - sentenceEn: "Could you explain to me how the cache works?"
    translationEs: "¿Me podrías explicar cómo funciona la caché?"
    contextLabel: onboarding
mistakes:
  - wrong: "She said me that the build was broken."
    right: "She told me that the build was broken. / She said that the build was broken."
    explanation: "'Tell' lleva a quién se lo dices (told me); 'say' no lleva persona directa (said that... o said to me)."
  - wrong: "He asked me where was the config file."
    right: "He asked me where the config file was."
    explanation: "En una pregunta indirecta el orden es de afirmación: sujeto + verbo, sin inversión."
  - wrong: "Can you explain me the architecture?"
    right: "Can you explain the architecture to me?"
    explanation: "'Explain' no admite la persona justo después: explain something to someone."
  - wrong: "She told me that I don't merge before the review."
    right: "She told me not to merge before the review."
    explanation: "Las órdenes indirectas se forman con tell/ask + persona + (not) to + infinitivo."
  - wrong: "He asked me if did I run the tests."
    right: "He asked me if I had run the tests."
    explanation: "Las preguntas sí/no indirectas usan if/whether + orden de afirmación, sin 'do/did'."
exercises:
  - id: rs-1
    type: cloze
    prompt:
      text: "She _____ me that the deploy was ready."
      instruction: "Use 'say' or 'tell' in the past."
    answer:
      accepted: ["told"]
      explanation: "Hay persona justo después (me): tell. 'Said me' es incorrecto."
    errorTag: grammar.reported_speech.say_vs_tell
  - id: rs-2
    type: cloze
    prompt:
      text: "He _____ that he would be late for the stand-up."
      instruction: "Use 'say' or 'tell' in the past."
    answer:
      accepted: ["said"]
      explanation: "No hay persona después del verbo: say. 'Told that' sin persona es incorrecto."
    errorTag: grammar.reported_speech.say_vs_tell
  - id: rs-3
    type: cloze
    prompt:
      text: "Could you _____ me how the authentication flow works?"
      instruction: "Use 'say' or 'tell'."
    answer:
      accepted: ["tell"]
      explanation: "Tell + persona + información: tell me how... 'Say me' no existe."
    errorTag: grammar.reported_speech.say_vs_tell
  - id: rs-4
    type: cloze
    prompt:
      text: "Could you explain _____ me why the build failed?"
      instruction: "One word."
    answer:
      accepted: ["to"]
      explanation: "Explain something to someone. 'Explain me' es un calco del español 'explícame'."
    errorTag: preposition.collocation
  - id: rs-5
    type: cloze
    prompt:
      text: "Tom said, 'I will send the estimate.' → Tom said he _____ send the estimate."
      instruction: "One word (backshift)."
    answer:
      accepted: ["would"]
      explanation: "Al reportar en pasado, will pasa a would."
    errorTag: grammar.reported_speech.backshift
  - id: rs-6
    type: cloze
    prompt:
      text: "Luis said, 'I finished the feature.' → Luis said he _____ the feature."
      instruction: "Backshift the verb 'finish'."
    answer:
      accepted: ["had finished", "'d finished"]
      explanation: "Past simple pasa a past perfect al reportar: had finished."
    errorTag: grammar.reported_speech.backshift
  - id: rs-7
    type: transform
    prompt:
      text: "'I'm working on the login bug,' Ana said."
      instruction: "Report it, starting with 'Ana said'. Backshift the tense."
    answer:
      accepted: ["Ana said that she was working on the login bug.", "Ana said she was working on the login bug."]
      explanation: "Present continuous pasa a past continuous; 'I' pasa a 'she'. 'That' es opcional."
    errorTag: grammar.reported_speech.backshift
  - id: rs-8
    type: transform
    prompt:
      text: "'Where is the config file?' he asked me."
      instruction: "Report the question, starting with 'He asked me where'."
    answer:
      accepted: ["He asked me where the config file was.", "He asked me where the config file is."]
      explanation: "Pregunta indirecta: orden sujeto + verbo (the config file was), sin inversión. Si sigue siendo verdad, se puede mantener 'is'."
    errorTag: grammar.questions.question_formation
  - id: rs-9
    type: transform
    prompt:
      text: "'Did you run the migrations?' my manager asked me."
      instruction: "Report it, starting with 'My manager asked me'. Use 'if' or 'whether' and backshift (past simple → past perfect)."
    answer:
      accepted:
        - "My manager asked me if I had run the migrations."
        - "My manager asked me whether I had run the migrations."
        - "My manager asked me if I'd run the migrations."
        - "My manager asked me whether I'd run the migrations."
      explanation: "Pregunta sí/no indirecta: if/whether + sujeto + verbo, sin 'did'. 'You' pasa a 'I'."
    errorTag: grammar.reported_speech.backshift
  - id: rs-10
    type: transform
    prompt:
      text: "'Please update the documentation,' the tech lead said to us."
      instruction: "Report it, starting with 'The tech lead told us'."
    answer:
      accepted: ["The tech lead told us to update the documentation."]
      explanation: "Petición u orden indirecta: tell/ask + persona + to + infinitivo."
    errorTag: grammar.reported_speech.say_vs_tell
  - id: rs-11
    type: transform
    prompt:
      text: "'Don't merge before the review,' she told me."
      instruction: "Report it, starting with 'She told me'."
    answer:
      accepted: ["She told me not to merge before the review."]
      explanation: "Orden negativa indirecta: tell + persona + not to + infinitivo."
    errorTag: grammar.reported_speech.say_vs_tell
---
## Explanation
El estilo indirecto (reported speech) sirve para contar lo que otra persona dijo o preguntó: *She said the build was broken.* Es constante en el trabajo: resumir una reunión, contar lo que pidió el cliente o explicar qué te dijo tu manager.

**1. Say vs tell.** Las dos significan "decir", pero:
- **tell** + persona: *She told me (that)...*, *He told the team...*
- **say** sin persona, o con *to* + persona: *She said (that)...*, *She said to me...*
- Expresiones fijas con *tell*: tell the truth, tell a lie, tell a story, tell the difference. Con *say*: say hello, say goodbye, say something, say yes/no.

**2. Cambio de tiempos (backshift).** Si el verbo introductor está en pasado (*said, told, asked*), el verbo reportado suele dar un paso atrás:
- present → past: *"I'm busy"* → *She said she was busy.*
- past simple / present perfect → past perfect: *"I fixed it"* → *He said he had fixed it.*
- will → would, can → could, must → had to.

Si lo que se dijo sigue siendo verdad, puedes mantener el tiempo: *She said the API is rate-limited* (sigue siéndolo). Si el verbo introductor está en presente (*She says...*), no hay cambio.

**3. Preguntas indirectas.** El orden es de afirmación, sin *do/did* ni inversión: *He asked me where the logs were* (no *where were the logs*). Para preguntas de sí/no se usa *if* o *whether*: *She asked if I had finished.*

**4. Órdenes y peticiones.** *tell / ask + persona + (not) to + infinitivo*: *She asked me to review the PR. He told us not to deploy.* En español usamos subjuntivo ("me dijo que no desplegáramos"); en inglés, infinitivo.

**5. Otros cambios.** Pronombres (*I → she*), y referencias de tiempo y lugar cuando ya no son válidas: *tomorrow → the next day*, *yesterday → the day before*, *here → there*.

## Structure
- Afirmación: sujeto + said (that) / told + persona + (that) + frase con backshift.
- Pregunta wh-: asked (+ persona) + wh-word + sujeto + verbo → *asked me what time the call was*.
- Pregunta sí/no: asked (+ persona) + if/whether + sujeto + verbo.
- Orden: told / asked + persona + (not) to + infinitivo.
- Verbos introductores útiles: explain (that / something to someone), mention (that), suggest (+ -ing / that), promise (to), agree (to), refuse (to), remind someone (to), warn someone (not to).

## Contrasts
- *She said me* ✗ / *She told me* ✓ / *She said to me* ✓. Ver comparación *say-vs-tell*.
- *He asked me where was the file* ✗ / *He asked me where the file was* ✓ (ver el tema *questions*, preguntas indirectas).
- *She told me that I review the PR* ✗ / *She told me to review the PR* ✓.
- *Explain me* ✗ / *Explain to me* ✓ (igual: *describe to me*, *suggest to me*).
- Estilo directo con comillas (*She said, "It's ready."*) vs indirecto (*She said it was ready.*): en informes y emails casi siempre se usa el indirecto.

## Situations
- **Resumir una reunión por email:** *The client said they needed the report by Friday and asked whether we could add a CSV export.*
- **Stand-up:** *Pedro told me the staging environment was down, so I couldn't test it.*
- **Feedback de una revisión:** *The reviewer suggested using a map instead of a list.*
- **Escalar un problema:** *The customer asked us to call them as soon as the issue was fixed.*
- **Entrevista:** *My manager told me I was ready to lead the project.*

## Free production
Escribe un email corto (4–5 frases) a tu equipo resumiendo una reunión con un cliente. Incluye: algo que dijo el cliente (said), algo que te contó a ti (told me), una pregunta que hizo (asked if / asked when) y una petición (asked us to...).
