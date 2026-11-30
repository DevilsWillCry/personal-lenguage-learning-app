---
slug: pronouns
category: Pronouns
cefr: B1
title: "Pronouns: obligatory subjects, it vs there, possessives and reflexives"
order: 8
examples:
  - sentenceEn: "It's important to write clear commit messages."
    translationEs: "Es importante escribir mensajes de commit claros."
    contextLabel: code review
  - sentenceEn: "There are three open bugs in the backlog."
    translationEs: "Hay tres bugs abiertos en el backlog."
    contextLabel: sprint planning
  - sentenceEn: "I tried the new library. It's very easy to use."
    translationEs: "Probé la librería nueva. Es muy fácil de usar."
    contextLabel: team chat
  - sentenceEn: "Laura forgot her laptop, so she borrowed mine."
    translationEs: "Laura se olvidó su portátil, así que cogió el mío."
    contextLabel: office
  - sentenceEn: "The service is slow because its cache is full."
    translationEs: "El servicio va lento porque su caché está llena."
    contextLabel: debugging
  - sentenceEn: "Mark and I know each other from a previous job."
    translationEs: "Mark y yo nos conocemos de un trabajo anterior."
    contextLabel: networking
  - sentenceEn: "Did you build this tool yourself?"
    translationEs: "¿Has construido esta herramienta tú mismo?"
    contextLabel: demo
mistakes:
  - wrong: "Is important to test it."
    right: "It's important to test it."
    explanation: "En inglés el sujeto es obligatorio. Donde el español no pone nada ('es importante'), el inglés usa 'it'."
  - wrong: "It has three bugs in the backlog."
    right: "There are three bugs in the backlog."
    explanation: "'Hay' (existencia) se dice 'there is / there are', nunca 'it has'."
  - wrong: "Laura forgot his laptop."
    right: "Laura forgot her laptop."
    explanation: "'Su' en español no distingue; en inglés el posesivo concuerda con el poseedor: her (de ella), his (de él), its (de una cosa), their (de ellos)."
  - wrong: "The app and it's dependencies."
    right: "The app and its dependencies."
    explanation: "'Its' es posesivo; 'it's' es 'it is' o 'it has'."
  - wrong: "We met ourselves at a conference."
    right: "We met at a conference. / We met each other at a conference."
    explanation: "Acción recíproca ('nos conocimos uno al otro'): each other, o nada. 'Ourselves' es reflexivo (a nosotros mismos)."
  - wrong: "I prefer the new."
    right: "I prefer the new one."
    explanation: "Un adjetivo no puede ir solo como sustantivo: se añade 'one' (singular) u 'ones' (plural)."
exercises:
  - id: pn-1
    type: cloze
    prompt:
      text: "_____ is important to write clear commit messages."
      instruction: "One word."
    answer:
      accepted: ["It"]
      explanation: "Sujeto obligatorio: 'It is important to...'. En español no ponemos sujeto, en inglés sí."
    errorTag: grammar.pronouns.missing_subject
  - id: pn-2
    type: cloze
    prompt:
      text: "_____ are three open bugs in the backlog."
      instruction: "One word."
    answer:
      accepted: ["There"]
      explanation: "'Hay' = there is / there are."
    errorTag: grammar.pronouns.there_is_vs_it_is
  - id: pn-3
    type: cloze
    prompt:
      text: "I checked the new library. _____ is very easy to use."
      instruction: "One word."
    answer:
      accepted: ["It", "This", "That"]
      explanation: "Nos referimos a algo ya mencionado (la librería): it (o this/that). Nunca 'There is' ni omitir el sujeto."
    errorTag: grammar.pronouns.there_is_vs_it_is
  - id: pn-4
    type: cloze
    prompt:
      text: "Is _____ a problem with the VPN? I can't connect."
      instruction: "One word."
    answer:
      accepted: ["there"]
      explanation: "Pregunta sobre existencia ('¿hay un problema?'): Is there...?"
    errorTag: grammar.pronouns.there_is_vs_it_is
  - id: pn-5
    type: cloze
    prompt:
      text: "Laura forgot _____ laptop at home."
      instruction: "Possessive adjective."
    answer:
      accepted: ["her"]
      explanation: "El posesivo concuerda con el poseedor (Laura): her."
    errorTag: grammar.pronouns.pronoun_choice
  - id: pn-6
    type: cloze
    prompt:
      text: "The service is slow because _____ cache is full."
      instruction: "Possessive adjective for 'the service'."
    answer:
      accepted: ["its"]
      explanation: "Posesivo de una cosa: its (sin apóstrofo). 'It's' = it is."
    errorTag: grammar.pronouns.pronoun_choice
  - id: pn-7
    type: cloze
    prompt:
      text: "Mark and I know _____ well; we worked together for years."
      instruction: "Reciprocal pronoun."
    answer:
      accepted: ["each other", "one another"]
      explanation: "Acción recíproca (yo a él y él a mí): each other."
    errorTag: grammar.pronouns.pronoun_choice
  - id: pn-8
    type: cloze
    prompt:
      text: "Did you build this tool _____, or did you use a template?"
      instruction: "Reflexive pronoun for 'you'."
    answer:
      accepted: ["yourself", "yourselves"]
      explanation: "Reflexivo de énfasis ('tú mismo'): yourself (singular) / yourselves (plural)."
    errorTag: grammar.pronouns.pronoun_choice
  - id: pn-9
    type: cloze
    prompt:
      text: "This isn't my laptop; it's _____."
      instruction: "Possessive pronoun for 'Ana'."
    answer:
      accepted: ["hers", "Ana's"]
      explanation: "Pronombre posesivo (el suyo, de ella): hers. Sin apóstrofo."
    errorTag: grammar.pronouns.pronoun_choice
  - id: pn-10
    type: transform
    prompt:
      text: "Is raining, so we'll have the meeting online."
      instruction: "Correct the sentence."
    answer:
      accepted: ["It's raining, so we'll have the meeting online."]
      explanation: "Para el tiempo atmosférico, la hora y las distancias, el sujeto es 'it': it's raining, it's 5 pm, it's far."
    errorTag: grammar.pronouns.missing_subject
  - id: pn-11
    type: transform
    prompt:
      text: "It has a lot of tests in this repo."
      instruction: "Correct the sentence ('Hay muchos tests en este repo')."
    answer:
      accepted: ["There are a lot of tests in this repo.", "There are lots of tests in this repo.", "There are many tests in this repo.", "There are plenty of tests in this repo."]
      explanation: "'Hay' no es 'it has': there is / there are."
    errorTag: grammar.pronouns.there_is_vs_it_is
