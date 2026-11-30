---
slug: questions
category: Questions
cefr: B1
title: "Questions: auxiliaries, subject questions, indirect questions and tags"
order: 13
examples:
  - sentenceEn: "What does 'idempotent' mean?"
    translationEs: "¿Qué significa 'idempotente'?"
    contextLabel: meeting
  - sentenceEn: "Who wrote this function?"
    translationEs: "¿Quién escribió esta función?"
    contextLabel: code review
  - sentenceEn: "Do you know where the staging database is?"
    translationEs: "¿Sabes dónde está la base de datos de staging?"
    contextLabel: team chat
  - sentenceEn: "What are you working on this week?"
    translationEs: "¿En qué estás trabajando esta semana?"
    contextLabel: one-on-one
  - sentenceEn: "You've already merged the PR, haven't you?"
    translationEs: "Ya has hecho merge de la PR, ¿no?"
    contextLabel: team chat
  - sentenceEn: "How long have you been working here?"
    translationEs: "¿Cuánto tiempo llevas trabajando aquí?"
    contextLabel: networking
  - sentenceEn: "Could you tell me when the sprint ends?"
    translationEs: "¿Me podrías decir cuándo termina el sprint?"
    contextLabel: email
mistakes:
  - wrong: "What means 'deprecated'?"
    right: "What does 'deprecated' mean?"
    explanation: "Las preguntas con wh- (si 'what' no es el sujeto) necesitan auxiliar: what + does + sujeto + verbo."
  - wrong: "Why you didn't tell me?"
    right: "Why didn't you tell me?"
    explanation: "El auxiliar va delante del sujeto: why + didn't + you + verbo."
  - wrong: "Who did write this code?"
    right: "Who wrote this code?"
    explanation: "Cuando la pregunta es sobre el sujeto (quién lo hizo), no se usa do/does/did."
  - wrong: "Do you know where is the config file?"
    right: "Do you know where the config file is?"
    explanation: "En una pregunta indirecta (Do you know..., Can you tell me..., I wonder...) el orden es de afirmación: sujeto + verbo."
  - wrong: "You are coming to the meeting?"
    right: "Are you coming to the meeting?"
    explanation: "En español la pregunta se marca con la entonación; en inglés hay que invertir el auxiliar y el sujeto."
  - wrong: "On what are you working?"
    right: "What are you working on?"
    explanation: "En inglés hablado la preposición va al final de la pregunta."
exercises:
  - id: qs-1
    type: cloze
    prompt:
      text: "What _____ 'deprecated' mean?"
      instruction: "One auxiliary."
    answer:
      accepted: ["does"]
      explanation: "Present simple, tercera persona: what + does + sujeto + verbo base."
    errorTag: grammar.questions.question_formation
  - id: qs-2
    type: transform
    prompt:
      text: "She works in Barcelona."
      instruction: "Ask about the place, starting with 'Where'."
    answer:
      accepted: ["Where does she work?"]
      explanation: "Wh- + does + sujeto + verbo base (sin -s: el auxiliar ya la lleva)."
    errorTag: grammar.questions.question_formation
  - id: qs-3
    type: transform
    prompt:
      text: "Someone wrote this function."
      instruction: "Ask about the person, starting with 'Who'."
    answer:
      accepted: ["Who wrote this function?"]
      explanation: "Pregunta de sujeto: who + verbo, sin 'did'."
    errorTag: grammar.questions.question_formation
  - id: qs-4
    type: transform
    prompt:
      text: "Where is the staging database?"
      instruction: "Make it an indirect question starting with 'Do you know where'."
    answer:
      accepted: ["Do you know where the staging database is?"]
      explanation: "Pregunta indirecta: orden de afirmación (the staging database is)."
    errorTag: grammar.questions.question_formation
  - id: qs-5
    type: transform
    prompt:
      text: "When does the sprint end?"
      instruction: "Make it an indirect question starting with 'Could you tell me when'."
    answer:
      accepted: ["Could you tell me when the sprint ends?"]
      explanation: "En la pregunta indirecta desaparece 'does' y el verbo recupera la -s: when the sprint ends."
    errorTag: grammar.questions.question_formation
  - id: qs-6
    type: transform
    prompt:
      text: "Why you didn't tell me about the incident?"
      instruction: "Correct the question."
    answer:
      accepted: ["Why didn't you tell me about the incident?", "Why did you not tell me about the incident?"]
      explanation: "Wh- + auxiliar + sujeto + verbo: why didn't you tell."
    errorTag: grammar.questions.question_formation
  - id: qs-7
    type: cloze
    prompt:
      text: "You've already merged the PR, _____?"
      instruction: "Question tag."
    answer:
      accepted: ["haven't you"]
      explanation: "Frase afirmativa con 'have' → tag negativa con 'haven't' + pronombre."
    errorTag: grammar.questions.question_formation
  - id: qs-8
    type: cloze
    prompt:
      text: "The tests are passing now, _____?"
      instruction: "Question tag."
    answer:
      accepted: ["aren't they"]
      explanation: "Afirmativa con 'are' → aren't + pronombre (the tests = they)."
    errorTag: grammar.questions.question_formation
  - id: qs-9
    type: cloze
    prompt:
      text: "How _____ do you deploy to production?"
      instruction: "One word: ask about frequency."
    answer:
      accepted: ["often"]
      explanation: "How often = con qué frecuencia."
    errorTag: grammar.questions.question_formation
  - id: qs-10
    type: transform
    prompt:
      text: "how long / you / work / here?"
      instruction: "Write the question in the present perfect continuous."
    answer:
      accepted: ["How long have you been working here?"]
      explanation: "¿Cuánto tiempo llevas...? = How long have you been + -ing?"
    errorTag: grammar.questions.question_formation
  - id: qs-11
    type: reorder
    prompt:
      text: "Reorder the words to make a question."
      words: ["on", "working", "what", "you", "are"]
    answer:
      accepted: ["What are you working on?"]
      explanation: "La preposición va al final: What are you working on?"
    errorTag: grammar.questions.question_formation
