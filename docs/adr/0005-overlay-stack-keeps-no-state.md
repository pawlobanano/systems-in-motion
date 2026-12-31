# The overlay stack keeps no open state

The overlay stack (`web/overlays.js`) holds the close rules, the refusals and the Escape order as one table of plain data. It does not record which overlay is open. It asks each overlay.

Each overlay keeps its own state:

- the tap card: the picked shape in `pin()`
- the hover card: the `hidden` attribute
- the model note: the `open` class on `#model`
- the bar menu and the option lists: `aria-expanded` on their buttons
- the lesson menu, the lesson sheet, the sources, the card of keys, the card of the news and the turn message: the `open` dialog
- the scene menu: its centre in `wheel()`
- the gesture card: its layer in the document
- the circle at the end of a story: a variable in `encore()`

Many closes go around the stack:

- the card ✕ and the empty-scene tap
- the hover card's pointer leave
- the bar menu's own buttons, choice, outside tap, focus leave and new window width
- the dialogs' own Escape, close button, row choice and hash change
- the scene menu's own choice, Escape, Tab, a second Q and window blur
- the tour's own buttons and keys
- the turn message when the phone is upright again
- the circle's own press, a short press beside it, a move of the time, a comparison, a focus in the scene, a scene that gets too low, and Escape

The stack calls on each overlay only the methods that its rows use:

- `close()` for the close rules
- `escape()` for the Escape order, true when it closed something
- `opened()` for the refusals
- `covers()` for `covered()`

`open(name)` returns false when the table refuses `name`. Else it runs the close rule, and the caller then opens the overlay. `event(name)` runs the close rule of a page event, for example a step change or the sleep sign. The bar menu and the option lists are one overlay, `tray`, with two levels. Escape closes one level at a time. A press inside the menu closes no level before the click, because the rows would move under the finger. They open from their own buttons and tell the stack through the `opened` callback after they open.

## Considered options

- A stack that pushes and pops overlays: rejected. Every direct close would have to report back, and one missed report leaves the stack wrong about what is on screen.

## Consequences

- The card of the news opens over the lesson list and closes nothing. When the reader closes it, the list and the focus are where they were.
- `change` is no overlay. Its row of refusals says what a new version waits for ([ADR 0036](0036-an-installed-course-keeps-a-snapshot.md)). The circle at the end of a story is not in it, because the load gives the end back.
- Rows that close nothing (a view change and a language change) stay in the table. So each asymmetry is visible and changes in one place.
- Escape takes the circle of the end away and then goes on through the Escape order, so it does both.
- Escape closes the model note when it stands over the page. It does not close the note that shares the left column of the wide layout, because that note is a panel and covers nothing.
- The model note covers the scene when no more than its margin of the scene shows. The scene then sleeps, as under a dialog. The replay and the pause still work: they set what the scene does when it shows again.
- The model note closes when the text panel rises, because the reader then asks for the text. The note stays open on a step change and shows the note of the new step from its start.
- A dialog takes its place again after each resize and stays open with the typed text. Only the `form` row closes it, when the page goes to the other layout.
- The tour is open while its layer is in the document, also through its 400 ms fade. The refusals of the lesson menu and the sources depend on that, and the page keys stay quiet for the same time.
- The module imports nothing, so Node tests the table with stub overlays (`node --test "test/*.test.mjs"`).