---
## Explanation
**1. El sujeto es obligatorio.** El español puede omitir el sujeto ("es importante", "llueve", "está en el repo"); el inglés no. Por eso existen dos sujetos "vacíos":
- **it**: para el tiempo, la hora, las distancias y frases con adjetivo + infinitivo/that: *It's raining. It's 5 pm. It's important to test this. It seems that...* Y para referirse a algo ya mencionado: *I tried the library. It works well.*
- **there**: para decir que algo **existe** o está en un lugar ("hay"): *There's a bug in the parser. There are two PRs waiting.*

**2. Posesivos: concuerdan con el poseedor.** El español "su" sirve para todo; en inglés depende de quién posee: *his* (de él), *her* (de ella), *its* (de una cosa o animal), *their* (de ellos, o de una persona sin especificar género). *Laura and her team. The API and its limits.*
- Adjetivo posesivo (delante del sustantivo): my, your, his, her, its, our, their.
- Pronombre posesivo (solo): mine, yours, his, hers, ours, theirs. *This laptop is mine.*
- **its ≠ it's**: *its* = su (de una cosa); *it's* = it is / it has.

**3. Pronombres de objeto.** Después de un verbo o preposición: me, you, him, her, it, us, them. *Can you send it to me? Ask them.*

**4. Reflexivos y recíprocos.** *myself, yourself, himself, herself, itself, ourselves, yourselves, themselves* cuando sujeto y objeto son la misma persona o para dar énfasis (*I did it myself*). Muchos verbos reflexivos en español **no** lo son en inglés: *I got up, she relaxed, we met, he feels better, I'm getting ready*. Para acciones recíprocas se usa **each other**: *We help each other.*

**5. One / ones.** Para no repetir el sustantivo: *Which branch? The new one. I prefer the blue ones.*

## Structure
| Sujeto | Objeto | Adj. posesivo | Pron. posesivo | Reflexivo |
|---|---|---|---|---|
| I | me | my | mine | myself |
| you | you | your | yours | yourself / yourselves |
| he | him | his | his | himself |
| she | her | her | hers | herself |
| it | it | its | — | itself |
| we | us | our | ours | ourselves |
| they | them | their | theirs | themselves |

- *There is* + singular / incontable; *there are* + plural. Pasado: *there was / there were*. Present perfect: *there has been*.
- *It is / it's* + adjetivo + to-infinitivo / that-clause.

## Contrasts
- *There is a problem with the server* (existe un problema) vs *It is a problem with the server* (lo que hemos visto *es* un problema del servidor). Ver comparación *there-is-vs-it-is*.
- *its* (posesivo) vs *it's* (it is / it has).
- *ourselves* (reflexivo: nos... a nosotros mismos) vs *each other* (recíproco: el uno al otro).
- *their* como singular neutro: *Each developer must update their own branch.*
- *Who's* (who is) vs *whose* (de quién): *Whose laptop is this?*

## Situations
- **Sprint planning:** *There are five tickets left. It's too much for one sprint.*
- **Code review:** *It's not clear what this function does. Its name is too generic.*
- **Debugging:** *Is there a log for this? It seems that the job never started.*
- **Equipo:** *We help each other with reviews. Ana fixed it herself.*
- **Entrevista:** *It's a small team, but there are a lot of interesting challenges.*

## Free production
Describe en 5 frases el proyecto o el repositorio en el que trabajas: qué hay (there is / there are), cómo es (It's...), de quién es cada parte (his/her/their/its) y una frase con each other o con un reflexivo (myself, ourselves).
