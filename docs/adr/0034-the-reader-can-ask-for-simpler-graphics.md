# The reader can ask for simpler graphics

The scene has shadows, a bloom and a tilt shift, and it draws at the rate of the screen (ADR 0011). A slow device then drops frames, and another one gets warm. So the page has one switch, "Simpler graphics". It takes the shadows, the bloom and the tilt shift away. While nobody touches the scene, a frame that comes less than 10 ms after the last one is skipped, on each device.

## The rules

- **Only the reader turns it on.** It is off at first. The page does not measure the device and does not suggest the switch.
- **The lesson says the same.** The size of the picture, its smooth edges and the framing stay. The shapes, the signs, the labels and the times stay too. The light theme keeps its contact prints. The dark theme has none, so its shapes have no shade on the floor.
- **A state keeps its colour.** The film curve bleaches a strong light. In the dark theme only the bloom around such a light shows its colour. So without the bloom the lights are weaker, and their colour is stronger. The rings and the lamps in a state colour have 0.4 of their light (`look.glow`), and the packets on the wires (`web/packets.js`) have a factor of 1. The cyan call lights of "Circuit breaker" keep their strength, because their shape and place say what they are. Else a healthy ring looks like a lamp with no message ([ADR 0033](0033-each-colour-has-one-job.md)). The ring of the clients is such a lamp. It has a factor of its own, `look.rim`, so it stays as it is. The light theme has no bloom and keeps its colours.
- **A hand has the full rate.** The rule of 10 ms does not act under a hand or in a glide of the camera. Else it gives 60 frames a second at 120 Hz and changes nothing at 60 Hz. So the page promises no number.
- **The device keeps the choice.** It is saved as `sim:graphics`, with the values `full` and `simple`. An address does not hold it (ADR 0025), because it belongs to the device and not to the moment.

## The place

The button of the top bar with the icon of the theme has the name "Appearance". The switch is the last row of its list, under the themes. Under 640 px that button is a row of the menu `[☰]`, and the switch is a row of its own below it. So a reader with a warm phone finds it with one tap, and it never shows two times.

A press is a plain cut, and the list stays open. In the dark theme the reader sees the change beside the list and can take it back with a second press. The light theme has no bloom and a weak shadow, so there the difference is small, and the hint of the switch says so. A paused scene draws the change at once and rests again.

## The shadow map stands still

`World.setTheme()` sets `shadowMap.autoUpdate` to false and the strength of the shadow to 0. Both belong together: with the first one alone, the last shadow stays on the floor while the shapes move.

`castShadow` and `shadowMap.enabled` stay as they are. A change of `castShadow` in a scene that runs makes three.js build other shaders for all lit materials. On a first visit that one frame took 0.6 to 1.0 s on an M3 Max. A phone can lose the WebGL context (ADR 0003). The frozen map needs no other shader, so the press that turns simpler graphics on takes a normal frame. It gives up about 0.2 ms of the 0.5 ms that the shadows cost.

## What it saves

Measured on an M3 Max in the first step of "The thundering herd problem". The page had 1512 × 860 px at a ratio of 2. A script gave headless Chrome a clock of 120 Hz.

| | Full look | Simpler graphics |
|---|---|---|
| Frames in a second | 120 | 60 |
| Load of the graphics chip | 75 to 78% | 26 to 31% |
| One frame | 5.6 ms | 1.9 ms |

In a full frame the bloom takes about 1.8 ms, the tilt shift 1.4 ms and the shadows about 0.5 ms. The percentage is a poor ruler, because the chip changes its clock. The time of a frame is the better one.

No weak machine and no phone was measured. So the page says that the switch can help, and no more.

## Considered options

- A page that finds a slow device by itself: rejected. The look then changes with no act of the reader, and a short load of another program can start it.
- A switch for each effect: rejected. The reader wants less load and does not know the effects.
- Half of the pixels: rejected. It saves about half as much as the three effects together, and the text on the shapes loses its sharp edge.
- 30 frames a second: rejected. The motion is what the reader looks at.
- A bloom at half size, to keep the glow: rejected. It costs almost as much as the full bloom.
- A cross-fade, as between the themes: rejected. It gives a slow device more work at that moment.
- A button of its own in the bar: rejected. Few readers need it, and the name of the lesson needs the room (ADR 0017).
- The scene menu: rejected. It holds acts that a reader repeats, and this choice is made one time.
- A name that promises to save energy: rejected. It does not say what changes in the picture. "Lighter graphics" is wrong too, because it reads as the light theme.

## Consequences

- A new pass or a new light must say what it does in both looks. `node tools/look.mjs --simple` shows the simple one.
- `setTheme()` in `web/world.js` applies the choice, because the bloom and the strength of the shadow belong to a theme too. A press goes the same way as a change of the theme, and both sides of a comparison change together.
- `World` reads the choice through the getter `prefs.simple()` and keeps no copy of its value. So a press before the engine is there counts too. A lost context keeps the `World`, so the scene comes back in the same look.
- A page that starts with simpler graphics has not drawn the three effects. The first press back to the full look builds their shaders in one frame. On an M3 Max that frame took about 30 ms when the machine knew the shaders, and 0.6 to 0.7 s when it did not. Each later press takes a normal frame.
- `web/afterglow.js` works in both looks. It prevents flashes and is no decoration.
- The pictures that the site carries as files show the full look (ADR 0026).
