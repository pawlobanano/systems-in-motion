# A story plays one time

A scene with a story plays one time and stops at its end. The end shows the result: the parcels, the totals and the red places stand, and the reader has time to compare them with the text. A press on the main button, or on the circle over the scene, plays the story again.

This holds for `Story`, `Calls`, `Herds` and `Barriers`. "Load balancing" runs on rates (ADR 0020), so it has no end and runs on.

## The end

- "Ended" is a fact of the time and no flag. `Reel` stops the time at `length`, and `now()` then gives `ends`. Each move of the time back takes the end away, and a pull to the end brings it.
- `seek.js` stops the scene at the end. It is the same stand as after a step to an event: it goes with the step, so the next step and a new choice in a lab play by themselves. A pause of the reader lasts.
- The drawer opens at the end, as in each pause. On a phone with the text panel above peek it stays closed when the story ends by itself, and only the button changes. The drawer would cover the lines that the person reads. A pause is an act of the reader, and such an end is not. When the panel goes down to peek, the drawer opens, and when the panel goes up again, the drawer closes.
- A hand, a button, a key or a link that moves the time to the end is an act of the reader. The open drawer then stays open over a raised panel, as in a pause. So the tape never leaves a finger that pulls the handle to the right end.
- An end came by itself when the running story reached it and nobody has moved the time since. `seek.js` knows this. The opening and the last page stop before the end of their story, so there the tape always stays.
- The buttons belong to the loop that is on the screen. `app.js` computes them after the scene has its new loop, because a scene with no loop has no later moment that repairs them.
- An ended scene draws no frame (ADR 0011), and it gets no sleep sign (ADR 0012).
- The live region says one time that the scene is over and which button plays it again. The key `.` after the last event goes to the end and says the same words.
- The last picture of a story is its second `length`. Nothing moves there, and no thing that explains the result leaves before it. `test/once.test.mjs` holds this and lists the two lab settings whose queries hang on purpose.
- A link that is made at the end opens at the end.

## Play again

- The main button has three faces: pause, play, and play again at the end. `Space` presses it.
- At the end the replay button is hidden, and after 0.3 s the main button grows over its room and says "Replay" (`web/ending.js`). The scene menu has one item for the act. So two buttons with one sign never stand side by side. Its width follows the bar: a new window size and the large scene measure it again.
- At play again the handle of the time glides back. The picture melts in 0.5 s from the last picture straight into the picture of second 0, and the story runs when the handle is there, about 0.6 s after the press. An open drawer stays until then.
- A hand that takes the tape on the way back has the time from its first frame. The scene stands, the drawer stays open, and a quick tap goes to the picture of its event. The tape takes a hand in the same way while the drawer closes after play.
- The replay button, `R` and the scene menu do the same at each second, also in a pause. A held `R` counts one time, as a held `Space` does. The camera, the text and an open tap card stay. In a comparison both sides go back in one frame.
- `fade.js` makes the melt: it lays a copy of the last picture over the scene, puts the time to 0 under it and fades the copy out. So the scene shows no second between the two.
- The copy is flat and does not turn with the camera. When the camera or the rod of a comparison moves, when a hand or a key takes the time, or when another step opens, the copy leaves in 0.12 s. A new melt takes the old copy away in the same way. Two copies at most lie over the scene, because each one is as large as the scene.
- The totals change to the start together with the scene.
- A new story after an end, from a step or a choice in a lab, shows its own start in the drawer while the drawer closes.
- With reduced motion the way back is a cut.
- When a hand moves the time back, a shape changes its state but plays no crash and no start. These motions tell what happens, and nothing happens while the time goes back.
- The opening and the last page stop before the end of their story (ADR 0026). There the button has the same face, because a press tells the story one more time.

## The circle over the scene

The main button stands at the edge of the page, and the reader looks at the scene. So a round button with the words "Play again" comes to the middle of the free part of the scene, and the scene behind it gets a gentle blur (`web/encore.js`, `web/encore.css`).

