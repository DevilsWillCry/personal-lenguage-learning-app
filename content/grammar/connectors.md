---
slug: connectors
category: Connectors
cefr: B2
title: "Connectors: contrast, cause, result, purpose and addition"
order: 14
examples:
  - sentenceEn: "Although the tests passed, the deploy failed in production."
    translationEs: "Aunque los tests pasaron, el deploy falló en producción."
    contextLabel: postmortem
  - sentenceEn: "Despite the delay, the client was happy with the result."
    translationEs: "A pesar del retraso, el cliente quedó contento con el resultado."
    contextLabel: email
  - sentenceEn: "The release was rolled back because of a configuration error."
    translationEs: "El release se revirtió por un error de configuración."
    contextLabel: incident report
  - sentenceEn: "We added a cache to reduce latency."
    translationEs: "Añadimos una caché para reducir la latencia."
    contextLabel: architecture discussion
  - sentenceEn: "The new version is faster; however, it uses more memory."
    translationEs: "La nueva versión es más rápida; sin embargo, usa más memoria."
    contextLabel: technical document
  - sentenceEn: "The frontend uses React, whereas the backend is written in Go."
    translationEs: "El frontend usa React, mientras que el backend está escrito en Go."
    contextLabel: onboarding
  - sentenceEn: "We wrote clear documentation so that new developers can onboard faster."
    translationEs: "Escribimos documentación clara para que los nuevos desarrolladores se incorporen más rápido."
    contextLabel: retrospective
mistakes:
  - wrong: "I'm calling for ask about the release."
    right: "I'm calling to ask about the release."
    explanation: "Finalidad ('para + infinitivo'): to + infinitivo, nunca 'for + infinitivo'. 'For' va con sustantivo o -ing: 'a tool for testing'."
  - wrong: "Despite of the delay, we finished."
    right: "Despite the delay, we finished. / In spite of the delay, we finished."
    explanation: "'Despite' no lleva 'of'; 'in spite of' sí."
  - wrong: "Although the API is slow, but it is reliable."
    right: "Although the API is slow, it is reliable."
    explanation: "'Although' y 'but' no van juntos en la misma frase: usa uno u otro."
  - wrong: "Because of the server was down, we couldn't deploy."
    right: "Because the server was down, we couldn't deploy. / Because of the outage, we couldn't deploy."
    explanation: "'Because' + frase (sujeto + verbo); 'because of' + sustantivo."
  - wrong: "We will eventually need more servers. (= quizá, en algún caso)"
    right: "We may need more servers at some point."
    explanation: "Falso amigo: 'eventually' = al final, finalmente (tras un tiempo). 'Eventualmente' en el sentido de 'posiblemente' = possibly / if needed."
exercises:
  - id: cn-1
    type: cloze
    prompt:
      text: "_____ the tests passed, the deploy failed in production."
      instruction: "Contrast + clause (subject + verb)."
    answer:
      accepted: ["Although", "Though", "Even though", "While"]
      explanation: "Although / though / even though + sujeto + verbo = aunque."
    errorTag: grammar.connectors.connector_choice
  - id: cn-2
    type: cloze
    prompt:
      text: "_____ the delay, the client was happy with the result."
      instruction: "Contrast + noun."
    answer:
      accepted: ["Despite", "In spite of"]
      explanation: "Despite / in spite of + sustantivo o -ing = a pesar de. Nunca 'despite of'."
    errorTag: grammar.connectors.connector_choice
  - id: cn-3
    type: cloze
    prompt:
      text: "The release was rolled back _____ a configuration error."
      instruction: "Cause + noun."
    answer:
      accepted: ["because of", "due to", "owing to", "as a result of"]
      explanation: "Because of / due to + sustantivo. 'Because' solo iría seguido de sujeto + verbo."
    errorTag: grammar.connectors.connector_choice
  - id: cn-4
    type: cloze
    prompt:
      text: "We couldn't deploy _____ the server was down."
      instruction: "Cause + clause (subject + verb)."
    answer:
      accepted: ["because", "as", "since"]
      explanation: "Because / as / since + sujeto + verbo para dar la causa."
    errorTag: grammar.connectors.connector_choice
  - id: cn-5
    type: cloze
    prompt:
      text: "We added a cache _____ reduce latency."
      instruction: "Purpose ('para')."
    answer:
      accepted: ["to", "in order to", "so as to"]
      explanation: "Finalidad: to + infinitivo (in order to es más formal). Nunca 'for reduce'."
    errorTag: grammar.connectors.connector_choice
  - id: cn-6
    type: cloze
    prompt:
      text: "The new version is faster; _____, it uses more memory."
      instruction: "Formal connector of contrast, between two sentences."
    answer:
      accepted: ["however", "nevertheless", "nonetheless", "on the other hand"]
      explanation: "However / nevertheless = sin embargo. Van entre dos frases, normalmente con punto y coma o punto delante y coma detrás."
    errorTag: grammar.connectors.connector_choice
  - id: cn-7
    type: cloze
    prompt:
      text: "The tests are flaky. _____, we need to fix them before the release."
      instruction: "Formal connector of result ('por lo tanto')."
    answer:
      accepted: ["Therefore", "Consequently", "As a result", "Thus", "Hence"]
      explanation: "Therefore / consequently / as a result = por lo tanto, en consecuencia. En conversación se usaría 'so'."
    errorTag: grammar.connectors.connector_choice
  - id: cn-8
    type: cloze
    prompt:
      text: "The frontend uses React, _____ the backend is written in Go."
      instruction: "Contrast between two facts ('mientras que')."
    answer:
      accepted: ["whereas", "while", "whilst", "but"]
      explanation: "Whereas / while = mientras que, para contrastar dos hechos."
    errorTag: grammar.connectors.connector_choice
  - id: cn-9
    type: transform
    prompt:
      text: "I'm calling you for ask about the release."
      instruction: "Correct the sentence."
    answer:
      accepted: ["I'm calling you to ask about the release.", "I'm calling you in order to ask about the release."]
      explanation: "'Para + infinitivo' = to + infinitivo."
    errorTag: grammar.connectors.connector_choice
  - id: cn-10
    type: transform
    prompt:
      text: "Although the API is slow, but it is reliable."
      instruction: "Correct the sentence by removing one word."
    answer:
      accepted: ["Although the API is slow, it is reliable.", "Although the API is slow, it's reliable."]
      explanation: "'Although' ya marca el contraste; sobra el 'but'."
    errorTag: grammar.connectors.connector_choice
  - id: cn-11
    type: transform
    prompt:
      text: "We wrote documentation. New developers can onboard faster."
      instruction: "Join the two sentences with 'so that'."
    answer:
      accepted: ["We wrote documentation so that new developers can onboard faster.", "We wrote documentation so that new developers could onboard faster."]
      explanation: "So that + sujeto + can/could/will = para que (finalidad con un sujeto distinto)."
    errorTag: grammar.connectors.connector_choice
  - id: cn-12
    type: cloze
    prompt:
      text: "After two weeks of debugging, we _____ found the root cause."
      instruction: "Adverb meaning 'al final, tras mucho tiempo' (careful with false friends)."
    answer:
      accepted: ["finally", "eventually", "ultimately"]
      explanation: "Eventually = al final, tras un proceso largo (no significa 'eventualmente'). Finally y ultimately también son correctos."
    errorTag: grammar.connectors.connector_choice
