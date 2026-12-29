# Each colour has one job

A reader learns what a colour means in the first scene and uses it in all others. So a colour that has a meaning stands nowhere as a decoration, and a thing that has no message has no strong colour. Then the few coloured things are easy to find.

| Colour | Its one job | Where |
|---|---|---|
| Blue and cyan | It travels, or it shows time that runs | A request, a message, a query card, the lamps of a service that light with them, the time bars and the clocks |
| Copper | It conducts | The wires, the contacts of the breaker and the lead that joins them |
| Red | Harm | A failure, a loss, a long wait, a cut wire |
| Amber | Refused, full, again, or still awaited | The signs `–` and `=`, a waiting request, a trial |
| Green | Healthy or done | The ring of health, the health check, the check mark |
| The colour of the lesson | "You are here" | The ground, the buttons, the focus ring, the underlines, the way of a thing under the hand ([ADR 0031](0031-each-lesson-has-its-own-colour.md)) |
| Warm white, `lamp` | A lamp with no message | The ring of the load balancer and of the clients, the arrows of the broker, the jaws that hold two rows, the lit back of a cache |
| Neutral | All the rest | The stone, the white shapes, the plates, the papers, the present part of the tape, the ring on a chosen shape, the bright floor of the guard |

Cardboard and the goods of a shop keep the colour of their material. The names of the shapes say what they are.

## Where the values are

- `web/kit.js`: `COLORS` for the state colours and the lamp, `LOOKS` for the materials and the signs of each theme.
- `web/hues.js`: the ground and the copper of the wires, for each lesson and theme.
- `web/desk-kit.js`: `PAINTS`, with the copper of the contacts.
- `web/marks.js`, `web/calls-marks.js`, `web/herd-marks.js`, `web/faces.js`: the cards and the plates.
- `web/style.css`: the same colours for the legend and the page.

`test/roles.test.mjs` reads all files. A new blue fails there until its job is in the list.

## The stone and the white

