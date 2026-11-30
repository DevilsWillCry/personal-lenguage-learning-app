---
slug: passive-voice
category: Passive Voice
cefr: B1
title: "Passive voice: be + past participle"
order: 4
examples:
  - sentenceEn: "The bug was reported by a customer on Monday."
    translationEs: "Un cliente reportó el bug el lunes. / El bug fue reportado por un cliente el lunes."
    contextLabel: incident report
  - sentenceEn: "All requests are logged by the API gateway."
    translationEs: "El API gateway registra todas las peticiones."
    contextLabel: documentation
  - sentenceEn: "The database is being migrated, so the app is read-only."
    translationEs: "Se está migrando la base de datos, así que la app está en modo solo lectura."
    contextLabel: status page
  - sentenceEn: "The new endpoint has been deployed to staging."
    translationEs: "Se ha desplegado el nuevo endpoint en staging."
    contextLabel: team chat
  - sentenceEn: "This service will be deprecated next year."
    translationEs: "Este servicio quedará obsoleto el año que viene."
    contextLabel: announcement
  - sentenceEn: "It was decided that we would migrate to PostgreSQL."
    translationEs: "Se decidió que migraríamos a PostgreSQL."
    contextLabel: meeting notes
mistakes:
  - wrong: "The bug was fix yesterday."
    right: "The bug was fixed yesterday."
    explanation: "La pasiva necesita el participio (fixed, written, done), no el infinitivo."
  - wrong: "Was decided to postpone the release."
    right: "It was decided to postpone the release."
    explanation: "En inglés el sujeto es obligatorio. Para el 'se decidió' impersonal se usa 'It was decided...'."
  - wrong: "The error was happened after the deploy."
    right: "The error happened after the deploy."
    explanation: "Los verbos intransitivos (happen, occur, arrive, appear, die...) no tienen pasiva."
  - wrong: "Here is spoken English."
    right: "English is spoken here."
    explanation: "El 'se' impersonal/pasivo del español se traduce con una pasiva cuyo sujeto es la cosa: 'English is spoken'."
  - wrong: "The tests must be run them before merging."
    right: "The tests must be run before merging."
    explanation: "En la pasiva el objeto pasa a ser el sujeto; no se repite como pronombre."
exercises:
  - id: pv-1
    type: cloze
    prompt:
      text: "All requests _____ automatically by the gateway."
      instruction: "Passive, present simple. Use 'log'."
    answer:
      accepted: ["are logged"]
      explanation: "Pasiva en presente: am/is/are + participio."
    errorTag: grammar.passive_voice.passive_form
  - id: pv-2
    type: cloze
    prompt:
      text: "The bug _____ in version 2.3.1."
      instruction: "Passive. Use 'fix' (finished action)."
    answer:
      accepted: ["was fixed", "has been fixed"]
      explanation: "Pasiva en pasado: was/were + participio. En notas de versión también es natural 'has been fixed'."
    errorTag: grammar.passive_voice.passive_form
  - id: pv-3
    type: cloze
    prompt:
      text: "Right now the database _____, so the app is in read-only mode."
      instruction: "Passive, present continuous. Use 'migrate'."
    answer:
      accepted: ["is being migrated"]
      explanation: "Pasiva continua: is/are being + participio."
    errorTag: grammar.passive_voice.passive_form
  - id: pv-4
    type: cloze
    prompt:
      text: "The new API _____ next week."
      instruction: "Passive, future. Use 'release'."
    answer:
      accepted: ["will be released", "is going to be released", "is being released"]
      explanation: "Pasiva en futuro: will be + participio (o is going to be + participio)."
    errorTag: grammar.passive_voice.passive_form
  - id: pv-5
    type: cloze
    prompt:
      text: "Our data _____ in three different regions since 2022."
      instruction: "Passive, present perfect. Use 'store'."
    answer:
      accepted: ["has been stored"]
      explanation: "'since 2022' pide present perfect; en pasiva: has/have been + participio."
    errorTag: grammar.passive_voice.passive_form
  - id: pv-6
    type: cloze
    prompt:
      text: "The tests must _____ before every merge."
      instruction: "Passive after a modal. Use 'run'."
    answer:
      accepted: ["be run"]
      explanation: "Modal + be + participio: must be run, should be reviewed, can be deployed."
    errorTag: grammar.passive_voice.passive_form
  - id: pv-7
    type: cloze
    prompt:
      text: "The issue _____ last night, right after the deploy."
      instruction: "Use 'happen'. Careful: does this verb have a passive?"
    answer:
      accepted: ["happened"]
      explanation: "'Happen' es intransitivo: no tiene pasiva. 'Was happened' es incorrecto."
    errorTag: grammar.passive_voice.passive_form
  - id: pv-8
    type: cloze
    prompt:
      text: "_____ decided that we will migrate to PostgreSQL."
      instruction: "Impersonal passive ('Se ha decidido'). Use 'decide' and start with 'It'."
    answer:
      accepted: ["It has been decided", "It's been decided", "It was decided"]
      explanation: "El 'se' impersonal con verbos como decide, say, expect se traduce con 'It + pasiva + that...'."
    errorTag: grammar.passive_voice.passive_form
  - id: pv-9
    type: transform
    prompt:
      text: "Someone deleted the production branch."
      instruction: "Rewrite in the passive, past simple. Don't mention the agent."
    answer:
      accepted: ["The production branch was deleted.", "The production branch got deleted."]
      explanation: "Cuando no sabemos o no importa quién lo hizo, usamos la pasiva sin 'by'."
    errorTag: grammar.passive_voice.passive_form
  - id: pv-10
    type: transform
    prompt:
      text: "The team will review all pull requests."
      instruction: "Rewrite in the passive. Keep the agent with 'by'."
    answer:
      accepted: ["All pull requests will be reviewed by the team."]
      explanation: "El objeto (all pull requests) pasa a sujeto; el sujeto original va con 'by'."
    errorTag: grammar.passive_voice.passive_form
  - id: pv-11
    type: reorder
    prompt:
      text: "Reorder the words to make a passive sentence."
      words: ["by", "reported", "the issue", "our biggest client", "was"]
    answer:
      accepted: ["The issue was reported by our biggest client."]
      explanation: "Sujeto + was + participio + by + agente."
    errorTag: grammar.passive_voice.passive_form
