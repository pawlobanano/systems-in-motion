# Architecture

The course is a page of plain files. The browser does all the work: it computes the scenes, draws them and keeps the place of the reader. The server only sends files and, when it is the Go binary, checks quotes.

[modules.md](modules.md) lists the modules. The [ADRs](adr/README.md) give the reasons. This page tells how the parts work together.

```mermaid
flowchart LR
  lessons["lessons/*.js<br>text, scenes, sources"] --> app["app.js<br>the player"]
  words["words.js<br>text of the page"] --> app
  app --> text["text panel, bars, dialogs"]
  app -->|scene of the step| diorama["Diorama, three.js<br>shapes and wires"]
  diorama --> world["World, three.js<br>camera, light, frames"]
  diorama <-->|time, pose| run["Run, no three.js<br>rules of the scene"]
```

The player also reads the totals, the legend and the events from the diorama and writes them into the bars.

## The start of the page

The text must not wait for the 3D engine ([ADR 0024](adr/0024-the-text-comes-before-the-engine.md)). So the page has two parts: the modules that `app.js` imports, with no three.js, and the engine, which comes later with `import()`.

```mermaid
sequenceDiagram
  participant H as index.html
  participant A as app.js
  participant U as understudy
  participant E as engine
  H->>H: set theme, lesson colour and language, ask for the modules of the first view
  H->>A: start
  A->>A: load the lesson of the address
  A->>U: show the step
  U-->>A: totals, legend, tape, no picture
  Note over A: the reader reads and presses
  A->>E: import world, diorama, glass, double
  E-->>A: ready
  A->>E: show the present step, pause and lab values
  A->>A: load the other lessons and the model notes
```

- `engine.js` holds the pair `world` and `diorama`. First this pair is the understudy: it plays the same runs and draws nothing. Then the real pair takes its place. No other module sees the change.
- No state of the page is in the engine. So a press before the change is not lost.
- `lessons/heads.js` has the names of all lessons. The lists and the search work before a lesson file is there.
- After the first picture the page loads all lessons. From then on it needs no network.
- When a part does not load, or the browser has no WebGL, a message in its place says so. The text works without the scene, and the opening shows the lessons in words ([ADR 0026](adr/0026-the-course-opens-with-a-story.md)).

## The player

`app.js` makes all parts and gives each one what it needs, mostly as functions. It holds only which step shows. Each other state has one owner ([ADR 0015](adr/0015-small-modules-with-one-job.md)): `whereabouts.js` the place and the lab values, `settings.js` the language, the view, the theme and the graphics, `pause.js` the pause, `engine.js` the scene.

`render()` is the one way to a new step. It reads the address, then updates the bar, the text, the lab, the note and the scene in a fixed order.

## The scene and its loop

A step has a `scene`: shapes (`entities`), `links` between them, and what happens. It has no position and no colour.

The lesson gives the scene its ground ([ADR 0031](adr/0031-each-lesson-has-its-own-colour.md)). `colours.js` takes the ground from `hues.js` and gives it to the world. It also puts the name of the lesson on the page, and `hues.css` holds the colours for that name. `ground.js` draws the floor and blends it from one lesson to the next, together with the light that comes back from the floor and the tone of the copper wires. [ADR 0033](adr/0033-each-colour-has-one-job.md) tells which colour has which job.

```mermaid
flowchart TD
  scene["scene of a step"] --> layout["layout.js<br>place of each shape"]
  scene --> runs["runs.js<br>picks the run"]
  layout --> diorama["diorama.js"]
  runs --> run["run"]
  tick["world.js: one frame"] --> diorama
  diorama -->|"tick(seconds)"| run
  run -->|"pose(time)"| drawer["drawer<br>look.js and three more"]
  drawer --> picture["shapes, labels, signs"]
```

There are two kinds of run behind one seam ([ADR 0020](adr/0020-a-story-is-data-behind-the-traffic-seam.md)):

| Run | Used for | How it works |
|---|---|---|
| `Traffic` | Load balancing | Rates and queues. It counts step by step, and it can go on after a change of a setting. |
| `Story`, `Calls`, `Herds`, `Barriers` | The other lessons | Moments that are known before the first frame. They play one time ([ADR 0032](adr/0032-a-story-plays-one-time.md)). The time gives everything. |

A run of the second kind has three layers:

1. **Rules.** Settings in, all moments out: `outage.js`, `herd.js`, `barrier.js`. The moments of a `Story` stand in the lesson file.
2. **Pose.** What is true at a time, as ages and shares, with no place and no colour.
3. **Drawer.** `look.js`, `calls-look.js`, `herds-look.js` or `barriers-look.js`: the pose becomes places, faces and lights. The same pose gives the same picture.

