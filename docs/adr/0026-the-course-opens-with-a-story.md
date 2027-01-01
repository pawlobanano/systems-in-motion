# The course opens with a story

A new visitor knows nothing about the page and gives it a few seconds. So the page does not start with a lesson, a list or a card of gestures. It shows one order that gets lost, and it lets the visitor pull the time back to see why. That is the whole course in one move.

The rules:

- The opening is for a visitor with no saved place at the bare address. A saved place wins over it, and a link with a hash wins over it. `#/start` always opens it, and the foot of the list of lessons has a link to it.
- The opening plays step 1 of "Transactional outbox" from the second order to its loss, 3 seconds in all, and slows down to a stop. Then the tape comes up. It holds only the seconds from the start of the opening, so there is room on both sides of the handle. A pull to the left takes the time back, as the sentence says. If the visitor does nothing, the handle leans back two times to show that it moves.
- At rest the handle of the opening has an arrow on each side, on a ground of its own. The opening has no buttons and no other sign that something moves here. In a hand the arrows are gone, so they cover no part.
- In the opening the tape stands on the ground and not on a panel. So its grey parts are solid: a grey that lets the yellow through is olive. In the light theme the part to come is a little darker than in a lesson, because it has to stand out from the ground.
- When the opening closes and the focus was in it, the page goes on from the title of the lesson, so the next `Tab` reaches a control of the lesson. The title does not keep the focus: it shows no ring, and a screen reader hears it only from the live region. `goOn` in `web/focus.js` hides the title for one layout, because Safari forgets the place after a plain `blur()`.
- The sentence stands at one place from the first word, over the room of the tape, and the scene stands in the middle between the title and the sentence.
- The crash has a sentence of its own while the story still runs, so the words never stay behind the picture.
- The title and "Skip" stand in `index.html`, so they are on the screen before the engine. That "Skip" opens the first lesson. The story and its sentence wait for the engine. Until then a small picture of the first frame, out of focus, stands where the scene comes, and the scene comes into focus over it. The script in the head asks for the one picture that fits the screen and the theme. A change of that frame, of a material or of the colour of "Transactional outbox" needs four new pictures. `node tools/still.mjs` makes them, and also the picture of a link to the page. The first frame has empty tables: the first order comes a second later. The opening uses the camera view of the visitor, and it starts from the front also after a turn in a lesson (ADR 0017).
- The name of the author stands under the name of the course, with a link to their page. A visitor sees who made the course, and a search engine sees whose work it is. Only the opening has this line, so no lesson and not the last page lead the reader away from the course. The line stands in `index.html`, so it needs no script. It is visible text, because a link that only a robot finds breaks the rules of Google. Under the name is the one place with room for it on each screen: beside the name it meets the language button on a phone, and the bottom belongs to the buttons.
- After the crash the buttons are "See the solution", which leads to step 2 of the same lesson, and "Browse 5 lessons · 53 min", which opens the list and says how much there is. It has a verb, because a number alone reads as a fact and not as a button. Under 400 px the minutes stand on a second line of that button, so the two buttons stay in one row. "See the solution" has a quiet button form from the start, so the way on is plain, and it gets its full colour when the visitor has pulled the time back before the crash. Before the crash there is "Skip", which opens the last place, or else the first lesson. `Esc` does the same.
- A button of the opening takes the place of the opening in the history, so Back leaves the page. A lesson from the list is a new entry, so Back goes to the opening.
- The reader arrives in the lesson with a running story, or with the still picture under reduced motion. Nothing of the opening stays: no pause and no pace.
- A browser with no 3D scene stays on the opening and gets the course in words: the title, one sentence, and the lessons with their summaries. No sentence of the story comes, because it tells about a picture that is not there. A lesson is a link to its first step, because the text there says something without the scene. `Esc` and the arrow keys do nothing there, because no story runs. Under the lessons a quiet note says why the scene is missing and what helps. The note has `data-nosnippet`, so a search result quotes the lessons and not the fault. The page scrolls as a plain page. The same page comes when the scene stops for good or does not load. When the graphics come back, the story takes its place again. It must do so before the scene takes the size of the stage: a stage with no height makes the camera "not a number". The robot of a search engine can have no WebGL, so this page is also what a search engine can read.
- In a low window, for example at 200% or 400% zoom, the opening is a column that scrolls: the title, the scene, the sentence, the tape, the buttons. The tape has its room from the start, so the buttons do not move.
- At the stop of the opening and of the last page `Space` tells the story one more time: the last picture melts into the second order (ADR 0032). The name of the main button is then "Play again". The bottom bar is hidden on both pages, so only the key reaches it.
- With reduced motion the opening stands before the crash for 2.4 seconds and then fades to the crash. The handle does not lean.