---
## Explanation
La voz pasiva pone el foco en **lo que le pasa a algo**, no en quién lo hace: *The bug was fixed* (lo importante es el bug, no quién lo arregló). Se forma con **be** en el tiempo que corresponda + **participio pasado**.

En inglés técnico es muy frecuente: documentación (*Requests are cached for 5 minutes*), notas de versión (*Several bugs have been fixed*), informes de incidentes (*The alert was triggered at 14:05*).

Para un hispanohablante, la clave es esta: muchas frases que en español construimos con **"se"** (*se desplegó, se decidió, se necesitan dos aprobaciones*) se traducen con pasiva en inglés: *it was deployed, it was decided, two approvals are needed*. Y como en inglés el sujeto es obligatorio, cuando no hay sujeto claro se usa *It*: *It was decided that...*, *It is expected that...*.

Usa la pasiva cuando:
- No sabes quién hizo la acción o no importa (*The server was restarted*).
- Quieres sonar neutral, sin culpar a nadie (*Mistakes were made* suena menos acusador que *You made mistakes*).
- Describes un proceso o un sistema (*The data is encrypted and then sent to S3*).

Si quieres mencionar quién lo hizo, se usa **by**: *The issue was reported by a customer.*

## Structure
| Tiempo | Pasiva |
|---|---|
| Present simple | The logs **are stored** in S3. |
| Present continuous | The index **is being rebuilt**. |
| Past simple | The ticket **was closed** yesterday. |
| Past continuous | The cache **was being cleared** when it crashed. |
| Present perfect | The fix **has been deployed**. |
| Future | The service **will be deprecated**. |
| Modales | Tests **must be run** / It **can be done**. |

- Negativa: *The PR hasn't been reviewed yet.*
- Pregunta: *Has the PR been reviewed? When was it deployed?*
- Participios irregulares frecuentes: written, done, run, built, sent, made, taken, found, known, thrown.

## Contrasts
- **Activa vs pasiva:** *Marta fixed the bug* (importa quién) vs *The bug was fixed* (importa el bug).
- **Pasiva vs "get" + participio:** *The PR got merged* es más informal y suele sugerir un cambio o algo inesperado.
- **Pasiva vs "have something done":** *We had the servers upgraded* = encargamos a otros que lo hicieran.
- **Verbos intransitivos:** *happen, occur, arrive, appear, go down, fail (un servicio)* no tienen pasiva: *The service went down*, no *was gone down*.
- **"Se" impersonal sin objeto:** *Se trabaja mucho aquí* no es pasiva; se dice con un sujeto general: *People work hard here / We work hard here*.

## Situations
- **Documentación:** *Passwords are hashed with bcrypt before they are stored.*
- **Notas de versión:** *A memory leak has been fixed. The old endpoint will be removed in v3.*
- **Status page o incidente:** *The issue has been identified and a fix is being deployed.*
- **Actas de reunión:** *It was agreed that the release would be postponed.*
- **Code review neutral:** *This function is called twice; maybe the result could be cached.*

## Free production
Redacta una actualización de estado (status update) de 4–5 frases sobre un incidente o un despliegue, usando la pasiva en al menos tres tiempos distintos (por ejemplo: has been identified, is being deployed, will be monitored). Incluye una frase impersonal con 'It was decided that...'.