So Node can test layers 1 and 2 at each moment, and a jump to any second is as good as playing up to it.

**Frames.** `World` draws only while something moves or a change asks for a frame ([ADR 0011](adr/0011-scene-draws-only-on-change.md)). `idle.js` stops the loop when nobody looks, and only an input starts it again ([ADR 0012](adr/0012-only-an-input-wakes-a-sleeping-scene.md)). With simpler graphics a frame has less work, and a fast screen gets fewer frames while nobody touches the scene ([ADR 0034](adr/0034-the-reader-can-ask-for-simpler-graphics.md)). The size of the free area, not of the window, sets the camera: `room.js` measures it.

## The time of a story

The time of a run is one number of seconds. `Reel` keeps it between 0 and the length of the story, and says when the story has ended. Play adds to it, and at the end `seek.js` stops the scene and `encore.js` offers one more play ([ADR 0032](adr/0032-a-story-plays-one-time.md)). A hand sets it. The totals, the cards, the wires and the pose follow, also backwards ([ADR 0022](adr/0022-the-reader-moves-the-time-of-a-story.md)).

```mermaid
flowchart LR
  tape["tape, buttons, keys"] --> seek["seek.js<br>glide, roll, ends"]
  line["line of the text"] --> seek
  thing["thing in the scene"] --> seek
  address["address with a moment"] --> timeline
  seek --> timeline["timeline.js"]
  timeline --> reel["Reel: the time"]
  reel --> pose["pose, totals, events"]
```

- `events.js` picks the events of the tape from the moments. When two stand too close, the more important one stays.
- `ruler.js` turns a time into a place on the tape and back. The tape, the finger and the signs in the text use this one scale.
- `moments.js` gives each event a name, for example `breaker-opens`. The lines of the text and the addresses use these names.
- A pull on a thing of the scene also moves the time. `trips.js` knows its way, and `follow.js` turns the finger into seconds ([ADR 0029](adr/0029-a-thing-of-the-scene-moves-the-time.md)).
- While a hand moves the time fast, `flicker.js` and `afterglow.js` limit the change of light in a frame. This prevents flashes.
- `Traffic` has no tape. It counts forward and cannot jump back.

## Labs and the comparison

A lab is a list of controls and a function from their values to a step ([ADR 0021](adr/0021-a-lab-is-a-function-from-choices-to-a-step.md)). So the text, the note, the cards and the scene of a lab need no code of their own. After a choice `Traffic` goes on with the new scene, and a story starts again.

The comparison shows two settings at the same second ([ADR 0028](adr/0028-two-settings-share-one-second.md)). `twin.js` is a second diorama that takes its time from the first one. `split.js` draws both into one picture, and the rod is the border. `pair.js` holds the rules with no page. It works only where a test of a lab names a `pair`, because both stories must have one length.

## The way of a visit

The hash of the address says where the reader is: `#/<lesson>/<step>`, `#/<lesson>/lab`, `#/start` or `#/end`. `place.js` reads and writes it.

- **Moments.** A query after the place names a second, the settings of the lab, the second setting of a comparison and the view. `link.js` owns this form. It is a promise ([ADR 0025](adr/0025-a-link-opens-a-moment.md)). When the reader goes on, `visits.js` puts the plain address back.
- **History.** Each step is an entry. An open layer (a list, a dialog, a note, the scene menu, the comparison) has an entry of its own, so Back closes it and the step stays. `back.js` keeps the entries and the open layers equal.
- **Memory.** `localStorage` keeps the last place, the opened steps and the settings, with the keys `sim:*`. Nothing leaves the browser. When the storage is not there, the page works and forgets.
- **First visit.** It gets the opening, a short story from the lesson on the outbox ([ADR 0026](adr/0026-the-course-opens-with-a-story.md)).

## Layers and hints

`overlays.js` is one table. It says which open layers close at an event, which ones refuse to open, and what `Esc` closes first. It asks each layer if it is open and keeps no copy of that state ([ADR 0005](adr/0005-overlay-stack-keeps-no-state.md)).

`tips.js` is the one queue of hints. A hint shows only when the reader can use it now, one at a time. When the reader has done the gesture once, the hint does not come back.

## The installed application

`manifest.webmanifest` makes the page an application that a browser can install. `install.js` keeps the event of the browser and says if the page can be installed now. The foot of the lesson list shows a link for it, and in Safari a card gives the steps by hand. `invite.js` tells when the one hint about it is due ([ADR 0035](adr/0035-the-lesson-list-offers-the-installation.md)). The application is the same page in its own window.

