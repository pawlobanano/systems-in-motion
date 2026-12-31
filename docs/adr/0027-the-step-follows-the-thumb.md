# The step follows the thumb

The reader holds the phone in one hand, and the text is where the thumb is. So a push of the text panel to the side turns the lesson, and half a push is half a flight of the scene. The text, the camera and the shapes take one share from 0 to 1. A release finishes the turn or takes it back. On a trackpad two fingers over the text do the same.

The rules:

- A flick of 300 px/s or more goes with the hand. A slower release needs 40% of the width.
- A second flick in the same direction lands the page that is on its way at once and pulls the next one. A finger that holds or goes back takes the page as it is.
- The way is the one line of the course (ADR 0026): the steps, the lab, the next lesson, the last page. Before the first step the text is a rubber.
- The next page stands beside the present one with all that it has after the landing: its lines, its named shapes, its marks and its links. So nothing jumps when it lands.
- The address changes when the page lands. Then the usual `render()` draws the step, so a turn by hand and a turn by a button end in the same state.
- In a turned scene a push to another lesson takes the camera back to the front with the same share, by the short way round. A push inside a lesson keeps the turn (ADR 0017).
- A push that goes back gives the old scene back with the same moment of its story.
- The last page has no text panel, so a push to it brings only its name, and the scene stands.
- The first and the last 24 px of the screen belong to the back gesture of the phone.
- In a pause the tape keeps its own pull. The rows of the title above it take the push.
- The low layout is a plain page that scrolls, so it has no push. The arrow keys and the arrows go the same way there.
- Safari passes over an entry of the history that came with no tap in the last seconds, and a push is no tap for it. So after pushes alone Back leaves the course there, and the push to the right is the way back. A new entry at the end of the finger does not cure this.
- With reduced motion the page still follows the hand, because the hand makes the motion. The nod of the text does not play.

## The seam in the scene

`web/passage.js` holds the scene between two steps. It has two halves, the old step and the next one, and places both by the share. Each part of the scene has a `lend()`: it puts its own state aside, takes an empty one, and returns a function that swaps the two. A part names its own fields, so the passage knows none of them. The parts are the diorama, its packets, badges and beats, the camera and the haze. `World.steer(share)` puts the share in the place of the clock of the camera and of the haze.

`web/leaf.js` holds the next page of text and all that the page changes during a push. `web/pager.js` holds the finger, `web/pad.js` the trackpad and `web/push.js` the numbers of the release.

## The lesson sheet

On a touch screen the list of lessons is a sheet under the thumb. A pull of the bottom bar brings it with the finger, and the name of the lesson at the top opens it too. One row is one lesson with a line on what breaks in it, the minutes, and a tile for each step and for the lab. The row of the open lesson names the open step. The tiles grow under the finger and the row names the step, and the release goes there. The finger that pulled the bar can turn aside and choose in the same move. The sheet opens with the open step in view. When more lessons are above or below, that edge of the list fades. The sheet closes by a pull down, as the sources do. A pull down on a scrolled list first brings the list back to its top, and a pull on the grip or on the foot closes the sheet at once. A tap on the title of a lesson opens its first step that the reader has not read, or step 1.

With a mouse the list is the lesson menu with the search, because a keyboard is there.

The bar keeps the numbers of the steps, so a jump inside a lesson is one tap.

## Considered options

- A turn at the end of a swipe, as in a photo viewer without the scene: rejected. The value of the push is that the reader sees one step become the other and can stop in the middle.
- Two complete scenes, one beside the other: rejected. A phone would draw twice the shapes, and a shape that stays in the next step would stand there two times.
- One button with a line for all steps in the bar: rejected. The reader knows the numbers, and the line took a second tap for each jump.

## Consequences

- A new field of the diorama, the packets, the badges or the beats that belongs to one step must be in the `lend()` of its part. `test/diorama.test.mjs` pushes and pulls back, and compares.
- All that changes the scene from outside, for example a lab setting, a replay or a new window size, first ends the push with `pages.end(false)`.
- The page prepares the shapes of the steps beside the present one 0.7 s after each landing, so the first push does not wait for them.
