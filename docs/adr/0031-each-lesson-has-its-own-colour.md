# Each lesson has its own colour

A reader finds and recognises a lesson by its colour, its name and its emblem together, and the course is more pleasant to look at. With one look for all lessons, only the shapes and the title say where the reader is.

| Lesson | Colour | Link with the topic | Emblem |
|---|---|---|---|
| Load balancing | Water | One stream comes in and divides. | A stream that divides into three |
| Circuit breaker | Violet of an electric arc | The name comes from the switch in an electric box. | A bolt |
| The thundering herd problem | Prairie grass | A herd that takes fright runs over grassland. | Arrows that run to one point |
| A guard in front of the application | Dusk | The night watch starts at dusk. | A closed barrier |
| Transactional outbox | Post yellow | The message waits like a letter. | A stamp |

These links are design stories. A study supports only one of them: people from two cultures link [blue with water](https://doi.org/10.1037/xge0000703).

## What the research supports

- There is no proof that colour alone improves learning. In [one experiment with two samples](https://pmc.ncbi.nlm.nih.gov/articles/PMC11637849/) a colourful design did not change what people kept or could use. A [meta-analysis](https://artemis.ms.mff.cuni.cz/main/papers/emodesign_manuscript_1rev_180928_FINAL_norev.pdf) finds a small to medium gain for pleasant colours and friendly shapes together, and only 5 of its 33 samples changed colour alone.
- A colour that many items share is a [weak cue for memory](https://doi.org/10.3758/BF03193496). So the page does not promise that a colour helps to remember the content.
- There is [no adequate evidence](https://pubmed.ncbi.nlm.nih.gov/26162104/) for a separate way of teaching for "visual learners". Clear pictures serve everyone.
- We found no study of one look for each lesson of a course. That it helps to find a lesson is our opinion. Other courses do the same: [Treehouse](https://blog.teamtreehouse.com/have-you-seen-our-new-look) and the [MDN Curriculum](https://developer.mozilla.org/en-US/curriculum/) give each topic a colour beside its name.

## The rules

- **A state keeps its colour.** Red means failure, amber means load or a refusal, green means health, cyan and blue mean requests ([ADR 0033](0033-each-colour-has-one-job.md)). No lesson takes one of these hues. The models, the state marks, the time bar and the tape look the same in all lessons. The wires are copper in all lessons, and each ground has its own tone of it.
- **The colour never stands alone.** The name of the lesson stands beside it, and the emblem in the bar and in the lists. With a red-green colour deficiency the five hues become two families, so the name and the emblem make a lesson certain ([WCAG 2.2, 1.4.1](https://www.w3.org/WAI/WCAG22/Understanding/use-of-color.html)).
- **The colour has fixed places.** It is the ground of the scene, the page behind it, the panels, the main and the chosen button, the key point, the small headings, the present step, the ring of the pause button and the emblem. The focus ring, the underlines and the way of a thing under the hand have the colour of the small words. There is no second bright colour beside it. The present part of the tape has the colour of the text, because rose stands too near to the red of harm.
- **The ground stays free of drawings.** A line on the floor looks like a wire, and a ring looks like a state. The light theme has a plain grid. The dark theme has only a pool of light.
- **Words have a contrast of 4.5 to 1** on each surface where they stand. A bright button in the light theme has dark words and an edge in the colour of the small words, so its form has 3 to 1. A thin mark with no edge, for example the bar at the present lesson in the list, has the colour of the small words.
- **The light ground is pale and the dark ground is deep.** In the light theme the signs of a failure and a request keep 3 to 1 also at the front edge of the floor, where it is darkest. The ring of health and a broken wire have a darker tone there for the same reason. The dark ground stays near black, and the pool of light brings the colour. The dark ground is fully rough (`floor` in `web/world.js`), so a turned scene does not mirror the blue-grey light of the sky over the colour.
- **The change is calm.** The ground and the page go to the next colour in half a second. On a swipe the ground goes with the finger, and the page changes when the swipe passes the middle. With reduced motion both change in one step, and on a swipe that step is the middle.

A page with no lesson of its own, for example the opening and the last page, has the colour of "Transactional outbox", because its scene stands there.

## Where the colour is

- `web/hues.css` has the colours of the page: one block for each lesson and theme. The first block is the default, so an address of no lesson and a page with a blocked storage have a whole look before the script runs.
- `web/hues.css` is the last style sheet of the page. The sheet of the phone layout turns off all transitions of the page, and the change of the colour must still run there.
- `web/hues.js` has the ground of the scene and the copper of its wires. The scene draws through a film curve and light, so its values are not the ones of the page. `page` is the one colour that both files hold, because the scene and the page meet there.
- `web/emblem.js` has the emblems.
- `--page` is the colour that the page goes to. `--bg` is the colour that it has at the moment, also in the middle of a change. A script reads `--page`.

## Considered options

- One look for all lessons: rejected. All scenes have the same background, and only the shapes tell them apart.
- The colour in the ground alone, with one accent for all lessons: rejected. A blue button on a yellow ground looks like a fault.
- A stronger ground in the light theme: rejected. The sign of a failure falls to 2.4 to 1 at the front edge of the violet and the rose floor, and to 2.9 to 1 on water.
- A drawing on the floor for each lesson: rejected. The lines of a stream look like more wires, the rings of a postmark look like state rings, and both take the eye from the system.
- A colour in the list of lessons alone: rejected. It helps to find a lesson, but the scenes stay alike.
- Coral, apricot or sand for the guard: rejected. Apricot is the hue of load, and brown and grass are almost equal with a red-green deficiency.
- Yellow for the circuit breaker: rejected. It hides the amber refusals of that lesson.
- Dust or ochre for the herd: rejected. Its amber and red signs stand on the floor. Sage: rejected, because it is the hue of health.
- Graphite for load balancing: rejected. It says nothing about the topic and looks like a broken server.
- Night blue for the guard: rejected. Its blue cards disappear on it.

## Consequences

- A lesson brings a ground with a copper tone, an emblem and two blocks of page colours. A lesson whose lab compares two settings also brings `--rival`. `test/hues.test.mjs` names what is missing. It also checks the contrast of the words, the distance to the state colours, and that `page` is equal in both files.
- The free hues are yellow to lime (about 90 to 125 degrees in OKLCH) and violet to rose (about 290 to 345). A pale or deep blue is possible for a ground. Two lessons in one family need another lightness too.
- A ground needs a look in the scene, in both themes. The film curve cannot show a bright blue or a bright yellow floor. `test/film.test.mjs` checks that the scene can show the light `page` colour exactly, so the scene meets the page with no line. A pool in a light hue needs a smaller width, or the dark floor turns brown or bright.
- Amber and the light green of a check mark are under 3 to 1 on each light ground. Their form carries them: a plate, a dash, an `=` or a check mark.
- In the dark theme the middle of the pool is bright on grass and post yellow. The sign colour of a failure has 2.3 and 2.0 to 1 on that spot. Most red marks stand beside it, and in the full look they glow (ADR 0034). The lost envelope in the first step of "Transactional outbox" stands on it: on a phone half of its pixels have 2.2 to 1 or less. Its cross, the dark service, the red ring and the red label say the same. A new mark there needs a look.
- In the dark theme the blue of water is near the cyan of a request. It is only on the page and never on a mark in the scene.
- The four still pictures of the opening have the colours of "Transactional outbox" ([ADR 0026](0026-the-course-opens-with-a-story.md)).
