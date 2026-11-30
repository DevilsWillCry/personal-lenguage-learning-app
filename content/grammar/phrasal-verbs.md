---
slug: phrasal-verbs
category: Phrasal Verbs
cefr: B2
title: "Phrasal verbs for work: set up, roll back, look into..."
order: 11
examples:
  - sentenceEn: "The deploy broke checkout, so we rolled it back."
    translationEs: "El deploy rompió el checkout, así que lo revertimos."
    contextLabel: incident report
  - sentenceEn: "Can you look into why the job is failing?"
    translationEs: "¿Puedes investigar por qué está fallando el job?"
    contextLabel: team chat
  - sentenceEn: "We need to come up with a better solution."
    translationEs: "Tenemos que encontrar (idear) una solución mejor."
    contextLabel: meeting
  - sentenceEn: "I'll set up the new environment tomorrow morning."
    translationEs: "Configuraré el nuevo entorno mañana por la mañana."
    contextLabel: stand-up
  - sentenceEn: "She pointed out a security issue in the login flow."
    translationEs: "Señaló un problema de seguridad en el flujo de login."
    contextLabel: code review
  - sentenceEn: "We finally figured out what was causing the memory leak."
    translationEs: "Por fin descubrimos qué estaba causando la fuga de memoria."
    contextLabel: debugging
  - sentenceEn: "The client meeting was put off until next week."
    translationEs: "La reunión con el cliente se pospuso a la semana que viene."
    contextLabel: email
mistakes:
  - wrong: "I set up it yesterday."
    right: "I set it up yesterday."
    explanation: "Con phrasal verbs separables, si el objeto es un pronombre (it, them, him) va obligatoriamente entre el verbo y la partícula."
  - wrong: "Can you look it into?"
    right: "Can you look into it?"
    explanation: "Algunos son inseparables (look into, deal with, run into, go over): el objeto va siempre detrás de la partícula."
  - wrong: "We have to find out a solution."
    right: "We have to come up with a solution. / We have to find a solution."
    explanation: "'Find out' es descubrir información (find out why, find out what happened); para idear una solución: come up with."
  - wrong: "Please fill the form."
    right: "Please fill in the form. / Please fill out the form."
    explanation: "Muchos verbos necesitan la partícula para tener el significado: fill in/out (rellenar), log in (iniciar sesión), sign up (registrarse)."
  - wrong: "Let's call off the meeting until Monday."
    right: "Let's put off the meeting until Monday."
    explanation: "'Call off' es cancelar (no se vuelve a hacer); 'put off' es posponer (se hará más tarde). Con 'until Monday' el sentido es posponer."
exercises:
  - id: ph-1
    type: cloze
    prompt:
      text: "The deploy broke checkout, so we had to _____."
      instruction: "Phrasal verb with 'roll' meaning 'revert it'. Include the pronoun 'it'."
    answer:
      accepted: ["roll it back"]
      explanation: "Roll back es separable: con pronombre, roll it back (nunca roll back it)."
    errorTag: grammar.phrasal_verbs.phrasal_verb_usage
  - id: ph-2
    type: cloze
    prompt:
      text: "Can you _____ why the nightly job is failing?"
      instruction: "Phrasal verb with 'look' meaning 'investigate'."
    answer:
      accepted: ["look into"]
      explanation: "Look into = investigar, examinar."
    errorTag: grammar.phrasal_verbs.phrasal_verb_usage
  - id: ph-3
    type: cloze
    prompt:
      text: "We need to _____ a better solution before Friday."
      instruction: "Three-word phrasal verb meaning 'think of / invent'."
    answer:
      accepted: ["come up with"]
      explanation: "Come up with = idear, proponer (una idea, una solución, un plan)."
    errorTag: grammar.phrasal_verbs.phrasal_verb_usage
  - id: ph-4
    type: cloze
    prompt:
      text: "The client meeting was _____ until next week."
      instruction: "Phrasal verb with 'put' meaning 'postponed'."
    answer:
      accepted: ["put off"]
      explanation: "Put off = posponer. En pasiva: was put off."
    errorTag: grammar.phrasal_verbs.phrasal_verb_usage
  - id: ph-5
    type: cloze
    prompt:
      text: "I'll _____ the new environment tomorrow morning."
      instruction: "Phrasal verb with 'set' meaning 'configure / prepare'."
    answer:
      accepted: ["set up"]
      explanation: "Set up = configurar, montar, preparar. El sustantivo es 'setup'."
    errorTag: grammar.phrasal_verbs.phrasal_verb_usage
  - id: ph-6
    type: cloze
    prompt:
      text: "I _____ a strange error while installing the SDK."
      instruction: "Phrasal verb with 'run' meaning 'encountered unexpectedly', past simple."
    answer:
      accepted: ["ran into"]
      explanation: "Run into = encontrarse con (un problema, una persona) por casualidad. Pasado irregular: ran."
    errorTag: grammar.phrasal_verbs.phrasal_verb_usage
  - id: ph-7
    type: cloze
    prompt:
      text: "Let's _____ the main points of the proposal before the meeting."
      instruction: "Phrasal verb with 'go' meaning 'review'."
    answer:
      accepted: ["go over", "go through"]
      explanation: "Go over / go through = repasar, revisar."
    errorTag: grammar.phrasal_verbs.phrasal_verb_usage
  - id: ph-8
    type: cloze
    prompt:
      text: "She _____ that there was a security issue in the login flow."
      instruction: "Phrasal verb with 'point' meaning 'mentioned, indicated', past simple."
    answer:
      accepted: ["pointed out"]
      explanation: "Point out = señalar, hacer notar."
    errorTag: grammar.phrasal_verbs.phrasal_verb_usage
  - id: ph-9
    type: cloze
    prompt:
      text: "After two days of debugging, we finally _____ what was causing the memory leak."
      instruction: "Phrasal verb meaning 'discovered / understood', past simple."
    answer:
      accepted: ["figured out", "found out", "worked out"]
      explanation: "Figure out / work out = entender o resolver tras pensar; find out = descubrir (información)."
    errorTag: grammar.phrasal_verbs.phrasal_verb_usage
  - id: ph-10
    type: cloze
    prompt:
      text: "Sorry, I have to _____ your offer; I've already accepted another job."
      instruction: "Phrasal verb with 'turn' meaning 'reject'."
    answer:
      accepted: ["turn down"]
      explanation: "Turn down = rechazar (una oferta, una propuesta). Con pronombre: turn it down."
    errorTag: grammar.phrasal_verbs.phrasal_verb_usage
  - id: ph-11
    type: cloze
    prompt:
      text: "I'll _____ the client tomorrow to confirm the details."
      instruction: "Three-word phrasal verb meaning 'contact again to continue a conversation'."
    answer:
      accepted: ["follow up with", "get back to"]
      explanation: "Follow up with someone / follow up on something = hacer seguimiento. 'Get back to someone' (volver a contactar, responder más tarde) también encaja."
    errorTag: grammar.phrasal_verbs.phrasal_verb_usage
  - id: ph-12
    type: transform
    prompt:
      text: "I installed the new server and set up it."
      instruction: "Correct the sentence."
    answer:
      accepted: ["I installed the new server and set it up."]
      explanation: "Pronombre entre verbo y partícula en los phrasal verbs separables: set it up."
    errorTag: grammar.phrasal_verbs.phrasal_verb_usage