An installed course starts with no network ([ADR 0036](adr/0036-an-installed-course-keeps-a-snapshot.md)). `offline.js` starts the worker, and only for a course that is installed. `worker.js` keeps a snapshot of all files of one version.

```mermaid
sequenceDiagram
  participant P as page, offline.js
  participant W as worker.js
  participant N as host
  P->>W: start, only in an installed course
  W->>N: ask for each file of the list
  Note over W: all hashes fit, or the old snapshot stays
  P->>W: next start: page and modules
  W-->>P: answer from the snapshot
  W->>N: is there a new worker.js?
  Note over W: the new version fills its snapshot and waits
  W-->>P: a new version waits
  Note over P: out of sight for 3 seconds, or a press on the update row
  P->>W: take over
  W-->>P: the new version is active
  Note over P: one load at the address of what is on the screen
```

`comeback.js` keeps what the address does not hold, for example the place in the text, and says when the change must wait. `offers.js` says what the update row and the place of the install link show, and what a press on them does. The version in the foot of the list opens the card of `news-card.js` with the lines of `news.js`. `tools/site.mjs` writes the list of files at the publication, so the worker of the repository has an empty list and keeps nothing.

## Languages

Each text is there in Polish and in English: `words.js` for the page, `news.js` for the news card, `{ pl, en }` in the lessons. `local()` picks one. `tie.js` holds the rules for line breaks. A change of the language draws the text and the labels again, and the scene goes on. A new language needs a new key in each of these places, and `LANGS` follows from `words.js`. The script at the head of `index.html` has its own short list.

## Sources

Each claim has a `proof` in its lesson: a quote, its source and the paragraph that it supports. `refs.js` computes the numbers of the references ([ADR 0006](adr/0006-reference-numbers-computed-from-the-lesson.md)).

A page in the browser cannot read a page of another site. So the button that checks a quote needs the binary: `check.go` loads the source and looks for the quote, with spaces and markup removed. It loads only `https` addresses that stand in a lesson file, so it is no open proxy. On a static host the button is not there, and the date of the last check stays.

## The Go binary

One binary holds all files of `web/` with `go:embed` ([ADR 0001](adr/0001-one-offline-binary-no-build-step.md)). With `-dev` it reads them from disk.

```mermaid
flowchart LR
  browser -->|"/"| assets["assets.go"]
  browser -->|"POST /check"| check["check.go"]
  assets --> web["web/ in the binary or on disk"]
  check -->|https| source["page of a source"]
```

- `assets.go` puts a hash of the content into each address, also into the import map. So the browser keeps a file for a year and still gets each change at once.
- It sends text files with gzip, and the page itself always with a check for changes.
- It adds `<meta name="check">` to the page. The page shows the button for the source check only with this mark.

The binary listens on `127.0.0.1`. It has no accounts, no cookies, no database and no log of visits. It keeps the text of a loaded source page in memory for ten minutes, so a second check does not load it again.

## Publication as plain files

A static host gets the folder `web/`, under any path, because all addresses in it are relative. Two files differ: `tools/site.mjs` puts the list of files into `worker.js` and the links to the pages of text into `index.html`. It also adds these pages, one for each lesson and language ([ADR 0037](adr/0037-a-lesson-has-a-page-of-text.md)). The addresses have no hashes, so a new version comes when the cache of the host ends. [publish.md](publish.md) gives the steps.

## What is simple on purpose, and the limits

- **The scenes are models, not measurements.** Rates, times and sizes are chosen so that a person can see them. Each scene says what it leaves out ([ADR 0016](adr/0016-lesson-model-is-simplified-and-sourced.md)).
- **No framework, no types, no bundler.** The browser loads more than 200 small files. The preload lists make this fast enough. The price is that two lists in `index.html` must follow the imports, and a test compares them.
- **No tests with a browser in the repository.** Node tests the rules, the poses, the order of actions and the texts. It cannot see a colour, a shader or a layout, and it runs the worker only with a false browser around it. `tools/look.mjs` gives the pictures, and a person or an AI must look at them.
- **three.js is a copy.** Nothing updates it. The page does not break when a package goes away, and it gets no fixes either.
- **WebGL is needed for the scene.** Some graphics chips lose the context. `gpu.js` turns the shadows off on one family of them, and `loss.js` handles a loss. On a slow chip the reader can turn on simpler graphics ([ADR 0034](adr/0034-the-reader-can-ask-for-simpler-graphics.md)).
- **A phone in landscape gets only a message** to turn it ([ADR 0008](adr/0008-no-landscape-layout-on-phones.md)).
- **`app.js` is long.** It holds the order in which about fifty parts change. A split would move this order, not hide it.
