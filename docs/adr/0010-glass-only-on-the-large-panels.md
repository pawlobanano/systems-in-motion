# Glass only on the large panels

The real blur (`backdrop-filter`) is only on five surfaces: the step text panel (`.caption`), the lesson menu (`.outline-box`), the lesson sheet (`.course-card`), the sources view (`.proof-box`) and the gesture card (`.tour`). Every small panel is a solid surface: the labels, the top bar, the totals strip, the dock, the model badge, the legend, the fit button and the hover card. The scene menu is the one exception: it is glass that the page's own shader draws.

A blurred panel over the moving canvas costs GPU work in each frame. In a headless browser at 60 Hz, the small blurred panels cost about 10 of 42 points of GPU process time. The large text panel cost about 1 point. We compared three forms on a phone and chose this one.

## The scene menu

The scene menu stands over the moving scene, for a short time, and only on a request of the reader. Its pieces are glass: the scene bends at their rims and blurs in their middle, and the pieces flow together and apart. `web/glass.js` draws it in the three.js renderer of the page, after the composer, from a copy of the square of the last frame under the wheel. A small 2D canvas in the wheel takes the picture, so the glass also stands over the panels. `web/backdrop.js` paints those panels for it, because the scene has no picture of them.

- The closed wheel costs nothing: no glass code runs in a frame. The open wheel costs one framebuffer copy with mip levels and two draws of that square in each frame. In a headless browser this is about 0.4 to 1.2 ms of GPU process time in each frame. On a phone the page holds 60 frames per second with the menu open.
- A tone curve in the shader keeps the text at a contrast of 4.5:1 or more over each part of the scene.
- The strength of the motion and of the optics is in `web/force.js`, and `web/liquid.js` turns it into springs. The colours of each theme are in `web/glass.js`.
- The glass leaves out what goes away under the open menu: the hover card, the tap card and the sleep sign.
- With reduced motion the wheel fades in and out in its final shape. With reduced transparency the pieces are nearly solid; Safari does not know this setting. With more contrast they are solid and have a border in the text colour.

## The blur at the end of a story

At the end of a story a blur lies over the scene, behind the circle "Play again" ([ADR 0032](0032-a-story-plays-one-time.md)). The canvas under it stands still, so the browser computes the blur one time. Its arrival, its leave and a hand that turns, zooms or moves the scene under it cost work in each frame. The circle has a half-clear ground and a small blur of its own, so no name of a shape reads through its words.

## Considered options

- No blur anywhere: rejected. It saved the most GPU time, but the dark panels turned near-black.
- A smaller blur radius on every panel: rejected. The radius matters little: 4 px in place of 22 px saves about 2 points.
- `backdrop-filter` with an SVG displacement for the scene menu: rejected. Only Chromium bends the light, and Safari on the iPhone is a supported platform.
- Glass with thicker, bluer edges, a frosted form and a stronger form with more bend: rejected. We compared five live copies on a phone and chose this one.
- A library or a second WebGL context for the scene menu: rejected. A library needs maintenance, and a second context has no access to the scene picture without a copy through the CPU.

## Consequences

- A small panel gets no `backdrop-filter`.
- `--solid` and `--chip` in `web/style.css` lay a tint (`--glass` or `--label-bg`) over `var(--bg)`. The tint is the panel colour of the lesson (`web/hues.css`). The surface is opaque but keeps the colour of the glass.
- `--sheen` gives a solid panel a light top edge of 140 px.
- In the phone layout the step text panel, the lesson menu and the sources view are solid too (`web/compact.css`).
- A browser with no `backdrop-filter` gets solid surfaces in place of the five.