## One way through the course

The arrow of the dock, the arrow keys and the links at the end of the text use one line: the steps of a lesson, its lab, the next lesson. After the last lab comes the first lesson that the reader has never opened, and when none is left, the last page, `#/end`. It plays the same crash with the solution, so the message arrives. `beside()` and `onward()` in `web/place.js` hold that line. The page does not save the two pages as the place of the reader.

The dock of a lab has no arrow, because its settings take the room. There the keys, a push of the text and the link at the end of the text lead on, and a hint names the next lesson and the way there.

## One queue of hints

`web/tips.js` shows one hint at a time, 4 seconds after the reader arrives and then 9 seconds apart. A hint is an object:

| Field | Meaning |
|---|---|
| `name` | The name in `sim:tips`, where the page saves what the reader has done. |
| `ready()` | True while the hint has its moment. |
| `show(on)` | Puts the hint on the screen or takes it away, in its own place. |
| `stay` | How many seconds the hint stands when the reader does not follow it, 10 if it says nothing. Then the hint is told for this visit, and the next one gets its turn. |
| `once` | The hint has a short moment. It comes one time in a visit. |
| `ever` | The hint comes one time and not again in another visit. It teaches no gesture, so it counts as known from its first second. A press on the install link ends it too. The hint about the installation is the only one ([ADR 0035](0035-the-lesson-list-offers-the-installation.md)). |

- The order of the list is the order of the hints. A hint that stands higher in the list takes the place of a lower one at its moment, and the lower one comes back later.
- The hint about the installation stands first in the list, so no other hint takes its place in its only seconds.
- The push stands first among the gestures of the hint line, because it is the way through the course. The lines of "Watch for" come next, because the low panel of a phone does not show them. A lab has a hint of its own at that place, `onward`, because the push and the right arrow lead to the next lesson there. A zoomed or turned scene has no hint, because the names can stand where the hint does.
- `onward` waits until the reader has worked in the lab: 10 seconds after the last change of a setting or of a server, or 60 seconds after the arrival with no change. In that minute the other hints of the lab get their turn. It does not come beside a comparison, because the arrow keys move its border there. A step from a lab to the next lesson, by a key or by a push, ends the hint for good.
- `did(name)` ends a hint for good, also when the reader finds the gesture alone.
- No hint comes over the opening, the last page, a menu, a card, the circle at the end of a story, a hand on the scene or a moment that a link opened.
- On a phone the open drawer takes the place of the hint line. So in a scene with a tape the hints of that line wait in a pause and come after play.
- The card with the list of all gestures opens only from `?`.

## Considered options

- The gesture card at the first visit: rejected. It teaches eight gestures before the reader has a use for one.
- The first lesson at the first visit: rejected. Its first picture is a server that works, and the value of the course is a system that breaks.
- The first step of the first lesson for a browser with no 3D scene: rejected. The reader then sees a message about an error in the middle of the page and one lesson of five, and the page has the title of that step.
- A card "Where next" on the last arrow: rejected. It adds a press to the way that the reader has already chosen.

## Consequences

- The seconds of the opening in `web/tale.js` are tied to the events of the lesson. `test/tale.test.mjs` fails when the lesson moves them.
- A reader who starts with the opening begins the course in its last lesson. The way after its lab leads them to the lessons that they have not seen, from the first one.