- The last picture is the result, so it stays sharp for one second. Then the circle and the blur grow together in 0.3 s, one time.
- The blur is strongest at the circle and fades out to the edges, like the depth of field of a camera. The shapes and the red signs stay readable. The names of the shapes lie over the blur, so each word stays sharp. The circle has a blur of its own, so no name reads through its words. The blur never makes the scene darker or paler. The totals, the tape, the bar, the text panel and the legend stay sharp.
- The ground of the circle lets a little of the scene through: 26% in the dark theme and 7% in the light one. On a pale ground each dark shape under the circle looks like a stain.
- When the free part is lower than 200 px, as on a small phone, the circle is 64 px wide and shows only its sign. So the result stays in sight beside it, and the main button has the words.
- A turn, a zoom and a move of the scene leave the circle and the blur in their place. The circle asks if the story plays again, and such a move gives no answer.
- A short press on the scene beside the circle takes the circle and the blur away, so the reader sees the sharp result. It does nothing else: it opens no card and shows no route. They come again only after the next play to the end.
- A move of the time, a step over the events, a line of "Watch for", a facts card, a comparison, a move of the text panel, the keyboard focus in the scene and `Esc` take them away too, and each of these acts also does its own job. The main button stays, because the time is still at the end.
- In a new window size, in the other layout of the page and in the large scene the circle takes the middle of the new free part.
- Only a play that reaches the end brings the circle. A pull, a step or a link to the end brings none. The opening, the last page and a comparison have none: in a comparison the reader looks at two results.
- The circle does not come over a card, a menu, a dialog, the model note on a phone, a lost scene or a covered scene. It does not come under a hand on the scene, or when the free part is lower than 140 px. It has one chance: when a layer, a hand or a moving camera is in its way at that second, it stays away until the next play has ended.
- A drag that starts on the circle turns the scene, as from each other place of it. Two fingers on the circle zoom the scene. None of them plays the story, also when it ends over the circle.
- The wheel over the circle zooms the scene. In a low window it scrolls the page, as beside the circle.
- A press on the circle with `Shift` or with the wheel belongs to the scene, because it can start a move of the scene. So it does not play the story again.
- While the circle stands, a mouse over a shape shows no card. The mouse goes over the shapes on its way to the circle.
- At play again the blur leaves in 0.3 s, while the last picture melts into the first one.
- With reduced motion the circle and the blur come and go at once. With reduced transparency, more contrast or forced colours there is no blur, and the circle is solid with a thick outline.
- The circle is for the eye and the pointer. A screen reader and the Tab key get only the main button, so no two buttons say the same. The circle never takes the focus, so the focus stays in its place when the circle goes.

## The two halves of a story

- A story with a `half` shows two variants, one after the other, with no dark moment between them.
- In step 4 of "The thundering herd problem" the two pictures are almost equal, so the cut is plain.
- In step 3 of "A guard in front of the application" about ten things change at once. `fade.js` lays the last picture of the first half over the second one and fades it out. A hand that moves the time over the half gets a plain cut.

## Considered options

- A loop: rejected. The result stands for a second and then goes away. The join needs an empty scene or a dark moment, and the reader reads it as a part of the story.
- A flag "ended" beside the time: rejected. The two can disagree, for example after a pull back from the end.
- A scene that runs back through the story at play again: rejected. In 0.7 s it passes each state of the story. In step 1 of "Transactional outbox" it passes the crash, so the service goes black and red for 83 ms, and that looks like a fault.
- A dim or a plain cut at play again: rejected. A dim is the dark moment of the loop in a new place. A cut changes everything in one frame and does not show that the time goes back. The melt is calm, and the handle shows the way of the time.
- A dark moment at the half: rejected. It hides the picture that the reader looks at.
- The circle with no blur: rejected. On a phone the reader can miss it between the shapes.
- One equal blur over the whole scene: rejected. The shapes at the edges become unreadable, and the picture looks flat.
- The words under the circle: rejected. They lie on shapes and names there, and inside the circle they have a ground of their own.
- A circle that leaves at a turn of the scene: rejected. It comes one time after a play, so a small move of the hand loses the button.
- A dim behind the circle: rejected. The result would look like a scene that is off.

## Consequences

- The blur lies in the stage over the shapes and under their names, and the circle lies over both. The names come later in the page, so they lie over the blur. The ring of a parcel lies over the names, as in each pause, so a hand can pull it while the circle stands. All panels lie over the stage. So no panel gets a blur, and a scene that gets paler while the mouse is over the text takes the circle with it.
- An ended scene draws no frame under the blur, so the browser computes the blur one time and not in each frame. Only while the scene moves under it, each frame needs a new blur ([ADR 0010](0010-glass-only-on-the-large-panels.md)). The blur has no cost while a story runs, because its layer is then hidden.
- `web/sight.js` watches the camera for the melt. A turn, a zoom, a new view, the large scene and a new window size all move the camera, so one rule covers them.
- `web/overlays.js` holds the circle as the layer `encore`: what closes it, and what refuses it (ADR 0005).
- `length` belongs to the picture and not only to the last moment. A range in the data that ends exactly at `length` ends in the last picture too, so a state that lasts has `Infinity` as its end.
- The orders of a story have the numbers 1, 2 and so on, and the totals count one play.
- `beside` in `web/events.js` counts the end as a stop. The key back goes from the end to the picture of the last event, and it goes over a picture nearer to the end than 0.25 s.
- The picture of the last event is at most the end itself. So no key and no tap leaves the time a moment before the end, where a press on play would run for some frames only.
