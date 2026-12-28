# Only an input wakes a sleeping scene

The idle sleep stops the frame loop of a scene that nobody looks at (ADR 0011). `web/idle.js` holds the sleep time. The scene sleeps 3 minutes after the last input and at once when the page hides. It sleeps at most 1 minute after the window loses the focus.

Only an input wakes a sleeping scene. The inputs are the events that `poke()` in `slumber.js` listens to (pointer, click, wheel, key, scroll, input, hash change, resize) and an OS theme change. The focus that comes back and a page that shows again are not inputs. So a swipe to another app and back leaves a sleeping scene asleep. A scene that was awake when the page hid is awake when it shows again. A page that opens in a background tab is awake at the first look. A touch anywhere on the page wakes the scene, not only a touch on the scene.

A press outside the page is not an input. On Android a swipe on the gesture bar sends `pointerdown`, `pointermove` and `pointercancel` to the page before the system takes the gesture. The bar lies under the layout viewport, so these events have the root element as their target.

A lost WebGL context stops the scene like a sleep. The browser gives the context back about one second after a loss, with an empty canvas. `world.renew()` then draws the room light again, because it lives only on the GPU, and draws one frame. So a sleeping, covered or paused scene gets its picture back and stays asleep.

## Considered options

- A wake at the return to the page (at the focus or at the show): rejected. A reader who only looks at another tab or app in between does not need the scene, and each wake costs the GPU.
- A touch press that counts only when no `pointercancel` follows: rejected. The `pointercancel` comes 18 to 240 ms after the press, so each wake by touch must wait for it.
- A wake or a frame at the show to refresh the picture: rejected. The compositor keeps the last WebGL frame under the veil, so the picture of a sleeping page does not change while it is hidden.

## Consequences

- `web/loss.js` holds the times of a loss. The first 1.5 seconds show no message, because a normal return takes about one second. The wait sentence follows, and after 8 seconds the end message. The time counts only on a visible page: Android can take the context of a hidden page and give it back at the return.
- A second loss within 60 seconds ends the scene until a new load, also when the context comes back. A scene that takes the GPU down at each frame would else go round in a circle, and Chrome blocks a site after repeated losses.
- The end message asks `refusal()` for the reason. A new load does not help a blocked site, so that message has no button and tells how to restart the browser.
- `.stage.lost` hides the canvas and the names with `visibility`, so the hidden shapes get no pointer events. The end message also hides the legend, which explains shapes that are not there, and turns off the buttons of the scene menu and of the hints, which need the scene.
- The first line of `poke()` returns for a mouse or pointer event (`instanceof MouseEvent`) whose target is `document.documentElement`. Do not test the target alone: a key event on the root is an input. The body fills the viewport in every layout, so no press on the page is lost.
- `focus()` in `idle.js` changes the end only while the scene is awake (`if (end > now)`), and a blur only moves the end earlier.
- `show(now, false)` stores in `wake` whether the scene is awake at the hide. `show(now, true)` sets a new end only when `wake` is true. An input on a hidden page sets `wake`, because a resize, a hash change or a theme change makes the hidden picture stale.
- `let end = Infinity` means "no end yet", and the start call `clock.focus(...)` sets the first end. A start value of 0 puts the page to sleep at once.
- The start call `clock.show(performance.now(), !document.hidden)` tells the clock that a page that opens hidden hid while awake. Without it, the first show finds the end in the past and shows the sleep sign at the first look.
- The idle sleep shows the sleep sign (`web/asleep.js`): a veil over the scene and one message in the middle of the scene as the top layer. A sleep under a cover shows no sign. A scene that stands, in a pause or at the end of its story, shows no sign either: there the sign would explain nothing, and its veil would darken a picture that the reader looks at. The message leaves out the band of an open tap card. The sleep closes the hover card (the `sleep` row in `overlays.js`) and the scene menu (`world.slept`).
- The names fade out with the veil, and `.labels { z-index: 0 }` keeps them under it: CSS2DRenderer sets an inline z-index on each label. `.veil` and `.sleep .chip` are `display: none` until `.on`, because a layer at `opacity: 0` changes composited pixels of the awake page.
