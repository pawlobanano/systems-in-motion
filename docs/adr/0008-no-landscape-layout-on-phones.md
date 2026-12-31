# A phone in landscape gets only the turn message

On a phone on its side the scene is too low, and the scene and the lesson text need the height of an upright screen. So the page has no landscape layout for phones. A phone in landscape gets the turn message (`web/upright.js`), "Turn your phone upright", over the whole page. The message has no button to stay in landscape, and Escape does not close it. It closes only when the phone is upright again.

The page under the message keeps its state. The phone layout stays on, so a turn never switches to the wide layout. The scene sleeps under the message. A cover that goes away with no choice changes nothing: an open tap card stays open under the message. At the return the scene draws the upright page first, and then the message fades out.

The installed application shows this message too. Its manifest asks for `portrait` ([ADR 0035](0035-the-lesson-list-offers-the-installation.md)). Android follows that on a phone, so the application stays upright there. An iPhone ignores it and turns the application.

## Considered options

- A landscape layout for phones: rejected. On a phone on its side the scene is too low.
- A button to stay in landscape: rejected. The page does not support landscape on a phone.

## Consequences

- The page does not meet WCAG 1.3.4 (Orientation). We accept this.
- Inside `compact.css`, `@media (pointer: coarse) and (max-height: 500px) and (min-aspect-ratio: 7/4)` means a phone on its side. The clause `(min-aspect-ratio: 7/4)`, not `(orientation: landscape)`, leaves out an upright phone with a resizing keyboard and Android split screen. The height leaves out a tablet. That block sets `--turned: 1`, which `upright.js` reads. It shows the message from the first frame, before JavaScript runs. It hides `.stage`, so `world.resize()` returns early and keeps the upright size and camera. `body { width: 100vmin }` keeps the step text at its upright width and scroll position. A landscape window with a mouse gets no turn message.
- A finger can still move on the scene while the phone turns. The hidden scene has no height, and OrbitControls divides by it. So `pinch.js` turns the controls off for each move at a height of 0. One such move makes the camera "not a number" for good, and the scene stays empty.
- `upright.js` stops the `cancel` event. When the browser closes the message (the back gesture) while `--turned` is 1, `upright.js` opens it again, and the scene stays asleep.
- At the return `upright.js` waits for a rest of 250 ms at the upright size. Android sends the width first and the height later. Then `world.drawn()` waits for two drawn frames, and the message closes. At a limit of 400 ms the message closes with no more wait.
- `covers()` is false during the return, so the scene wakes under the message. `opened()` stays true, so the keys, the tour, the hints and the scene menu stay blocked until the close.
- `.upright-card` fades with `filter: opacity()`, not `opacity`. The `upright-in` animation holds `opacity`, and Chrome starts no transition on a property that an animation holds.