---
## Explanation
Un phrasal verb es un verbo + una partícula (*up, out, off, into, back, over...*) que juntos tienen un significado propio, a menudo imposible de deducir: *put off* = posponer, *turn down* = rechazar, *figure out* = averiguar. En el inglés hablado de los equipos de software son constantes: *set up the environment, roll back the deploy, look into the bug, follow up with the client*.

Los hispanohablantes solemos evitarlos y usar el verbo latino (*postpone, investigate, configure*). Es correcto, pero suena formal en una conversación, y sobre todo hay que **entenderlos**, porque los nativos los usan todo el tiempo.

**Separables vs inseparables.**
- **Separables** (con objeto): el objeto puede ir en medio o detrás: *set up the server* / *set the server up*. Pero **si el objeto es un pronombre, va en medio obligatoriamente**: *set it up* (nunca *set up it*). Ejemplos: set up, roll back, roll out, turn down, put off, call off, point out, figure out, back up, shut down, bring up, carry out, fill in/out, pick up.
- **Inseparables**: el objeto va siempre detrás: *look into it, deal with it, run into a problem, go over the notes, come up with an idea, follow up on it*.
- **Intransitivos** (sin objeto): *The server went down. The plan didn't work out. Prices went up. She logged in.*

## Structure
| Phrasal verb | Significado | Ejemplo |
|---|---|---|
| set up | configurar, montar | I set up the CI pipeline. |
| roll back / roll out | revertir / desplegar progresivamente | We rolled out the feature to 10% of users. |
| look into | investigar | I'll look into it. |
| figure out / work out | averiguar, resolver | We figured out the root cause. |
| find out | descubrir (información) | Can you find out who owns this service? |
| come up with | idear, proponer | She came up with a clever workaround. |
| run into | encontrarse (un problema) | We ran into a rate limit. |
| go over / go through | repasar | Let's go over the plan. |
| point out | señalar | He pointed out a bug. |
| put off / call off | posponer / cancelar | The release was put off. The meeting was called off. |
| follow up (with / on) | hacer seguimiento | I'll follow up with legal. |
| turn down | rechazar | They turned down our proposal. |
| bring up | sacar un tema | She brought up the budget issue. |
| take over | hacerse cargo | Can you take over this ticket? |
| back up | hacer copia de seguridad / apoyar | Back up the database first. |
| go down / shut down | caerse / apagar | The API went down. Shut down the old cluster. |

## Contrasts
- *find out* (descubrir un dato) vs *figure out* (entender, resolver pensando) vs *come up with* (inventar una solución).
- *put off* (posponer) vs *call off* (cancelar).
- *roll out* (lanzar, desplegar) vs *roll back* (revertir).
- *look into* (investigar) vs *look at* (mirar, echar un vistazo) vs *look for* (buscar) vs *look up* (consultar en un diccionario o en una tabla).
- *set up* (verbo, separado) vs *setup* (sustantivo, junto): *I set up the server* / *The setup took two hours*. Igual: *back up* / *backup*, *log in* / *login*, *roll out* / *rollout*.

## Situations
- **Incidente:** *The payment service went down at 3 am. We rolled back the release and we're looking into the root cause.*
- **Stand-up:** *Yesterday I set up the staging environment. Today I'll follow up with the data team.*
- **Reunión:** *Can we go over the requirements? Ana brought up an interesting point.*
- **Code review:** *Thanks for pointing that out! I'll figure out a cleaner way to do it.*
- **Negociación:** *They turned down our first estimate, so we had to come up with a cheaper option.*

## Free production
Escribe en 5 frases cómo resolviste un problema técnico (real o inventado): qué te encontraste (run into), cómo lo investigaste (look into), qué descubriste (find out / figure out), qué solución ideaste (come up with) y qué hiciste después (roll back, set up, follow up...). Usa al menos una vez un pronombre con un phrasal verb separable (set it up, roll it back).
