# Changelog

What each version brings, the newest first. The numbers follow [Semantic Versioning](docs/publish.md#a-version).

## v1.4.3

2027-01-01

### What is new

- **The first page names its author,** with a link to their page. Nothing changes in the lessons.

### Commits

- feat(opening): name the author with a link [`b3d9845`](https://github.com/pawlobanano/systems-in-motion/commit/b3d98457564255035ed17c07975e54b8b17b0ad5)

All changes: [v1.4.2...v1.4.3](https://github.com/pawlobanano/systems-in-motion/compare/v1.4.2...v1.4.3)

## v1.4.2

2026-12-31

### What is new

- **When the page cannot start,** for example on a broken line, it shows the lessons with links to their pages of text. A search engine can read them too.
- **The row "New version of the course" is gone.** A new version comes by itself.

### Commits

- feat(offline): remove the update row [`4ba8a3f`](https://github.com/pawlobanano/systems-in-motion/commit/4ba8a3f137d6ce30209a6e17b0b41a37561e3615)
- fix(site): show the lessons when the start fails [`2a272f3`](https://github.com/pawlobanano/systems-in-motion/commit/2a272f33776a991a61c42149be76dc34a8bbaeac)

All changes: [v1.4.1...v1.4.2](https://github.com/pawlobanano/systems-in-motion/compare/v1.4.1...v1.4.2)

## v1.4.1

2026-12-31

### What is new

- **Nothing changes in the course.** The page has a line that proves its owner to Google Search Console.

### Commits

- fix(site): prove the owner to Search Console [`876ee96`](https://github.com/pawlobanano/systems-in-motion/commit/876ee9615d0ab937958b6ef0c137bba257ab00eb)

All changes: [v1.4.0...v1.4.1](https://github.com/pawlobanano/systems-in-motion/compare/v1.4.0...v1.4.1)

## v1.4.0

2026-12-31

### What is new

- **An installed course takes each new version by itself,** while you look at something else. You come back to the same step, the same second and the same line.
- **The chain beside a title** sends a link to the step, or to the lab with its present settings. The copy button for the text is now under the text.
- **"Share the course"** stands at the foot of the lesson list in the installed course.
- **The version** at the foot of the lesson list opens a card with what is new.

### Commits

- feat(share): send a step, a lab or the course [`04c94df`](https://github.com/pawlobanano/systems-in-motion/commit/04c94df9f2817b03b89a89d78db10ace5da08c6f)
- feat(menu): open what is new from the version [`d4719d8`](https://github.com/pawlobanano/systems-in-motion/commit/d4719d80193f4d6fdc3b5c989889c9036ee8cda4)
- feat(offline): change the version out of sight [`25c69c6`](https://github.com/pawlobanano/systems-in-motion/commit/25c69c6319b9b4dc27c1fefff1b3a098c1a8512d)
- fix(site): name no lessons in the description [`1e1e7ad`](https://github.com/pawlobanano/systems-in-motion/commit/1e1e7ad97dcd5c97dbb943c2afe2300fc1774cfb)

All changes: [v1.3.0...v1.4.0](https://github.com/pawlobanano/systems-in-motion/compare/v1.3.0...v1.4.0)

## v1.3.0

2026-12-31

### What is new

- **Each lesson is also a page of text,** with a picture of each step, in English and in Polish. You can read it, share it and find it with a search engine, for example [Circuit breaker](https://pawlobanano.github.io/systems-in-motion/circuit-breaker/).
- **A browser with no 3D** opens a list of the lessons, and each lesson works as text.
- **The installation window on Android** shows three lessons.
- **On a tall phone screen,** for example in the installed course, a pause shows the whole key point. The legend no longer lies on the text.
- **On a small tablet,** the reset button of a lab no longer lies on a setting.

### Commits

- fix(phone): show the whole key point on a pause [`5fb275c`](https://github.com/pawlobanano/systems-in-motion/commit/5fb275c055fe40987e1b3a265e2c7cc6a7ca0317)
- fix(lab): keep the reset button off the settings [`b68480c`](https://github.com/pawlobanano/systems-in-motion/commit/b68480c61044ecae79a0aea9f41620192fa8b8a7)
- feat(opening): show the lessons with no WebGL [`357862c`](https://github.com/pawlobanano/systems-in-motion/commit/357862cbba943528418153276a38da6282b867f4)
- feat(install): add two pictures of the course [`72179d7`](https://github.com/pawlobanano/systems-in-motion/commit/72179d7855aa3803629f23bed4397710efd7d03f)
- feat(site): add a page of text for each lesson [`dd14c21`](https://github.com/pawlobanano/systems-in-motion/commit/dd14c21d42d77bd49f4a77cff59ff04b98b7502c)

All changes: [v1.2.0...v1.3.0](https://github.com/pawlobanano/systems-in-motion/compare/v1.2.0...v1.3.0)

## v1.2.0

2026-12-31

### What is new

- **Install the course** from the lesson list: an icon of its own, and a window with no browser bars.
- **The installed course works offline.** Safari still needs the network.
- **A new version waits** in the lesson list until you load it.
- **The course has a new icon.**
- **On a phone,** the lesson list opens at your present step.

### Commits

- feat(install): install the course, use it offline [`d47f97f`](https://github.com/pawlobanano/systems-in-motion/commit/d47f97fe2359565e0d2f7842f9347eb49be3e8b2)
- fix(menu): keep the switch away from the keys [`6679576`](https://github.com/pawlobanano/systems-in-motion/commit/66795765473f46d88a4430b821248ebf889b0358)

All changes: [v1.1.0...v1.2.0](https://github.com/pawlobanano/systems-in-motion/compare/v1.1.0...v1.2.0)

## v1.1.0

2026-12-30

### What is new

- **With a mouse, the scene moves at the rate of your screen,** for example 144 frames a second at 144 Hz.
- **Drag with Shift,** or with the wheel of the mouse pressed, to move the scene over its floor.
- **Simpler graphics,** a switch beside the themes, takes work off a slow or warm device.
- **The button "Play again" stays** over the scene while you turn or zoom it.

### Commits

- feat(scene): draw at the rate of the screen [`0f4eac2`](https://github.com/pawlobanano/systems-in-motion/commit/0f4eac23d25f194a62d329ac505bd0b03295f22f)
- feat(scene): move the scene by a drag [`d6b7f3e`](https://github.com/pawlobanano/systems-in-motion/commit/d6b7f3ed8b9f6cb938bb7140ec618467db16832e)
- feat(scene): add a switch for simpler graphics [`3235fc2`](https://github.com/pawlobanano/systems-in-motion/commit/3235fc2e9b8fec8826b7a14e88d5ee3be6f3ddee)
- feat(scene): keep the circle while the scene turns [`9f42b82`](https://github.com/pawlobanano/systems-in-motion/commit/9f42b82bf8b29c69fe50c9ca26c3f5b1c86136b6)

All changes: [v1.0.0...v1.1.0](https://github.com/pawlobanano/systems-in-motion/compare/v1.0.0...v1.1.0)

## v1.0.0

2026-12-29

The first public version: five lessons, each one with a lab, in Polish and in English.