---
## Explanation
En español una pregunta puede tener el mismo orden que una afirmación ("¿Vienes a la reunión?"). En inglés **casi siempre hace falta un auxiliar delante del sujeto**. Esta es la regla que más se rompe al hablar rápido.

**1. Preguntas de sí/no:** auxiliar + sujeto + verbo.
- Con *be* o un auxiliar ya presente, se invierte: *Are you coming? Has she finished? Can you help?*
- Si no hay auxiliar, se añade *do / does / did* y el verbo va en forma base: *Do you use Docker? Does it work? Did you push it?*

**2. Preguntas con wh- (what, where, when, why, how, which, who):** wh- + auxiliar + sujeto + verbo. *Where does she work? Why did the build fail? What are you working on?*

**3. Preguntas de sujeto:** si *who* o *what* es el **sujeto** (quién lo hizo, qué pasó), no hay auxiliar ni inversión: *Who wrote this? What happened? Which test failed?* Compara: *Who did you call?* (who es el objeto: tú llamaste a alguien).

**4. Preguntas indirectas** (más educadas): *Do you know..., Could you tell me..., I was wondering..., Can you check...* + wh-/if + **orden de afirmación**: *Do you know where the logs are? Could you tell me if the API is public?* Muy útiles en emails y con clientes.

**5. Question tags** (*¿no?, ¿verdad?*): afirmativa → tag negativa, negativa → tag afirmativa, con el mismo auxiliar: *It's ready, isn't it? You didn't push it, did you? You've tested it, haven't you?*

**6. Preposición al final:** *What are you working on? Who are you waiting for? Which team is she in?*

## Structure
| Tipo | Estructura | Ejemplo |
|---|---|---|
| Sí/no con be | be + sujeto + ... | Is the build green? |
| Sí/no con verbo normal | do/does/did + sujeto + verbo base | Did you run the tests? |
| Wh- | wh- + auxiliar + sujeto + verbo | How long does it take? |
| Sujeto | who/what + verbo | Who approved this PR? |
| Indirecta | Do you know / Could you tell me + wh-/if + sujeto + verbo | Could you tell me what time it starts? |
| Tag | frase, + auxiliar (n't) + pronombre | It works, doesn't it? |

- Preguntas útiles: *How long...? How often...? How much (incontable)...? How many (plural)...? What kind of...? Which one...?*
- Negativas: *Why didn't you...? Isn't it...? Don't you think...?*

## Contrasts
- *Who called you?* (who = sujeto: alguien te llamó) vs *Who did you call?* (who = objeto: tú llamaste a alguien).
- *Where is the file?* (directa) vs *Do you know where the file is?* (indirecta, sin inversión).
- *What does X mean?* (correcto) vs *What means X?* (incorrecto) vs *What is X?* (también correcto).
- *How long have you worked here?* (cuánto tiempo llevas) vs *How long did you work there?* (periodo terminado).
- *Is there...?* (¿hay...?) vs *Is it...?* (¿es...?). Ver comparación *there-is-vs-it-is*.

## Situations
- **Entrevista (preguntar al entrevistador):** *What does a typical day look like? How big is the team? How do you handle on-call?*
- **Code review:** *Why did you choose a map here? Have you considered caching it?*
- **Con un cliente:** *Could you tell me what the expected load is? Do you know when the API will be available?*
- **Daily:** *Who's working on the login bug? Is anything blocking you?*
- **Confirmar algo:** *We're releasing on Thursday, aren't we?*

## Free production
Prepara 6 preguntas para hacer al final de una entrevista técnica o en tu primera reunión con un equipo nuevo: dos preguntas wh- con do/does, una pregunta de sujeto (Who...?/What...?), dos preguntas indirectas (Could you tell me... / Do you know...) y una con question tag.
