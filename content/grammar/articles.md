---
slug: articles
category: Articles
cefr: B1
title: "Articles: a, an, the and no article"
order: 7
examples:
  - sentenceEn: "I'm a software engineer at a fintech startup."
    translationEs: "Soy ingeniero de software en una startup fintech."
    contextLabel: job interview
  - sentenceEn: "Software is changing every industry."
    translationEs: "El software está cambiando todos los sectores."
    contextLabel: presentation
  - sentenceEn: "The API we use for payments is well documented."
    translationEs: "La API que usamos para los pagos está bien documentada."
    contextLabel: architecture discussion
  - sentenceEn: "It takes about an hour to run the full test suite."
    translationEs: "Se tarda una hora más o menos en ejecutar toda la batería de tests."
    contextLabel: stand-up
  - sentenceEn: "Can you give me some feedback on my PR?"
    translationEs: "¿Me puedes dar feedback sobre mi PR?"
    contextLabel: code review
  - sentenceEn: "Developers love good documentation."
    translationEs: "A los desarrolladores les encanta la buena documentación."
    contextLabel: conversation
mistakes:
  - wrong: "I'm developer."
    right: "I'm a developer."
    explanation: "Con profesiones se usa 'a/an', aunque en español digamos 'soy desarrollador' sin artículo."
  - wrong: "The software is changing the world."
    right: "Software is changing the world."
    explanation: "Para hablar de algo en general (incontables o plurales) no se usa 'the', aunque en español sí usemos 'el/la/los'."
  - wrong: "Can you give me an advice?"
    right: "Can you give me some advice? / Can you give me a piece of advice?"
    explanation: "'Advice', 'feedback', 'information', 'news', 'software', 'equipment' son incontables: no llevan 'a/an' ni plural."
  - wrong: "I work in the IBM."
    right: "I work at IBM."
    explanation: "Los nombres propios de empresas, personas y la mayoría de países no llevan artículo."
  - wrong: "It's a unique solution, it takes a hour."
    right: "It's a unique solution, it takes an hour."
    explanation: "'A' o 'an' depende del sonido, no de la letra: 'a unique' (/j/), 'an hour' (h muda), 'an API' (/eɪ/), 'a user'."
exercises:
  - id: ar-1
    type: cloze
    prompt:
      text: "I'm _____ software engineer at a fintech startup."
      instruction: "Write 'a', 'an' or 'the'."
    answer:
      accepted: ["a"]
      explanation: "Profesiones: a/an. 'Software' empieza por sonido consonante: a."
    errorTag: grammar.articles.article_usage
  - id: ar-2
    type: cloze
    prompt:
      text: "It takes about _____ hour to run the full test suite."
      instruction: "Write 'a', 'an' or 'the'."
    answer:
      accepted: ["an"]
      explanation: "La 'h' de 'hour' no se pronuncia: el sonido es vocálico, así que 'an'."
    errorTag: grammar.articles.article_usage
  - id: ar-3
    type: cloze
    prompt:
      text: "We need _____ user with admin permissions to test this."
      instruction: "Write 'a', 'an' or 'the'."
    answer:
      accepted: ["a"]
      explanation: "'User' empieza con sonido /j/ (you), que es consonante: a user. Cualquier usuario, no uno concreto."
    errorTag: grammar.articles.article_usage
  - id: ar-4
    type: cloze
    prompt:
      text: "I found _____ bug in the login flow. _____ bug only happens on Safari."
      instruction: "Two blanks: write both articles separated by a space (first mention, then second mention)."
    answer:
      accepted: ["a the"]
      explanation: "Primera mención (algo nuevo para el oyente): a. Cuando ya sabemos de cuál hablamos: the."
    errorTag: grammar.articles.article_usage
  - id: ar-5
    type: cloze
    prompt:
      text: "This is _____ best solution we have found so far."
      instruction: "Write 'a', 'an' or 'the'."
    answer:
      accepted: ["the"]
      explanation: "Los superlativos llevan 'the': the best, the fastest, the most reliable."
    errorTag: grammar.articles.article_usage
  - id: ar-6
    type: cloze
    prompt:
      text: "Thanks! I've just opened _____ link you sent me this morning."
      instruction: "Write 'a', 'an' or 'the'."
    answer:
      accepted: ["the"]
      explanation: "Es un enlace concreto que los dos conocemos (el que me enviaste): the."
    errorTag: grammar.articles.article_usage
  - id: ar-7
    type: transform
    prompt:
      text: "The software is changing the world."
      instruction: "Correct the sentence. It's about software in general."
    answer:
      accepted: ["Software is changing the world."]
      explanation: "Generalización con incontable: sin artículo. 'The world' sí lleva 'the' porque es único."
    errorTag: grammar.articles.article_usage
  - id: ar-8
    type: transform
    prompt:
      text: "Can you give me a feedback on my PR?"
      instruction: "Correct the sentence."
    answer:
      accepted: ["Can you give me feedback on my PR?", "Can you give me some feedback on my PR?"]
      explanation: "'Feedback' es incontable: sin 'a'. Puedes usar 'some' o nada."
    errorTag: grammar.articles.article_usage
  - id: ar-9
    type: transform
    prompt:
      text: "I have a good news about the project."
      instruction: "Correct the sentence."
    answer:
      accepted: ["I have good news about the project.", "I have some good news about the project."]
      explanation: "'News' es incontable (y va en singular: 'the news is good')."
    errorTag: grammar.articles.article_usage
  - id: ar-10
    type: transform
    prompt:
      text: "The developers love good documentation."
      instruction: "Correct the sentence. It's about developers in general."
    answer:
      accepted: ["Developers love good documentation."]
      explanation: "Plural con sentido general: sin 'the'. Con 'the' se entendería 'los desarrolladores concretos de los que hablamos'."
    errorTag: grammar.articles.article_usage
  - id: ar-11
    type: transform
    prompt:
      text: "She is engineer at the Google."
      instruction: "Correct the sentence."
    answer:
      accepted: ["She is an engineer at Google.", "She's an engineer at Google."]
      explanation: "Profesión: an (sonido vocálico). Nombre de empresa: sin artículo."
    errorTag: grammar.articles.article_usage
