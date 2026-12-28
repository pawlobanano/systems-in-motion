# Two settings share one second

A lab asks what one setting changes. The answer is a difference, and a difference between two pictures that come one after the other is hard to see. So a second setting runs beside the first at the same second of the same story. A glass rod divides the scene: the left part shows one setting, the right part the other, and both totals stand side by side, for example `4 | 2`.

In a pause a long press on another setting is the short form of the same thing. The scene shows that setting at the same second, and the release brings the first one back. The eye sees what changes in one place.

The rules:

- The comparison works in the tests that name a `pair`, in the labs of "Circuit breaker" and "The thundering herd problem". There all settings of one test have stories of one length, so one second means the same on both sides. `test/pair.test.mjs` holds this.
- It opens with the pair of the test: the present setting on the left, the other one on the right. When the totals are equal at that second, it opens in a pause at the result, because two equal pictures say nothing. The result of the left side comes first. When the totals are equal there too, it is the later result of the two.
- An address can open it too, with any other setting of the test on the right: `compare` in [ADR 0025](0025-a-link-opens-a-moment.md). Then it stays at the moment of the address, also when the totals are equal there. All shapes stand in their places at once, because the rod looks for its place among them.
- The rod comes to rest at the shape that only one of the two settings has, or else at the tested shape. So the first picture already shows a difference, from 0° and from 45°. It stops where both names of the settings still fit.
- One side is marked. A press on a setting puts it on the marked side. A press on a setting that is already on a side marks that side. A line of the text that names a setting does the same, and then goes to its moment.
- The left side has the colour of the lesson, and the right side has `--rival`, its opposite: yellow-green beside violet, and violet beside yellow-green. The rod, the names, the buttons and the parts of the tape use the same two colours. Both names have a ring in the colour of their side, and the name of the marked side is filled too, like its button. The shapes keep their own colours, so a state looks the same on both sides. No state has one of them ([ADR 0033](0033-each-colour-has-one-job.md)).
- The two sides stay in one test. Another test brings its own pair.
- A new step, a push of the text, a link and the reset close the comparison.
- The link button names both settings while the comparison is open. A mark of a side does not change the address. Another setting on a side does.
- A tap on a setting always chooses it. The look starts after 220 ms, and a release before 480 ms is still a tap. A pull up on the bar takes the look back and brings the lesson sheet.
- The rod moves with the finger, the arrow keys, `Home` and `End`. The left and right arrows move it from any place of the page while the comparison is open, so they do not leave the lab. `C` opens and closes the comparison, and `Esc` closes it. Hold `Space` on a setting for the look.
- A label under the rod is whole or absent, never cut. It belongs to the side that holds its middle. A shape that only one setting has shows its name while the middle of the shape is in view. On a desktop the rod ends at the top edge of the bar.
- A screen reader hears the side of each total. In a pause the comparison and the look say their results.
- With reduced motion the rod fades in at its place and does not coast. With reduced transparency and with forced colours the glass is a solid rod with an outline.

## The seam in the scene

`web/twin.js` is a second diorama that has no clock. It takes the time, the pause and the speed from the first one in each frame. Each diorama holds its shapes in one group, `root`. `web/split.js` replaces the render pass: it draws the scene two times into one picture, each time with one visible root and with a scissor at the rod. The bloom, the tilt shift and the colour run one time on the joined picture, so there is no seam in the light. `web/pane.js` draws the glass on the finished picture. `web/double.js` holds these parts and the second layer of labels, and the page makes it when the first lab with pairs is at rest.

`web/compare.js` holds the state and knows no engine, because the text comes before the engine (ADR 0024). `web/pair.js` holds the rules with no page, `web/rod.js` the rod under the hand and `web/glimpse.js` the long press.

## Considered options

- Two small scenes side by side: rejected. On a phone each one has half of the width, and the eye must find the same place two times.
- A table of the results of all settings: rejected. It gives the numbers and not the cause.
- Two settings drawn one over the other, one of them pale: rejected. Many shapes stand in the same place, so the picture is not readable.
- A glimpse only, with no rod: rejected. It holds a finger on the button, and it cannot show a running story.
- The comparison in each lab: rejected. "Load balancing" has no story, so there is no same second. The labs of the guard and the outbox have stories of one length and can name pairs, when somebody has looked at each pair in the scene.

## Consequences

- A comparison draws the shapes two times. On the phone form it takes 120 draw calls in place of 56 in the breaker lab, and 117 in place of 59 in the herd lab. On the desktop form with shadows it takes 207 in place of 91, and 200 in place of 94.
- All that asks the diorama for facts of the present scene asks `web/compare.js` instead: the totals, the legend, the tape, the names of the events and the card of a shape.
- A push of the text needs one diorama, so the push closes the comparison before it opens the passage (ADR 0027).
- New shapes of a lesson go into `diorama.root` and not into the scene of the world, or they show on both sides.
