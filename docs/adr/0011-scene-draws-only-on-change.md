# The scene draws a frame only after a change

A WebGL canvas that draws each frame costs GPU work also when the picture does not change. A paused scene that drew each frame kept the GPU at 66%, because each frame differed (the clients bob, the LEDs flicker). With no draw while paused it fell to 1.9%. A canvas that is only cleared each frame still costs 11.7%.

So `web/loop.js` runs the three.js animation loop only while the world asks for frames. A change asks for a frame with `world.ask()`. After each frame `world.step()` stops the loop when nothing moves. A running scene always moves and draws each frame. A paused scene has no motion at all: the scene clock `diorama.time` stops, and the bob, the blink and the hot glow stop with it. It draws only after a change, such as a camera turn or a break. The loop also sleeps under a cover and in the idle sleep (ADR 0012). A cover is the full phone panel, a dialog that covers the scene or the turn message.

A running scene draws at the rate of the screen: 144 frames a second at 144 Hz. A slower rate looks like a stutter beside the pointer. There are two exceptions while nobody touches the scene: a device whose main pointer is a finger, and each device with simpler graphics (ADR 0034). There a frame that comes less than 10 ms after the last one is skipped. A phone gets warm in the hand and lives on its battery. A reader who asks for simpler graphics wants less work for the device. Under a hand and in a glide of the camera the scene has the full rate there too.

The full rate has a price. On an M3 Max at 120 Hz a running story loads the graphics chip about 1.5 times as much as at 60 frames a second, and a laptop on its battery pays it too. The reader can take this work away with simpler graphics (ADR 0034).

## Considered options

- Draw every frame, also while paused: rejected. A still lesson then costs the GPU as much as a running one.
- At most 60 frames a second as the rule for each screen: rejected. A rule of 10 ms gives 72 at 144 Hz and 80 at 240 Hz, and the scene looks slower than the rest of the screen.

## Consequences

- The motion test at the end of `world.step()` keeps the loop on while a part reports motion. The parts are the tickers, the camera drift, a held pointer, a camera or haze glide, a `drawn()` callback and the fit button off the fit. A motion that no part reports stops after one frame.
- `DRIFT = 1e-14`: the loop draws until the camera moves less than 1e-7 units in a frame. OrbitControls stops its change events at 1e-3 units, but its damping remainder still moves the grid lines by sub-pixels.
- The loop callback sets `this.last = performance.now()` at each start and stop, so the first frame after a quiet period gets no long step. `step()` clamps a negative step to 0.
- The OrbitControls `start` listener asks a frame before `orbit.start()`. OrbitControls applies some moves inside its own handler, so a wheel zoom or a press on a quiet loop must start frames.
- `poke()` asks no frame for `pointermove`: hover is DOM only. Every other input asks a frame as a guard against a missed source. `renderControls()` asks a frame after it sets `diorama.paused`, so a play starts a quiet loop.
- The server ring turns with `rotation.z += dt * 0.25` only while the scene runs. The form `time * 0.25` costs about 0.4 ms more CPU in each running frame.
- `sleep()` in `slumber.js` also stops the 200 ms timer of the live numbers. No timer runs while the scene sleeps.
- The open scene menu is a ticker. It reports motion while a spring moves, so an open menu at rest over a paused scene stops the loop. The functions in `world.after` draw over the finished frame, and only in a frame that the loop draws.
- `world.slept` runs when the loop goes to sleep, also under a cover. It clears the scene menu at once, because a closing menu gets no more frames.