---
## Explanation
El español usa artículo en casos donde el inglés no lo usa, y al revés. Las tres reglas que más errores evitan:

**1. Generalizar = sin artículo.** Cuando hablas de algo en general con un **plural** o un **incontable**, en inglés no va *the*:
- *Developers love good documentation.* (A los desarrolladores les encanta la buena documentación.)
- *Security is important.* (La seguridad es importante.)
- *Software is eating the world.*

Con *the* hablarías de algo concreto: *The developers on my team love documentation.*

**2. Profesiones y "uno cualquiera" = a/an.** *I'm a developer* (en español: "soy desarrollador", sin artículo). *She's an architect.* *We need a new server.*

**3. Algo concreto o ya mencionado = the.** *I found a bug. The bug only happens on Safari.* (primera mención *a*, después *the*). También con cosas únicas (*the internet, the cloud*), superlativos (*the best option*) y cuando el contexto deja claro cuál (*Can you close the door? Did you merge the PR?*).

**A o an** depende del **sonido** inicial, no de la letra: *a user* (/j/), *a unit test*, *a one-hour meeting* (/w/); *an hour* (h muda), *an API* (/eɪ/), *an error*, *an MVP* (/em/).

**Incontables** (no llevan *a/an* ni plural): *advice, feedback, information, news, software, hardware, equipment, research, knowledge, progress, work, documentation*. Se cuantifican con *some, any, a lot of, a piece of*.

## Structure
| Caso | Artículo | Ejemplo |
|---|---|---|
| Profesión / uno cualquiera / primera mención | a / an | I'm a QA engineer. We have an issue. |
| Algo concreto, ya mencionado, único | the | The issue is in the parser. |
| Superlativos y ordinales | the | the best, the first, the last |
| Plural o incontable en general | — | Bugs are inevitable. Coffee helps. |
| Nombres de empresas, personas, idiomas, la mayoría de países | — | at Google, in Spain, in English |
| Excepciones de países | the | the US, the UK, the Netherlands |
| Expresiones fijas sin artículo | — | at work, at home, by email, go to bed, next week, last year |

## Contrasts
- *I like music* (en general) vs *I like the music in this video* (concreta).
- *We need a database* (cualquiera) vs *We need the database* (la nuestra, la que sabemos).
- *next week / last year* (sin artículo: relativo a ahora) vs *the next week / the following year* (relativo a otro momento).
- *go to work, at work* (sin artículo) vs *go to the office* (con artículo).
- *the same as*, *the other one*, *the rest of the team* siempre con *the*.

## Situations
- **Entrevista:** *I'm a full-stack developer. I've worked at Amazon and at a small startup.*
- **Code review:** *There's a race condition here. The lock is released before the write finishes.*
- **Reunión:** *Do you have any feedback on the proposal? Security is the main concern.*
- **Documentación:** *The client sends a request to the API. An API key is required.*
- **Presentación:** *Cloud computing has changed the way companies build software.*

## Free production
Preséntate como en una entrevista técnica (4–5 frases): tu profesión, la empresa donde trabajas, un proyecto (primera mención con a/an y luego con the), una opinión general sobre la tecnología (sin artículo, por ejemplo 'Testing is...') y algo que necesitas pedir con un incontable (feedback, advice, information).