---
## Explanation
Los conectores organizan las ideas y son lo que más diferencia un inglés B1 de un B2: en emails, documentos de diseño y explicaciones en reuniones permiten argumentar con claridad. La clave no es solo el significado, sino **qué estructura va detrás** de cada uno.

**Contraste**
- *but* (pero): une dos frases. *It's fast, but it's expensive.*
- *although / even though / though* (aunque) + sujeto + verbo. *Although it's fast, it's expensive.* No se combina con *but*.
- *despite / in spite of* (a pesar de) + sustantivo o -ing. *Despite the cost, we chose it. Despite being expensive, it's worth it.*
- *however / nevertheless* (sin embargo): entre dos frases, más formal. *It's fast. However, it's expensive.*
- *whereas / while* (mientras que): contraste entre dos hechos.

**Causa**
- *because / as / since* + sujeto + verbo. *We postponed it because QA found a blocker.*
- *because of / due to* + sustantivo. *We postponed it because of a blocker.*

**Resultado**
- *so* (así que) en conversación. *therefore / as a result / consequently* (por lo tanto) en textos formales.

**Finalidad**
- *to / in order to* + infinitivo (para). *We added logs to debug the issue.* Nunca *for + infinitivo*.
- *so that* + sujeto + can/could/will (para que). *I documented it so that everyone can use it.*
- *for* + sustantivo o -ing (para qué sirve algo): *a tool for monitoring*.

**Adición y secuencia**
- *also, in addition, moreover, besides, as well as*.
- *first, then, after that, finally*; *eventually* = al final, tras un tiempo (falso amigo de "eventualmente").

## Structure
| Función | + frase (sujeto + verbo) | + sustantivo / -ing | Entre dos frases |
|---|---|---|---|
| Contraste | although, even though, whereas | despite, in spite of | however, nevertheless |
| Causa | because, as, since | because of, due to | — |
| Resultado | so | — | therefore, as a result |
| Finalidad | so that | for (+ -ing / sustantivo) | — |
| Finalidad + infinitivo | to, in order to | — | — |

Puntuación con *however* y *therefore*: *The API is stable. However, it's slow.* / *The API is stable; however, it's slow.*

## Contrasts
- *although* + frase vs *despite* + sustantivo: *Although it was late, we deployed* / *Despite the late hour, we deployed*.
- *because* + frase vs *because of* + sustantivo.
- *to* + infinitivo (finalidad: *I came to help*) vs *for* + sustantivo (*I came for the meeting*).
- *so* (resultado: así que) vs *so that* (finalidad: para que).
- *eventually* (al final) vs *finally* (por fin, o por último en una enumeración) vs *at the end* (en el momento final: *at the end of the sprint*).
- *actually* (en realidad) no es un conector de tiempo: *Actually, I disagree.*

## Situations
- **Documento de diseño:** *We chose PostgreSQL because it supports JSON. However, we will need a read replica in order to handle the load.*
- **Postmortem:** *Although the alert fired, nobody saw it due to a misconfigured channel. As a result, the outage lasted two hours.*
- **Email a un cliente:** *Despite the delay, we expect to deliver on Friday. We'll send a daily update so that you can track progress.*
- **Entrevista:** *I prefer backend work, whereas my last role was mostly frontend. Eventually I'd like to move into architecture.*
- **Code review:** *This works, but I'd extract the logic into a service so that we can test it.*

## Free production
Escribe un párrafo corto (5–6 frases) para un documento de diseño defendiendo una decisión técnica. Usa al menos: un conector de contraste con frase (although) y otro con sustantivo (despite), una causa (because / due to), una finalidad (to / so that) y un resultado formal (therefore / as a result).