- A large area has little colour, and a small thing can have much. This is an old rule for [maps and charts](https://www.perceptualedge.com/articles/b-eye/choosing_colors.pdf). The stone, the plates and the papers have a chroma of 0.013 or less in OKLCH, with a cool hue of about 265 degrees. So they look like stone and not like blue paint.
- In the light theme the white of the shapes is a warm white, lighter than each page. The eye takes the lightest thing as white. In the dark theme this white glows at its edges, so the shapes there have a cool white that is a little darker.
- The key light is a little warm, and the light of the sky is a little cool. Both are weak colours, so the shade side of a white shape stays white.
- The light from below has a share of the colour of the ground, 25% of the pool in the dark theme and 50% of the floor in the light one. Only faces that look down take it, like a cup on a coloured table. `web/ground.js` sets it, so it changes together with the ground.

## The copper

The wires are the background of the scene. A reader sees them when the eye looks for them, and they never call.

- **Hue.** [Clean copper](https://google.github.io/filament/Filament.md.html) has a hue of 48 degrees. On the screen the wires have 46 to 55 degrees on all ten grounds.
- **Quiet by lightness and chroma.** A see-through wire takes the colour of its ground: red on rose and violet, yellow on post yellow. The renderer mixes in linear light, where a pale ground wins. So the wire of the light theme covers its ground, and its copper is pale. In the dark theme it covers 80 or 90% and is a little lighter than the ground of its lesson.
- **A tone for each ground.** A ground [pushes the colour of a small thing away from its own hue](https://doi.org/10.1167/15.13.17). One hex value looks like five different metals. So `wire` in `hues.js` has the tone and its cover for each ground. A swipe to another lesson blends it with the ground.
- **Thin.** The wire has a radius of 0.027. It has a lit side and a small highlight, so it looks like metal and not like a line on the floor.
- **A soft pulse.** Lighter copper runs along the wire, with a long tail and a short front, and shows the direction. The pulse changes the lightness by less than 0.1. A stronger one cuts the wire into pieces, and pieces mean a cut wire.
- **A cut wire is red and has dashes.** A whole wire never has dashes.
- **It lies on the floor and goes into its shapes.** A wire is a thing, so no end hangs in the air. All wires are 0.1 above the floor, and each port lies inside the foot of its shape. So an end is hidden from each side, at each spread and in a glide. `test/wires.test.mjs` looks at each end from eight sides.
- **A request rides on the wire.** The tail of a request lies under the wire, and the wire writes its depth. So neither the tail nor the grid of the floor cuts the copper into pieces.

## Contrast

- Words have 4.5 to 1, and signs and controls have 3 to 1, as [WCAG 2.2 asks](https://www.w3.org/WAI/WCAG22/Understanding/non-text-contrast.html).
- The wires are below that on purpose: 1.3 to 2 to 1. A wire is not the only source of its message. The names of the shapes, the places where they stand and the cards on their way tell who talks to whom, and the text says it.
- The amber signs and the light green of a check mark have less on a light ground. Their form carries them ([ADR 0031](0031-each-lesson-has-its-own-colour.md)).

## With a colour deficiency

Distances in OKLab, times 100, with the [model of Machado and others](https://doi.org/10.1109/TVCG.2009.113) at full strength. A thin mark is clear from about 10.

| Pair | Normal | Green deficiency | Red deficiency | What else tells them apart |
|---|---|---|---|---|
| Wire and amber | 12 to 21 | 11 to 22 | 14 to 21 | A dot, a sign |
| Wire and a cut wire | 27 to 30 | 22 to 26 | 19 to 34 | Dashes |
| Contact and red | 12 to 16 | 5 | 12 to 14 | A sign has a rim and a cross |
| Failure and health, light theme | 33 | 15 | 3 | A cross and a check mark |
| Query card and stone, dark theme | 9 | 6 | 5 | A bright edge and a white drawing |
| The two sides of a comparison, light theme | 32 | 27 | 28 | The side, and the name of the setting |

So no state depends on its colour alone ([1.4.1](https://www.w3.org/WAI/WCAG22/Understanding/use-of-color.html)).

## Considered options

- Warm slate for the shapes: rejected. It is rich in the dark theme and looks like cardboard on light yellow and rose. It also hides the copper.
- Almost pure grey with a warm trace: rejected. It turns olive on light violet, because the ground pushes the opposite colour into a grey.
- The colour of the lesson in the stone: rejected. It gives khaki, brown and mauve.
- A strong copper light on the load balancer and the broker: rejected. It looks like the amber of an overload, and copper then says two things.
- Copper that glows: rejected. A copper with a glow is an orange lamp.
- A thick copper wire with a white glint: rejected. It takes the eye from the cards.
- A wire that is mostly see-through: rejected. It loses its hue, as above.
- Wires above the floor with a small socket at each end: rejected. It adds small things to each scene, and a wire on the floor needs none.
- Cyan for the bright floor of the guard: rejected. The floor does not travel, and the cards that stand on it do.
- A lamp in the colour of the lesson: rejected. The white shapes lose their white.

## Consequences

- A new lesson brings a copper tone for its two grounds. Measure it on the pixels of a picture and not in the file: the film curve and the cover change it.
- A new shape uses `ceramic`, `slate`, `graphite`, `deck` and `edge` of `kit.js`. It needs a port inside its foot for each side where a wire can come.
- A light in a state colour needs a look with simpler graphics too. In the dark theme the film curve bleaches a strong light, and there no bloom gives the colour back ([ADR 0034](0034-the-reader-can-ask-for-simpler-graphics.md)).
- A lesson with a comparison brings `--rival`, the colour of the second side. It is the opposite of the colour of the lesson ([ADR 0028](0028-two-settings-share-one-second.md)).
- A change of a material, a light or a state colour changes the pictures that the site carries as files: `node tools/still.mjs` makes them again ([ADR 0026](0026-the-course-opens-with-a-story.md)).
