---
name: add-lesson
description: Add a lesson, a step or a lab to the course, from the sources to the scene. Use when the content of web/lessons/ grows or a claim in it changes.
---

# Add a lesson

A lesson is data: texts in Polish and English, a scene for each step, quotes that prove the texts, and one function for the lab. The [guide](../../../docs/guide.md#add-a-lesson) holds the format of each field. This file holds the order of the work and the point at which each part is done.

For a new step, or a new test or setting in a lab, start at step 1 with only the claims that it needs. In step 4 take only the lists whose names change.

## 1. Sources

Write the claims of the lesson as a list, before any text. Open a primary source for each one: the documentation of a product, a paper, the text of an engineer who runs the pattern. Copy the quote letter by letter, with its `https` address.

The sources decide what is right ([ADR 0016](../../../docs/adr/0016-lesson-model-is-simplified-and-sourced.md)). A claim with no source leaves the lesson.

**Done** when each claim has a quote that you read on its page today.

## 2. The scene

Choose the traffic that shows the pattern. Read the lesson in the last column before you write.

| The reader must see | Field | Format | Model |
|---|---|---|---|
| Rates, queues, a server that fails | `balancer` | the file itself | `web/lessons/load-balancing.js` |
| The order of fixed events | `story` | [The moments of a story](../../../docs/guide.md#the-moments-of-a-story) | `web/lessons/transactional-outbox.js` |
| Requests that wait for a supplier | `calls` | [The calls of a scene](../../../docs/guide.md#the-calls-of-a-scene) | `web/lessons/circuit-breaker.js` |
| Many requests to one database | `herd` | [The herd of a scene](../../../docs/guide.md#the-herd-of-a-scene) | `web/lessons/thundering-herd.js` |
| A guard in front of an application | `barrier` | [The barrier of a scene](../../../docs/guide.md#the-barrier-of-a-scene) | `web/lessons/guard.js` |

A pattern that fits none of them needs new rules, a player and shapes. That is engine work and larger than the lesson. Agree on it with the person who asked, then read ADR 0020 and ADR 0023.

**Done** when you can say for each step what the reader sees fail or work, and at which second.

## 3. The text

Write `web/lessons/<id>.js` and `web/lessons/<id>-notes.js`: first the problem, then the solution, then its limits.

- Write both languages as originals. Neither one reads like a translation.
- The text says what the scene shows. A number of the model stands in the model note and on the cards. The text never gives it as a fact.
- Reference numbers, positions of shapes and names of events are computed, so leave them out.

**Done** when each claim of the text has its `proof` item, and each step has `note`, `watch` and, with a story, `when`.

## 4. The lists

Put the lesson into each list of the [guide, step 2](../../../docs/guide.md#add-a-lesson). For the lab, also follow [the list for a new test](../../../docs/guide.md#the-lab-of-a-lesson). For a new step, also these places know the old steps:

- Some tests use "Load balancing" as their example, with its number of steps and its titles. Change the expected value there.
- `test/calls.test.mjs`, `test/herds.test.mjs` and `test/barriers.test.mjs` hold the written results of each step. Write those of the new step by hand.
- `docs/pictures/` holds a wide and a narrow picture of each step for the page of text. `node tools/pictures.mjs <id>` takes them.
- `README.md` holds the number of quotes, pages and minutes in its texts and in the pictures of `docs/media/`. No test compares them with the lessons.

**Done** when `node --test "test/*.test.mjs"` and `go test ./...` pass. A failing test names the list, the word or the moment. Repair the lesson and keep the rule that the name of the test says.

## 5. The colour

A lesson has a colour, a ground and an emblem. [ADR 0031](../../../docs/adr/0031-each-lesson-has-its-own-colour.md) holds the rules and the hues that are free, and the [guide, step 2](../../../docs/guide.md#add-a-lesson) holds the files.

- Start from the topic: what has this colour, and what can a small drawing of it show?
- Copy the blocks of the lesson with the nearest lightness, then change the hue.
- Look at the ground in the scene with failure, load and requests on it. Change `floor` and `pool` there, because the light and the film curve change each value.
- Give the wires a copper tone for each ground (`wire` in `hues.js`). It stays copper and stays quiet ([ADR 0033](../../../docs/adr/0033-each-colour-has-one-job.md)).

**Done** when `test/hues.test.mjs` and `test/roles.test.mjs` pass, each state is easy to see on both grounds, and the emblem differs from the others in the list of lessons.

## 6. The look

No test sees a black scene, a label over another one or a cut word. `node tools/look.mjs --help` tells how to take pictures. Take each step and the lab on the desktop and with `--phone`, in the dark and in the light theme, in both languages, and open every picture. Take the dark theme with `--simple` too, because a light in a state colour has no bloom there ([ADR 0034](../../../docs/adr/0034-the-reader-can-ask-for-simpler-graphics.md)).

Cover the legend and the text: each moving thing must still say what it is ([ADR 0017](../../../docs/adr/0017-ui-and-ux-design-rules.md)).

**Done** when you have looked at all these pictures and at the running story, and you would change nothing in them.

## 7. The quotes again

Start the binary, open each step, open "Sources" and press "Check now". It needs a network connection.

**Done** when each quote is found, or you have found it by hand on a page that blocks programs, and `checked` has the date of today.
