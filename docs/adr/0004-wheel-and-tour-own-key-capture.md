# The wheel and the tour keep their own key capture

The overlay stack (`web/overlays.js`) holds the close rules of the overlays, the Escape order and the open refusals. The scene menu (the wheel) and the gesture card have rows in its table, but the stack does not handle their keys. Each keeps its own window capture key listener. The wheel registers its listener when the page starts, and it stops every key while it is open. Its listener does nothing while the table refuses the wheel. The tour registers its listener each time it shows, so after the wheel.

## Considered options

- The stack also owns the keys of the wheel and the tour: rejected. It changes the listener order that both depend on, and the wheel must stop every key while it is open.

## Consequences

- The open wheel has its own keys: the arrows move the aim, Enter and Space run the aimed option, and Escape and Tab close it. A held Enter or Space runs an option once.
- When the reader opens the wheel with a key, the focus goes to its menu, so a screen reader names the menu and the aimed option. The focus goes back when the wheel closes. A mouse or a finger moves no focus.
- `wheel()` creates its ghost click guard before its own key listener. So the guard sees every key, also a key that the open wheel stops.
- While the tour is open, the page keys do nothing, because the card covers the page. Enter and Space press the focused button of the card.
