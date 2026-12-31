# A narrow desktop window gets the phone layout

The page supports a desktop browser with a mouse, also in a narrow window, and phones: Chrome on Android and Safari on iOS. Tablets get no form of their own, because a tablet form is a large piece of work. A visitor with a tablet gets the phone layout with the card form, so no control leaves the screen. The wide layout needs 1040 px of width. Under that width the strip of totals goes under the text column, the top bar is cut and labels leave the window.

So a window with a fine pointer narrower than 1040 px gets the phone layout, in portrait and in landscape: the scene at the top, the step text in a panel at the bottom. The behaviour stays the behaviour of a mouse: the hover card, the scene menu by the right button or Q, the wheel zoom, the mouse words, and no touch zones. From 700 px, and in a landscape window, the panel is a card of 684 px in the middle, and the scene shows at its sides. At 700 px the card is as wide as the window less its margins, so the panel does not jump when the window gets narrower. The lines of the step text end at 560 px at every width, so a line has about 80 characters. The strip of totals is one row, and the lesson menu, the sources view and the proof view are a card of 520 px: a wider one only covers more of the scene. A coarse pointer gets the phone layout at every size, and a phone in landscape gets the turn message (ADR 0008).

## Considered options

- The wide layout made narrow in many width steps: rejected. It needs about eight steps of rules, and the text column still leaves too little room for the scene under 900 px.
- A least width of 1040 px with a sideways scroll: rejected. It fails WCAG 2.2 criterion 1.4.10 (Reflow), and with overlay scrollbars the reader does not see the controls out of the window.
- The wide layout on a tablet: rejected. The controls of the wide layout are for a mouse, and upright some of them leave the screen.

## Consequences

- The numbers of the layout are in one place: the media of the `compact.css` link in `web/index.html`. The scripts ask the layout from the page (`room.js` `frame()`), not from the window width.
- Inside `compact.css`, `(min-width: 700px) and (min-height: 501px), (pointer: fine) and (min-width: 700px), (pointer: fine) and (orientation: landscape)` holds the card form. A phone never gets it. From 700 to 799 px the settings of a lab have a row of their own under the buttons, as on a phone: in one row the last setting lies under the reset button. A window lower than 560 px keeps one row, because the scene needs the height.
- A drag of the window edge across 1040 px switches the panels in one frame. `world.resize()` keeps the scene in its place on the screen at every resize and then glides to the new fit in 0.5 s. With reduced motion a change of the window size goes to the new fit in one step. Both paths draw the new frame at once, so the scene does not go dark.
- A screen dialog in the card form covers the scene, so the scene sleeps while it is open, as in the phone layout.
- A laptop with a touch screen reports a fine pointer, so a narrow window on it gets the mouse form.
- The half stop of the text panel ends under a short text, so no empty band shows under the last line. `web/sheet.js` measures the text and lowers the stop. A text that is up to 24 px longer than the stop raises it, so the reader does not scroll for so little. A step change that changes the height moves the panel and the camera in one glide.
