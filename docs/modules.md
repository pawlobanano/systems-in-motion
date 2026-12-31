# Modules

Each module of `web/` has one job ([ADR 0015](adr/0015-small-modules-with-one-job.md)). This map gives the job, what the module gives, who uses it, and which test reads it. [architecture.md](architecture.md) tells how the parts work together. [GLOSSARY.md](../GLOSSARY.md) explains the words.

- A person writes the first two columns. `node tools/map.mjs` writes the other three from the code. `test/map.test.mjs` fails when a module is missing here, when a row names a module that is gone, or when a column is old.
- `app.js` uses most modules, and no module uses `app.js`.
- More than six names in a cell become a number. `grep -l '/lines.js"' web/*.js` gives the full list.
- An empty test cell means that no test reads the module directly. The tests of the modules that use it run it, or only a picture shows it ([look](../AGENTS.md#see-a-scene)).

## Other files

| File | Job |
|---|---|
| `main.go`, `assets.go`, `check.go` | The server. [architecture.md](architecture.md#the-go-binary) tells what it does. |
| `web/index.html` | The page: its layout, the import map, the lists of modules to load early, the first theme and language, and what a link to the page shows. When the page cannot start, it says so. |
| `web/hues.css` | The colours of each lesson on the page, in both themes, and their change ([ADR 0031](adr/0031-each-lesson-has-its-own-colour.md)). |
| `web/style.css` | The look of the page in both themes, with the variables of the state colours. |
| `web/compact.css` | The phone layout: the heights of the text panel, the short labels, the facts card and the turn message. |
| `web/wide.css` | The large monitor: from 1680 px the text, the panels, the labels and the bars grow with one number, `--k`. The scripts measure only boxes with no `zoom`, because browsers count a zoomed box in different ways. |
| `web/low.css` | The low layout: a plain page that scrolls, for a window of 480 px or less. |
| `web/touch.css` | The touch rules: 44 px touch zones in the phone layout, no hover and no key hints. |
| `web/course.css` | The lesson sheet. |
| `web/first.css` | The opening, the last page, the links of the way on and the look of a hint. |
| `web/install.css` | The link in the foot, the update row, the install card and the news card. |
| `web/lines.css`, `web/pin.css`, `web/hold.css`, `web/compare.css`, `web/press.css`, `web/ending.css`, `web/encore.css` | The look of the modules with these names: the lines, the facts card, the ring on a thing, the comparison, the press, the main button at the end of a story, and the circle with its blur. |
| `web/still-*.webp` | The first frame of the opening, out of focus. It stands in the place of the scene until the engine is in. |
| `web/preview.jpg`, `web/favicon.svg` | The picture of a link to the page, 1200 x 630, and the icon. |
| `web/manifest.webmanifest` | The application that a browser can install: its name, its address, its colours, its icons and the pictures of the installation window ([ADR 0035](adr/0035-the-lesson-list-offers-the-installation.md)). |
| `web/icon-*.png`, `web/screen-*.jpg` | The icons of the application and the pictures of its installation window. `docs/media/icon.svg` is the source of the icons. |
| `web/.nojekyll` | An empty file. With it GitHub Pages sends the files as they are. |
| `web/fonts/`, `web/libs/` | Work of other people, as published. [CREDITS.md](../CREDITS.md) gives the versions and the licences. |
| `docs/pictures/` | The pictures of the pages of text: a wide and a narrow one for each step and one for the preview of a link, in each language ([ADR 0037](adr/0037-a-lesson-has-a-page-of-text.md)). |
| `test/*.test.mjs` | The Node tests. The other files of `test/` are their helpers: `page.mjs` runs the whole page with a false document, `three.mjs` finds three.js for Node, `lessons.mjs` loads all lessons, `colour.mjs` measures colours, `rules.mjs` holds the rules of each story, and the `*-rival.mjs` files are second models of the labs that check the first ones. |
| `tools/` | `look.mjs` takes pictures, with `shots.mjs`, `serve.mjs` and `chrome.mjs`. `still.mjs` makes the pictures of the scene that the site carries as files, and `pictures.mjs` those of the pages of text, both with `studio.mjs`. `site.mjs` makes the commit that goes out, with `pages.mjs` and `page.css` for the pages of text and `leaving.js` for a version with no worker, and `icon.mjs` the icons of the application. `map.mjs` writes the columns of this map. |

## The page

The player and the parts that start it.

| Module | Job | Gives | Used by | Test |
|---|---|---|---|---|
| `app.js` | The player: it puts all other parts together in a fixed order, starts the page, and changes the step. |  | `index.html` | 33 tests |
| `ahead.js` | Asks for the lesson of the address while the rest of the page loads. |  | `index.html` |  |
| `bring.js` | Follows work that the reader waits for, a lesson that loads or the search for a new version: it comes, it shows, or it fails. | `bring` | `app.js` | `bring.test.mjs` |
| `engine.js` | The world and the diorama of the page: the understudy first, then the real ones. A press that needs the scene waits here until it comes. Also puts the scene at rest at once. | `build` | `app.js` |  |
| `understudy.js` | Stands in for the scene while the engine loads: the totals, the legend and the tape of the step, with no picture. The scene menu waits for its glass. | `understudy`, `shade` | `app.js`, `engine.js` | `understudy.test.mjs` |
| `front.js` | The page with no panels, for the opening and the last page: its words, buttons, keys and free area. | `front` | `app.js` |  |
| `catalog.js` | The course in words, for the opening with no scene: each lesson with its summary, and a note about the scene. | `catalog` | `front.js` |  |
| `opening.js` | Joins the rules of the opening with the clock of the scene. | `opening` | `app.js` |  |
| `tale.js` | The rules of the opening: its seconds, the slow stop, the lean of the handle and the answer of the reader. | 7 names | `opening.js` | `tale.test.mjs` |
| `fade.js` | Melts one picture of the scene into the next one. A change of the camera, or another act of the reader, takes the old picture away sooner. | `clear`, `fade` | `app.js`, `diorama.js` | `fade.test.mjs` |
| `sight.js` | Tells when the camera of the scene or the rod of a comparison moves. | `sighted` | `fade.js` |  |
| `dissolve.js` | Fades the whole page from one theme into the other. With reduced motion, or in a browser with no view transition, the change comes at once. | `dissolve` | `app.js`, `switches.js` |  |
| `standstill.js` | The message over a scene that does not run: it loads, it sleeps, it is lost, or the lesson of the address does not load. | `standstill` | `app.js` |  |
| `notice.js` | Builds the message card for a scene or a page that does not run: a title, one text and a button where a new load helps. | `notice` | `model-note.js`, `standstill.js` |  |
| `form.js` | A change of the window: the turn message, a new size, and the change between the phone layout and the wide layout. | `form` | `app.js` |  |
| `upright.js` | Shows the turn message while a phone is in landscape. When the phone is upright, it keeps the cover until the page under it is ready, then closes it. | `upright` | `form.js` | `upright.test.mjs` |
| `room.js` | The page form and the space around the scene: the free area, the camera areas, the bar places, the middle of the scene, the place of the "Fit" button and the large scene. | `room` | `app.js` | `room.test.mjs` |

## Place, history and links

Where the reader is, and how an address says it.

| Module | Job | Gives | Used by | Test |
|---|---|---|---|---|
| `place.js` | The URL hash format, the line of all steps, labs and the last page, the start values of a lab and the scenes that one press reaches. | 10 names | 14 modules | 34 tests |
| `whereabouts.js` | Where the reader is: the step of the address, the values of each lab, the places before and after, and the place to come back to. | `whereabouts` | `ahead.js`, `app.js` | `whereabouts.test.mjs` |
| `trail.js` | The last place of the reader, for the next visit, and the steps that the reader opened. | `trail` | `whereabouts.js` | `trail.test.mjs` |
| `link.js` | Writes and reads the address of a step, a lab or a moment, and takes only settings that the lab knows. | `address`, `settings`, `opened` | `visits.js`, `whereabouts.js` | `link.test.mjs` |
| `moments.js` | The names of the moments: from an event to its name, from a name to its time, and which line is on. | `names`, `find`, `tell`, `moments`, `lit` | `lines.js`, `visits.js` | `moments.test.mjs` |
| `visits.js` | Opens the moment of an address, keeps its second setting until the scene is there, and puts the plain address back when the reader goes on, also in the entry under a layer. It also gives the addresses that go out. | `visits` | `app.js` | `visit.test.mjs` |
| `comeback.js` | What a change to a new version gives back: it writes the place of the reader down, puts it back after the load, and says when the change must wait. | `comeback` | `app.js` | `record.test.mjs` |
| `share.js` | The chain: it shares or copies an address, or shows it in a field when the browser refuses. It also passes the course on. | `course`, `pass`, `chain`, `share` | `app.js`, `caption.js`, `front.js`, `offers.js` |  |
| `back.js` | Back and the open layers: an open list, sources view, card of keys, gesture card, model note, settings tray, scene menu or comparison, and a text panel that covers the scene, has its own entry in the history, so Back closes it and keeps the step. | `travel`, `layer`, `layered`, `watch` | 10 modules | `back.test.mjs`, `modal.test.mjs`, `tour.test.mjs`, `tray.test.mjs`, `visit.test.mjs` |
| `onward.js` | The links of the way on at the end of the text. | `ahead`, `ways` | `caption.js`, `reading.js` | `onward.test.mjs` |
| `prefs.js` | The storage of the browser, and the rules of the theme and of the live numbers. | `recall`, `load`, `save`, `shows`, `flip`, `scheme` | `app.js`, `buzz.js`, `comeback.js`, `letters.js`, `settings.js`, `trail.js` | `prefs.test.mjs` |

## Text of a step

The panel with the text, the lines that lead to a moment, the push to the next page and the sources.

| Module | Job | Gives | Used by | Test |
|---|---|---|---|---|
| `reading.js` | Writes the text of the present step and of the next page, and only when its words change. | `reading` | `app.js` |  |
| `caption.js` | Builds the step text panel. | `page`, `caption`, `farewell`, `crowd` | `app.js`, `reading.js` | `caption.test.mjs`, `copy.test.mjs`, `lab.test.mjs` |
| `leads.js` | Joins the lines, the named shapes and the ring with the scene: a press goes to its moment, brings the scene into view and keeps the line in sight. | `leads` | `app.js` | `leads.test.mjs` |
| `lines.js` | Turns each line of "Watch for" that has a moment into a button, and lights the line whose moment is on. | `lines` | `leads.js` | `lines.test.mjs` |
| `mentions.js` | Finds the first mention of each shape in the paragraphs and makes it a button that shows its ring. | `called`, `mentions`, `wordRings` | `leads.js` | `rings.test.mjs` |
| `rings.js` | One ring for all who ask for it: the open card, the mouse, a pressed name, a held line, a link, the thing under the hand. The first of them wins. | `rings`, `point` | `app.js`, `lines.js`, `mentions.js` | `hold.test.mjs`, `rings.test.mjs` |
| `sheet.js` | The phone text panel: heights, taps and drags. | `heights`, `Sheet` | `app.js` | `seek.test.mjs`, `sheet.test.mjs` |
| `fall.js` | The curve of the text panel that starts with the speed of the finger. | `fall` | `sheet.js` | `push.test.mjs` |
| `pager.js` | A push of the text to the side: the finger, the two pages of text, the release and the nod. | `pager` | `leaf.js` | `pager.test.mjs` |
| `pad.js` | Two fingers on a trackpad over the text: it reads the wheel events and gives them to the push. | `pad` | `pager.js` |  |
| `push.js` | The numbers of a push and of a pull: the edge of the screen, the release, the rubber and the turn aside. | `EDGE`, `stretched`, `free`, `lands`, `aside`, `rises` | `course.js`, `pager.js`, `sag.js` | `push.test.mjs` |
| `leaf.js` | The next page of text beside the present one, and what the page changes while the push goes on. | `leaf` | `app.js` | `leaf.test.mjs` |
| `model-note.js` | The model note with the panel: the panel goes down for an open note, and comes back to its height and its line. | `modelNote` | `app.js` |  |
| `note.js` | The "Simplified model" chip and note. It draws the groups of facts and the links that the lesson gives for each step and for the lab. | `note` | `model-note.js` | `note.test.mjs` |
| `field.js` | The open model note over the page: how it grows out of the chip, its height, the focus, the back button of the phone, and when it covers the scene. | `grown`, `covers`, `field` | `model-note.js`, `room.js` | `field.test.mjs` |
| `citations.js` | What the sources view shows for a step. | `citations` | `layers.js` | `citations.test.mjs` |
| `refs.js` | Computes the reference numbers and the markers. | `TAKEAWAY`, `refs`, `label`, `markers` | `caption.js`, `citations.js` | `caption.test.mjs`, `refs.test.mjs` |
| `proof.js` | The sources view. | `quoteLink`, `proof` | `layers.js` | `start.test.mjs` |
| `check.js` | Asks `/check` for the "Check now" button. | `check` | `layers.js` |  |
| `copy.js` | The copy icon beside a quote, the copy row under the text of a step, and the plain text that they copy. The chain uses it too. | `plain`, `cite`, `write`, `worded`, `copier` | `caption.js`, `proof.js`, `share.js` | `copy.test.mjs` |

## Settings, words and numbers

| Module | Job | Gives | Used by | Test |
|---|---|---|---|---|
| `settings.js` | What the reader set: language, view, theme, graphics, live numbers and labels, with the words that follow from them. | `LANGS`, `settings` | `app.js`, `switches.js` | `settings.test.mjs` |
| `switches.js` | The three choices of the bar for view, language and appearance, the switch of simpler graphics, the row of the vibration, and what each one changes. | `switches` | `app.js` |  |
| `words.js` | The UI text in Polish and English, and the number and plural formats. | `UI`, `NUMBERS`, `PLURALS`, `DATES`, `MONTHS` | 10 modules | 39 tests |
| `hues.js` | The ground of each lesson in the scene, for both themes: page colour, floor, grid with print or pool of light, and the copper of the wires. `hues.css` holds the colours of the page. | `HUES` | `app.js`, `colours.js` | `film.test.mjs`, `ground.test.mjs`, `hues.test.mjs`, `roles.test.mjs` |
| `colours.js` | Puts the theme and the colour of a lesson on the page, on the text panel and on the scene. | `colours` | `app.js` |  |
| `emblem.js` | The emblem of each lesson: a drawing on a tile in the colour of the lesson for the bar, the lists and the way on. | `EMBLEMS`, `emblem` | `catalog.js`, `course.js`, `onward.js`, `outline.js`, `top.js` | `hues.test.mjs` |
| `tie.js` | The line-break rules: it ties a one-letter Polish word to the next word and a number to its unit of time, and finds hyphen names. | `tie`, `runs`, `cut` | `caption.js`, `lines.js`, `settings.js` | `facts.test.mjs`, `front.test.mjs`, `menu.test.mjs`, `note.test.mjs`, `tie.test.mjs` |
| `letters.js` | The switch of the shortcuts of one character: while it is off, no key listener of the page gets them. | `muted`, `lettersOn`, `letters` | `app.js`, `keys.js` | `letters.test.mjs` |
| `numbers.js` | Says when the totals, the legend and the live labels are written, and from which side of a comparison. | `numbers` | `app.js` |  |
| `live.js` | Writes the live numbers into the strip, the legend, the labels and the hover card. In a lesson the legend keeps the width of the longest words of all steps. In a lab it keeps the room of each set of keys. | 7 names | `app.js`, `cards.js`, `numbers.js`, `voice.js` | `app.test.mjs`, `live.test.mjs` |
| `facts.js` | What the live numbers mean for each shape, for the labels and the cards. The lesson names the rows of each card and the hand of a shape in a lab. | `tag`, `entity` | `cards.js`, `live.js` | `facts.test.mjs`, `lab.test.mjs` |
| `voice.js` | What a screen reader says after an action: the new step, the result of a lab choice, the new state of a server. It never says a running total. | `say`, `arrival`, `sums`, `outcome` | `app.js`, `cards.js`, `front.js`, `lab.js` | `voice.test.mjs` |

## Time of a story

The tape and all the ways to move the time.

| Module | Job | Gives | Used by | Test |
|---|---|---|---|---|
| `timeline.js` | The time of the scene for the tape, for the lines and for a link. In a comparison the tape has the events of both sides. It also opens and closes the drawer. | `timeline` | `app.js` | `timeline.test.mjs` |
| `events.js` | Picks the events of a story, of the calls, of a herd or of a barrier from its moments, and says which event a time shows, which one comes before or after it, and where the tape ends. | 7 names | 8 modules | `events.test.mjs`, `pair.test.mjs`, `swipe.test.mjs` |
| `ruler.js` | Turns a time into a place on the tape and back, with a smallest width for each part. | `inside`, `ruler` | `leads.js`, `moments.js`, `seek.js`, `sweep.js`, `swipe.js` | 10 tests |
| `seek.js` | Moves the time of a story for the reader: the glide or the roll to the goal, the stop while a finger is down, the state after it, the stop at the end and the way back for one more play. | `seek` | `app.js` |  |
| `pause.js` | Why the scene stands: a pause by the reader, a still picture, a moved time, the end of a story, or a hand on the time. It also says what the main button does next. | `press`, `pause` | `app.js`, `dock.js`, `scene-menu.js` | `guide.test.mjs`, `menu.test.mjs`, `pause.test.mjs` |
| `drawer.js` | The drawer above the bottom bar: it connects the tape, its reader and the line above it, and holds the buttons for the event before and after, the speed, and its badge on the pause button. | `drawer` | `app.js` | `drawer.test.mjs`, `seek.test.mjs` |
| `tape.js` | The picture of the tape: one part for each event, the lines under them and the handle. It reads no finger. | `tape` | `drawer.js` |  |
| `ending.js` | The main button at the end of a story: it grows over the room of the replay button and says what it does. | `ending` | `app.js` | `ending.test.mjs` |
| `encore.js` | The circle over the scene after a play, with the blur behind it: when it comes, where it stands, and what takes it away. | `encore` | `app.js` | `encore.test.mjs` |
| `range.js` | The hidden slider of the tape, for the keys and a screen reader. | `range` | `tape.js` |  |
| `count.js` | The line above the tape: the number and the name of the present event, or of the one under the mouse, and the place of the link. | `count` | `drawer.js` |  |
| `sweep.js` | The one reader of a finger and a mouse on the tape: a press beside the handle, a pull of it, a tap, and a swipe up that gives the old place back. | `sweep` | `drawer.js` |  |
| `swipe.js` | Two fingers on a trackpad: it reads the wheel events, tells the hand from the inertia, moves the handle and ends on an event that is near. | `fading`, `fingers`, `swipe` | `drawer.js`, `pad.js`, `seek.js` | `swipe.test.mjs` |
| `roll.js` | The speed of a finger, and the roll of the time after the release of a thing of the scene. | `track`, `landing`, `fling` | 8 modules | `roll.test.mjs` |
| `flicker.js` | The guard against flashes: from the speed at which a hand moves the time, it gives the most light that a point may change in a frame. There is no limit in play, at a slow hand and at rest. | `softness`, `flicker` | `world.js` | `flicker.test.mjs` |
| `latch.js` | Tells when a finger passes the line where a release chooses another place, with 8 px of slack on the way back. | `latch` | `course.js`, `pager.js`, `sheet.js` | `latch.test.mjs` |
| `cue.js` | The cue: the hint after a red event that says what a pause gives. | `cue` | `app.js` | `cue.test.mjs` |

## Things under the hand

A pull on a thing of the scene moves the time (ADR 0029).

| Module | Job | Gives | Used by | Test |
|---|---|---|---|---|
| `hold.js` | The ring on a thing: a finger, a mouse or the keys pull it, and the time follows. | `hold` | `app.js` | `hold.test.mjs` |
| `things.js` | Tells where each message, order or parcel of a story is at a time, from the same code that draws them. | `things` | `diorama.js` | `follow.test.mjs`, `trips.test.mjs` |
| `trips.js` | Cuts these places into trips with legs and waits. | `trips` | `onscreen.js` | `follow.test.mjs`, `trips.test.mjs` |
| `follow.js` | The maths of a finger that pulls a thing along its trip: the place under the finger, the wait and the turn of the time. | `rail`, `follower` | `hold.js`, `onscreen.js` | `follow.test.mjs` |
| `onscreen.js` | The trips of one scene on the screen, and the things that the reader can hold at a time. | `onscreen` | `hold.js` |  |
| `route.js` | Draws the line of the route, its waits, its arrows and the numbers of the passes. | `thin`, `aside`, `curve`, `beyond`, `route` | `hold.js` | `route.test.mjs` |
| `nook.js` | Finds a free place for the hint beside a thing. | `nook` | `hold.js` | `nook.test.mjs` |

## Runs: the rules of a scene

No module here loads three.js, so Node tests each rule and each moment. A run gives totals, a legend, facts and, with a story, events and a pose.

| Module | Job | Gives | Used by | Test |
|---|---|---|---|---|
| `runs.js` | Says which player runs a scene: the traffic, the story, the calls, the herds or the barriers. | `runOf` | `diorama.js`, `understudy.js` | 9 tests |
| `traffic.js` | The simplified traffic model: arrivals, round robin or least connections, queues, a slow server, service, health checks (one server at a time) and the server that breaks in a loop. | `MODEL`, `waiting`, `Traffic` | `cards.js`, `queue.js`, `runs.js`, `lessons/load-balancing-notes.js`, `lessons/load-balancing.js` | `diorama.test.mjs`, `facts.test.mjs`, `seek.test.mjs`, `slow.test.mjs`, `traffic.test.mjs`, `words.test.mjs` |
| `story.js` | Plays the fixed moments of a scene with a `story`: the jump to a time, the totals, the broken shapes, what the relay asks for and the pose. | `Story` | `runs.js` | 9 tests |
| `reel.js` | The time of a story: its pace, its end, the opening still picture and the jump. `Story` and `Replay` extend it. | `Reel` | `replay.js`, `story.js` |  |
| `replay.js` | What each player of a computed story does: the pose of a frame, the totals, the legend and the events. `Calls`, `Herds` and `Barriers` extend it. | `Replay` | `barriers.js`, `calls.js`, `herds.js` |  |
| `agenda.js` | The list of planned moments, which runs them in the order of their times, and the small maths of times that the rules and the poses share. | `at`, `within`, `share`, `agenda` | 11 modules | `bays.test.mjs`, `herd.test.mjs` |
| `bays.js` | The places of a database, the line in front of them, and who goes in when. The herd and the barrier use it. | `bays` | `barrier.js`, `herd.js` | `bays.test.mjs` |
| `legs.js` | What the poses of the herd and of the barrier share: the leg of a thing at a time, its place in the row, and how far its podium is. | `ALONE`, `legs`, `legAt`, `stay` | `barrier-moment.js`, `herd-moment.js` |  |
| `outage.js` | The rules of a scene with calls: places, timeout, breaker, pause and trial. Settings in, all moments out. | `MODEL`, `outage` | `calls.js` | 7 tests |
| `moment.js` | What a scene with calls shows at one time: the pose. | `poseAt` | `calls.js` | `outage.test.mjs` |
| `calls.js` | Plays one outage behind the seam of the traffic: the totals, the events, the cards and the wires. | `settings`, `Calls` | `runs.js` | 8 tests |
| `herd.js` | The rules of a scene with a herd: the expiry, who asks, who waits where, the two places, the restarts and the seeded waits. Settings in, all moments out. | `MODEL`, `SLOTS`, `dice`, `herd` | `herds.js` | `herd.test.mjs`, `herds-look.test.mjs`, `herds.test.mjs`, `lab.test.mjs`, `pair.test.mjs` |
| `herd-moment.js` | What a scene with a herd shows at one time: the pose. | `CROSS`, `poseAt` | `herds-look.js`, `herds.js` | `herds.test.mjs` |
| `herds.js` | Plays one herd behind the seam of the traffic: the totals, the events, the cards and the wires. | `settings`, `Herds` | `runs.js` | `herd.test.mjs`, `herds-look.test.mjs`, `herds.test.mjs`, `lab.test.mjs`, `moments.test.mjs`, `pair.test.mjs` |
| `barrier.js` | The rules of a scene with a barrier: the message, the wave, the guard with its groups, the cache with its keys, and the faults. Settings in, all moments out. | `MODEL`, `GOOD`, `barrier` | `barrier-moment.js`, `barriers.js` | `barrier.test.mjs`, `barriers.test.mjs` |
| `barrier-moment.js` | What a scene with a barrier shows at one time: the pose. | `LIFT`, `present`, `poseAt` | `barriers.js` | `barriers.test.mjs` |
| `barriers.js` | Plays one barrier behind the seam of the traffic: the totals, the events and the cards. | `settings`, `Barriers` | `runs.js` | `barrier.test.mjs`, `barriers-look.test.mjs`, `barriers-signs.test.mjs`, `barriers.test.mjs`, `moments.test.mjs` |

## Labs and the comparison

| Module | Job | Gives | Used by | Test |
|---|---|---|---|---|
| `lab.js` | A choice in a lab: the scene takes it, or starts again, or the comparison takes it. | `lab` | `app.js` |  |
| `dock.js` | Writes the bottom bar: the step list, the main button and the replay button, and the controls of a lab: a slider, a stepper or segments, and the reset button. | `steps`, `controls`, `knobs` | `app.js`, `lab.js` | `dock.test.mjs` |
| `slide.js` | The touch rule of the traffic slider: a tap or a drag across moves it, and a drag up or down does not. | `valueAt`, `slide` | `dock.js` | `slide.test.mjs` |
| `again.js` | Fast taps on a button of the bottom bar: each one counts as a press. | `again` | `app.js` | `again.test.mjs` |
| `compare.js` | The comparison of two settings: which ones, on which side, and what the page says of them. | `compare` | `lab.js` |  |
| `pair.js` | The rules of a comparison with no page: the pair of a test, the marked side, one list of the events of both sides. | 12 names | `compare.js`, `link.js`, `rod.js`, `split.js` | `link.test.mjs`, `pair.test.mjs`, `ruler.test.mjs` |
| `rod.js` | The rod under the hand: the finger, the keys and the names of the two settings. | `rod` | `compare.js` |  |
| `glimpse.js` | The long press and the held `Space` on a setting. | `glimpse` | `compare.js` | `glimpse.test.mjs` |
| `double.js` | The parts of a comparison in the scene: the second diorama, its labels, the cut and the glass. | `double` | `app.js` |  |
| `twin.js` | The second diorama, which takes its time from the first. | `Twin` | `double.js` | `graphics.test.mjs`, `twin.test.mjs` |
| `split.js` | The render pass that draws one or two dioramas into one picture. | `Split` | `world.js` |  |
| `pane.js` | The glass of the rod, and its solid form. | `pane` | `double.js` |  |
| `swap.js` | Puts the state of a part of the scene aside for another one, and swaps the two. | `swapped` | `badges.js`, `beats.js`, `diorama.js`, `packets.js` |  |

## The world

The renderer, the camera, the light and the frame loop.

| Module | Job | Gives | Used by | Test |
|---|---|---|---|---|
| `world.js` | The 3D world: renderer, camera framing, lights, fog, bloom and the frame loop, which draws while something moves or a change asks for a frame. `THEMES` holds the scene values of each theme. With simpler graphics it draws no shadows, no bloom and no tilt shift. | `World` | `app.js` | `graphics.test.mjs`, `ground.test.mjs`, `pinch.test.mjs` |
| `loop.js` | Starts and stops the frame loop: a wake or an ask starts it, a frame with no motion stops it, sleep stops it. The scene draws at the rate of the screen. While nobody touches the scene, two kinds of devices skip a frame that comes less than 10 ms after the last one: a device whose main pointer is a finger, and a device with simpler graphics. So a phone of 120 Hz draws 60 times in a second. | `early`, `loop` | `world.js` | `graphics.test.mjs`, `loop.test.mjs` |
| `idle.js` | Says when the scene sleeps: three minutes after the last input, at most one minute after the window loses the focus, one minute after an input in a window without the focus, and at once on a hidden page. A sleeping scene stays asleep when the window loses or gets the focus. A page that shows again is as it was when it hid, or awake after an input while it was hidden. | `idle` | `slumber.js` | `idle.test.mjs` |
| `slumber.js` | Puts the scene to sleep and wakes it, and runs the timer of the live numbers. | `slumber` | `app.js` |  |
| `asleep.js` | The sleep sign: the veil over the scene and the message with the wake words in the middle of the scene. The messages of a lost scene and of a scene that loads stand in the same place. | `chip`, `asleep` | `standstill.js` | `asleep.test.mjs` |
| `lull.js` | Slows the scene while the mouse is on the text. | `lull` | `app.js` |  |
| `loss.js` | Follows a lost WebGL context: a quiet wait, a wait sentence, the end message, and the end at a second loss within a minute. | `loss` | `standstill.js` | `loss.test.mjs` |
| `gpu.js` | Reads the GPU name and turns shadows off on PowerVR chips, which lose the WebGL context with shadows. Says why the browser refuses a WebGL context: it has none to give, or it blocks the site after a loss. Gives the world a blank renderer for that case. | `gpu`, `shadows`, `refusal`, `blank` | `standstill.js`, `world.js` | `gpu.test.mjs` |
| `nearest.js` | Picks the framing with the nearest camera, without the framings that put a label on the legend or on the corner icon. | `nearest` | `world.js` | `nearest.test.mjs` |
| `orbit.js` | Says when the camera fits the scene again after the reader turns it, and when a zoom or a move by the reader holds the view off the fit. A zoom by the reader stops these refits until the next framing. It gives the ratio of a zoom to the fit. It gives the damping of a turn for the time of a frame, so a turn stops the same at 60 and 120 Hz. It gives the way of a turn back to the front, by the short side. | `swing`, `damping`, `orbit` | `world.js` | `orbit.test.mjs` |
| `pinch.js` | Two fingers on the scene: the zoom about the point between them, the move of the view and its limit. A drag with `Shift` or with the pressed wheel of a mouse: the move over the floor. A click with `Shift` that trembles moves nothing. It also turns the controls off while the scene is hidden. | `pinch` | `world.js` | `pinch.test.mjs` |
| `fit.js` | The way back in the scene: "Fit" while the view is off the fit, and "Start view" after a large turn. | `fit` | `app.js` |  |
| `retreat.js` | The bars that step back in the large scene and come back when the pointer is at their edge, at a touch or with the focus. | `retreat` | `app.js` | `retreat.test.mjs` |
| `smooth.js` | The composer of the picture with smooth edges on a desktop: 4 samples, or 2 on a dense screen. A phone gets none. | `samples`, `Smooth` | `world.js` | `smooth.test.mjs` |
| `bloom.js` | The bloom of the scene with the shield: it adds no glow on a shielded mesh, and under a shielded mesh that fades it adds the share of the glow that shows through. | `Bloom` | `world.js` |  |
| `afterglow.js` | The last pass of the picture. While it is on, no point of the scene changes its light by more than the given step in a frame, so the pictures of a fast slide fade into each other. | `Afterglow` | `world.js` |  |
| `haze.js` | The haze of the light theme: the floor shader patch and the haze range, which glides with the camera. | `hazed`, `fogRange`, `Haze` | `ground.js`, `world.js` | `haze.test.mjs` |
| `ground.js` | The ground of the scene: floor, grid, pool of light, background, the light that comes back from the floor, the print under each shape and the tone of the copper. It blends from the colour of one lesson to the next, by time or by the share of a swipe. | `Ground` | `world.js` | `ground.test.mjs` |
| `tiltshift.js` | The tilt-shift lens blur that makes the scene read as a miniature. | `tiltShiftPass` | `world.js` |  |
| `film.js` | The raw colour: the scene colour that the film curve of the renderer draws as a given page colour. | `raw` | `ground.js`, `hoop.js` | `film.test.mjs`, `ground.test.mjs` |
| `spring.js` | A spring that keeps its speed when its target changes. | `spring` | 7 modules | `spring.test.mjs` |

## The diorama

It builds the scene of a step and joins it with its run.

| Module | Job | Gives | Used by | Test |
|---|---|---|---|---|
| `diorama.js` | Builds a lesson step in 3D and connects the traffic or the story to the visuals. | `Diorama` | `app.js`, `twin.js` | 8 tests |
| `layout.js` | Computes the place and the turn of each shape from the kinds and the links. Gives the spreads, the largest size and the sharp band for the framing of a scene. | `COLUMN`, `layout`, `framing` | `barrier-models.js`, `diorama.js` | 10 tests |
| `spread.js` | Picks the first spread in the list that keeps the label boxes 4 px apart, else the widest one that helps and keeps the scene large. For a ladder and a triangle it picks the arrangement with the nearer camera. Gives the share of the spare room by which the scene slides away from the legend. | `slide`, `large`, `pick` | `diorama.js`, `world.js` | `spread.test.mjs` |
| `ports.js` | Picks the ends of a wire: the doors that the link names, or the two nearest ports whose line keeps clear of the other shapes. Gives the corner of a wire that runs in a lane beside a ladder or that has doors of its own. | `nearest`, `doors`, `way` | `diorama.js` | `calls-look.test.mjs`, `ports.test.mjs`, `shapes.test.mjs`, `wires.test.mjs` |
| `elbow.js` | The curve of a wire that turns one rounded corner. | `Elbow` | `wire.js` | `ports.test.mjs` |
| `passage.js` | The scene between two steps: it places the old and the new shapes, wires and pictures by the share of the push. | `gone`, `come`, `veil`, `Passage` | `diorama.js` | `passage.test.mjs` |
| `hoop.js` | The hoop: the ring on the floor around the shape that a card, a line, a name or a link shows. It is a circle, and a long shape or a shape that stands beside its own middle gets a rounded frame in its own form. | `Hoop` | `diorama.js` | `hoop.test.mjs` |

## Drawers of a pose

The same pose gives the same picture. No module here keeps a clock.

| Module | Job | Gives | Used by | Test |
|---|---|---|---|---|
| `look.js` | Draws each pose of a story: the rows and their tray, the clamps, the envelopes, the check mark, the ack and its place, the parcels, the line and the light of the relay, what breaks, and the shelf lights. It keeps no clock: the same pose gives the same picture. | `Look` | `diorama.js`, `things.js` | `look.test.mjs`, `once.test.mjs`, `seek.test.mjs` |
| `routes.js` | The place of the line, and the points of each way of an envelope, a row, a check mark and an ack, from the places of the shapes, and the curve through them. | `Routes` | `barriers-ways.js`, `calls-ways.js`, `herds-ways.js`, `look.js`, `things.js` |  |
| `calls-look.js` | Draws each pose of a scene with calls: the requests, the calls, the timeouts, the results and the refusals. It keeps no clock. | `CallsLook` | `diorama.js` |  |
| `calls-ways.js` | The points of each way of a request, an answer, a call and a result, from the places of the shapes. | `Ways` | `calls-look.js` |  |
| `herds-look.js` | Draws each pose of a scene with a herd: the tickets, the podiums, the orders, the cards of the apps, the list in the cache, the bars and the signs. It keeps no clock. | `HerdsLook` | `diorama.js` |  |
| `herds-ways.js` | The points of each way of a sheet, an order and a card of an app, from the places of the shapes. | `HerdWays` | `herds-look.js` |  |
| `barriers-look.js` | Draws each pose of a scene with a barrier: the envelopes, the cards, the podiums in the windows and in the niches, the orders, the plates, the bars and the signs. It keeps no clock. | `BarriersLook` | `diorama.js` |  |
| `barriers-ways.js` | The points of each way of a card, an order and the message, from the places of the shapes. | `BarrierWays` | `barriers-look.js` |  |
| `stage.js` | Holds the drawn things of a story. Each thing has a name, and one object serves it in the whole story. Before the first pose it makes one hidden thing of each kind, so the GPU programs are ready. | `ENVELOPE`, `CHECK`, `Stage` | `barriers-look.js`, `calls-look.js`, `herds-look.js`, `look.js` |  |
| `debris.js` | The pieces of a broken thing and the sparks of a broken shape. Their places follow from the age alone. | `Debris` | `look.js` |  |

## Models and signs

The shapes, their faces and the small signs.

| Module | Job | Gives | Used by | Test |
|---|---|---|---|---|
| `models.js` | The 3D models of clients, the load balancer and servers, and `MODELS`, the list of all shapes. | `MODELS`, `build` | `diorama.js` | 7 tests |
| `kit.js` | What all models share: the materials, the lights, the label, the outline for the camera and the contact print. `LOOKS` holds the model colours of each theme, also the colours of a loss, a repeat and a spark. `SIMPLE` changes the strength of the lights for simpler graphics. | 20 names | 26 modules | `calls-look.test.mjs`, `graphics.test.mjs`, `herds-look.test.mjs`, `look.test.mjs`, `roles.test.mjs`, `shapes.test.mjs` |
| `shape.js` | Builds the geometry of the models: rounded boxes, rims, cards and joined parts. | 10 names | 12 modules |  |
| `once.js` | Makes a value at its first use, for example the shapes of a model. | `once` | `barrier-models.js`, `breaker-knife.js`, `breaker.js`, `desk-models.js`, `outbox-models.js`, `shelf-models.js` |  |
| `furniture.js` | Moves the parts that a shape has only in some steps: a table, the shelf, the list board, the ledge, the plate. A part that leaves goes first, then the others make room, then a new part comes. | `furniture` | `barrier-models.js`, `outbox-models.js`, `shelf-models.js` |  |
| `desk-kit.js` | What the service, the breaker and the supplier share: their colours, the slope of the front and the places of their labels. | 10 names | `breaker-knife.js`, `breaker.js`, `calls-look.js`, `desk-models.js` | `roles.test.mjs` |
| `desk-models.js` | The 3D models of the service with places and the supplier, the rail of the buyers, and the named points where requests, calls and results stand. | `rail`, `DESKS` | `models.js` |  |
| `breaker.js` | The 3D model of the breaker: its place on the service, the face with the results and the clock, and its named points. | `makeBreaker` | `desk-models.js` | `breaker-knife.test.mjs` |
| `breaker-knife.js` | The contact of the breaker: a blade on a hinge, the two clips and the lead. The blade has the colour of the trial while the breaker is half-open. | `form` | `breaker.js` |  |
| `shelf-models.js` | The 3D models of the cache and of the database with two or four bays and a bench, in two sizes, the rail with four slots, and the named points where sheets and orders stand. | `lightWall`, `hang`, `longRail`, `makeCache`, `makeBays` | `barrier-models.js`, `models.js` |  |
| `barrier-models.js` | The 3D models of the rail with six windows, of the guard and of the application with its lit niches, and the named points where cards stand. | `FLOOR`, `COLUMN_MODELS` | `models.js` | `barriers-look.test.mjs` |
| `outbox-models.js` | The 3D models of the service, the database, the message relay, the broker and the consumer, with their places for rows, envelopes and parcels. | `base`, `OUTBOX` | `barrier-models.js`, `breaker.js`, `desk-models.js`, `models.js`, `shelf-models.js` |  |
| `faces.js` | Draws a face on the canvas of a material, when the facts or the theme change: here the tables, their names, the list board, the plate of the relay and the = sign. | `wear` | `barrier-models.js`, `breaker.js`, `desk-models.js`, `outbox-models.js`, `stage.js` |  |
| `marks.js` | The faces of the moving things: row, envelope, check mark, parcel and the empty place of a missing parcel. | `MARKS` | `barrier-marks.js`, `faces.js`, `herd-marks.js` | `look.test.mjs` |
| `calls-marks.js` | The faces of a scene with calls: the price tag, the status disc, the timeout bar, a result, the row with the clock, and the sign of the supplier. | `CALLS` | `faces.js`, `herd-marks.js` | `calls-look.test.mjs` |
| `herd-marks.js` | The faces of a scene with a herd: the ticket that asks for the list, the podium, the card of an app, the order, the outline in the empty cache, the bar of the cache and the bar of a wait. | `HERDS` | `barrier-marks.js`, `faces.js` | `roles.test.mjs` |
| `barrier-marks.js` | The faces of a scene with a barrier: the card of a version, the envelope with no number, the card that comes back with a 503 or an error, the plate and the counter. | `BARRIERS` | `faces.js` |  |
| `podium.js` | The podium that a list is: its measures and its geometry, in which each of the three blocks can sink into the stand. | 7 names | `barriers-look.js`, `herd-marks.js`, `herds-look.js` |  |
| `pen.js` | What the faces share: rounded boxes, text, numbers and lines on canvas. | 9 names | `barrier-marks.js`, `calls-marks.js`, `faces.js`, `herd-marks.js`, `marks.js` |  |
| `signs.js` | The shapes of the signs. It draws the round ones on a canvas for the scene, and all as the SVG icons of the legend and the server label. | `BOX`, `paint`, `markup` | `badges.js`, `clock.js`, `faces.js`, `live.js`, `probe.js`, `stage.js` | `signs.test.mjs` |
| `pulser.js` | The pulse of a light on a model: a hit lifts it, and it falls back to rest. | `SNAP`, `pulser` | `kit.js`, `models.js` | `pulser.test.mjs` |
| `packets.js` | Packets on the wires (a request is a dot with a tail, a health check is a ring) and landing rings. | `Packets` | `diorama.js` |  |
| `wire.js` | The copper wire between two shapes: its form on the floor, its metal, the pulse that shows the direction, and the red dashes of a cut one. | `setCopper`, `makeWire` | `diorama.js`, `ground.js` | `ground.test.mjs`, `wires.test.mjs` |
| `probe.js` | The health check ring on the wire and its echo at the server. | `Probe` | `packets.js` |  |
| `beats.js` | The row of the last three health check results on each server. | `Beats` | `diorama.js` |  |
| `queue.js` | The waiting and lost requests on a link. | `Queue` | `diorama.js` |  |
| `badges.js` | The error and rejected badges at the end of a link. | `Badges` | `diorama.js` |  |
| `clock.js` | The clock on a slow server. | `clock` | `models.js` |  |

## Cards and presses

What a pointer, a finger or a key does on a shape and on a button.

| Module | Job | Gives | Used by | Test |
|---|---|---|---|---|
| `cards.js` | The shape under the pointer, its hover card, its facts card and its hand. | `cards` | `app.js` |  |
| `hover.js` | The facts card that follows the mouse. After a press that changes a shape it stays away, until the pointer goes to another place. It goes away when the camera takes the shape from under a pointer that stands still. | `hover` | `cards.js` | `hover.test.mjs` |
| `gaps.js` | Measures the cursor picture, so the facts card keeps an even space from it. | `cardGaps` | `live.js` |  |
| `pin.js` | The facts card that a tap on the phone or Enter on a label opens. It stands at an edge of the scene on the phone and beside the label in the wide layout. After Enter it has the focus, and a close gives the focus back to the label. | `pin` | `cards.js` |  |
| `handles.js` | The hidden button on the label of each shape, so that Tab reaches the shape. | `handles` | `cards.js` | `handles.test.mjs` |
| `presses.js` | What a press, a double press and a tap on the scene mean. | `presses` | `app.js` | `presses.test.mjs` |
| `tap.js` | The touch and pen press rule: a tap with the double tap count, or a hold of 0.5 s that opens the scene menu. It also says which press moves the scene: one with `Shift` or with the wheel. | `SLOP`, `JITTER`, `WHEEL`, `slides`, `tap` | 16 modules | `tap.test.mjs` |
| `press.js` | The one press state of every button and link: it marks the pressed one, and `press.css` draws it. | `press` | `app.js` | `press.test.mjs` |
| `ghost.js` | Drops the one click that follows a drag or a tap that already acted, when it comes less than 600 ms after it. | `ghost` | 8 modules | `ghost.test.mjs` |
| `buzz.js` | The vibration words: it owns their lengths, gaps and switch, and it vibrates only for a finger. | `buzzer`, `touch`, `buzz` | 8 modules | `buzz.test.mjs` |
| `focus.js` | The focus rules: a button that the keyboard reached takes `Space`, the focus goes back to the control that opened a dialog or the scene menu, and it stays in a part of the dock that is drawn again. | `follow`, `takesSpace`, `held`, `goOn`, `wayBack`, `steady` | 9 modules | `focus.test.mjs`, `modal.test.mjs`, `retreat.test.mjs` |
| `hotkeys.js` | The keys of the page. A key goes to an open layer or to a text field first. | `hotkeys` | `app.js` | `hotkeys.test.mjs`, `keys.test.mjs` |

## The scene menu

The glass wheel over the scene.

| Module | Job | Gives | Used by | Test |
|---|---|---|---|---|
| `scene-menu.js` | The scene menu with its acts, and the buttons that open it. | `sceneMenu` | `app.js` |  |
| `menu.js` | The items of the scene menu wheel for the current settings. | `menu` | `scene-menu.js` | `guide.test.mjs`, `menu.test.mjs` |
| `wheel.js` | The scene menu wheel: the right mouse button, the Q key, the pie button and the touch hold. | `preview`, `wheel` | `app.js`, `scene-menu.js` | `keys.test.mjs` |
| `aim.js` | The geometry of the scene menu wheel: the slice or the segment at a pointer point, the next one for an arrow key, and the box that keeps the wheel in the window. | 9 names | `dial.js`, `glass.js`, `liquid.js`, `plates.js`, `wheel.js` | `aim.test.mjs`, `plates.test.mjs` |
| `dial.js` | The words, icons and marks of the wheel. | `dial` | `wheel.js` |  |
| `plates.js` | The shape of each piece of the wheel for a glass state. | `COUNT`, `HUB`, `plates` | `dial.js`, `glass.js`, `liquid.js` | `liquid.test.mjs`, `plates.test.mjs` |
| `liquid.js` | The motion of the glass: turns an opening, an aim and a close into springs, and the springs into a glass state. | `liquid` | `wheel.js` | `liquid.test.mjs` |
| `force.js` | The strength of the glass: the numbers for the optics and the springs. | `FORCE` | `wheel.js` | `liquid.test.mjs` |
| `glass.js` | Draws the wheel as glass over the last scene frame and copies the picture into the wheel. | `glass` | `app.js` |  |
| `optics.js` | The shader of the glass: the shapes, the bend of light, the blur, the tone for the text, the edge light. | `vertex`, `fragment` | `glass.js` |  |
| `crop.js` | The part of the scene that the glass sees, and the size of its picture. | `crop` | `glass.js` | `crop.test.mjs` |
| `backdrop.js` | Paints the panels under the wheel into a canvas, because the scene has only what is behind them. | `backdrop` | `glass.js` |  |

## Bars, lists and dialogs

| Module | Job | Gives | Used by | Test |
|---|---|---|---|---|
| `layers.js` | The dialogs, the lists and the tour, what opens each one, and the open layers for the close rules. | `layers` | `app.js` |  |
| `overlays.js` | The close rules of the overlays as one table. | `overlays` | `layers.js` | `overlays.test.mjs` |
| `modal.js` | The dialog frame of the lesson menu, the sources view and the cards: its size, place and close rules. | `modal` | `course.js`, `keys.js`, `outline.js`, `proof.js`, `slip.js` | `modal.test.mjs` |
| `slip.js` | A small card in the middle of the window, with a title and a close button. | `slip` | `install-card.js`, `news-card.js` |  |
| `top.js` | Writes the top bar, and hides the icons of the two modes when they cut the lesson name. | `squeeze`, `top` | `app.js` | `top.test.mjs` |
| `choice.js` | A value button of the top bar with its list of options, which can end with a switch, the switch row, and the icon buttons. | `tool`, `toggle`, `choice` | `switches.js`, `top.js` |  |
| `tray.js` | Opens and closes the menus of the top bar: the option lists and the menu `[☰]`. | `tray` | `app.js` | `tray.test.mjs` |
| `outline.js` | The lesson menu. The foot with the sentence about the course, the install link and the author stands after the last lesson and scrolls with the list. The update row and the switch of the shortcuts stand under them and do not scroll. | `outline` | `layers.js` |  |
| `search.js` | The search rules of the lesson menu: a hit in a title comes before a hit in a summary or in a step text. | `find` | `outline.js` | `search.test.mjs` |
| `colophon.js` | The foot of the lesson menu and of the lesson sheet: the sentence about the course, the author, the version and the link to the code. | `REPOSITORY`, `AUTHOR`, `colophon` | `course.js`, `news-card.js`, `outline.js` | `site.test.mjs` |
| `version.js` | The version of the course. | `VERSION` | `colophon.js` | `course.test.mjs`, `share.test.mjs`, `version.test.mjs` |
| `install.js` | Keeps the offer of the browser to install the course, and says if the page can be installed now, how, if the course is installed, and if this is its own window. | `install` | `app.js` | `install.test.mjs` |
| `safari.js` | Tells Safari on an iPhone, an iPad and a Mac from all other browsers. | `safari` | `install.js` | `safari.test.mjs` |
| `offer-button.js` | The button for an offer in the lesson menu and in the lesson sheet, in two looks: the update row and the link in the foot. | `offerButton` | `course.js`, `outline.js` |  |
| `offers.js` | Says what the update row and the link in the foot offer, and what a press on each one does. The link installs the course, and in the installed course it passes the course on. | `offers` | `layers.js` | `offers.test.mjs` |
| `install-card.js` | The install card with the steps for Safari. | `installCard` | `layers.js` |  |
| `news-card.js` | The card with what is new, which the version opens. | `newsCard` | `layers.js` |  |
| `news.js` | The lines of that card, in both languages, with their version and date. | `NEWS` | `news-card.js` | `share.test.mjs` |
| `offline.js` | Starts the worker for an installed course, looks for a new version, and changes to it out of sight or at a press. | `offline` | `app.js` | `offline.test.mjs` |
| `worker.js` | The worker: it keeps the snapshot of one version and answers from it. The browser starts it, and no module imports it. `tools/site.mjs` writes its list of files at the publication ([ADR 0036](adr/0036-an-installed-course-keeps-a-snapshot.md)). |  | `offline.js` | `site.test.mjs`, `worker.test.mjs` |
| `course.js` | The lesson sheet of a touch screen: the rows, the tiles under the finger, the pull and the keys. | `course` | `layers.js` | `course.test.mjs` |
| `lift.js` | A pull up on the bottom bar. | `lift` | `layers.js` |  |
| `sag.js` | A pull down that closes a dialog that covers the screen. | `sag` | `proof.js` |  |
| `float.js` | A value that a finger moves, and a spring that goes on with its speed. | `float` | `course.js`, `pager.js`, `sag.js` |  |
| `keys.js` | The card with all keys, and the title of a button with its key. | `titled`, `named`, `keys`, `keyboard` | `dock.js`, `layers.js`, `top.js` | `keys.test.mjs`, `tour.test.mjs` |
| `tour.js` | The gesture card on the screen: its demo wheel, its light spot and its keys. | `tour` | `guide.js` | `tour.test.mjs` |
| `guide.js` | The text of the gesture card for mouse or touch, and the refusals of the card. | `coach`, `guide` | `layers.js` | `guide.test.mjs` |

## Hints

| Module | Job | Gives | Used by | Test |
|---|---|---|---|---|
| `invite.js` | Tells when the one hint about the installation is due: after the first finished lesson, in quiet seconds, and not over the end of a story. | `invite` | `app.js` | `invite.test.mjs` |
| `tips.js` | The one queue of hints: which one comes, when, and which ones the reader knows. | `tips` | `app.js` | `tips.test.mjs` |
| `hints.js` | The hints in the hint line: the installation, push, the way on from a lab, lines, turn, look, menu. | `hints` | `app.js` |  |
| `nudge.js` | The nudge: the hint that lifts the phone text panel a little, and its way back to rest. | `nudge` | `app.js` | `nudge.test.mjs` |
| `glance.js` | The hint in a paused lab that a setting can be held. | `glance` | `app.js` |  |

## Small helpers

| Module | Job | Gives | Used by | Test |
|---|---|---|---|---|
| `dom.js` | Small helpers that build DOM elements, links and scroll boxes. | `element`, `fill`, `link`, `edged`, `scroller` | 70 modules | `dom.test.mjs`, `drawer.test.mjs` |
| `icons.js` | The UI icons (Lucide) and the lab cursors. | `GLYPHS`, `icon`, `cursor` | 32 modules | `guide.test.mjs`, `note.test.mjs`, `shapes.test.mjs` |

## Lessons

The guide tells [how to add one](guide.md#add-a-lesson).

| Module | Job | Gives | Used by | Test |
|---|---|---|---|---|
| `lessons/index.js` | The sections of the course in their order. `open` loads the file of a lesson, `ready` says that it is there. | `course`, `lessons`, `ready`, `open`, `local` | 20 modules | 65 tests |
| `lessons/heads.js` | What the lists show of each lesson before its file is there. | `heads` | `lessons/index.js` | `heads.test.mjs` |
| `lessons/notes.js` | Joins the model notes of all lessons. | `notes` | `model-note.js` | `lab.test.mjs`, `note.test.mjs`, `pages.test.mjs` |
| `lessons/load-balancing.js` | The lesson on load balancing, with its lab. Its scenes run on rates. | `default` | `lessons/index.js` | 9 tests |
| `lessons/load-balancing-notes.js` | The model notes of that lesson. | `single`, `pool`, `checks`, `lab` | `lessons/notes.js` |  |
| `lessons/circuit-breaker.js` | The lesson on the circuit breaker, with its lab. Its scenes have `calls`. | `default` | `lessons/index.js` | 9 tests |
| `lessons/circuit-breaker-notes.js` | The model notes of that lesson. | `default` | `lessons/notes.js` |  |
| `lessons/thundering-herd.js` | The lesson on the thundering herd problem, with its lab. Its scenes have a `herd`. | `default` | `lessons/index.js` | `app.test.mjs`, `herd.test.mjs`, `herds-look.test.mjs`, `herds.test.mjs`, `lab.test.mjs`, `voice.test.mjs` |
| `lessons/thundering-herd-notes.js` | The model notes of that lesson. | `default` | `lessons/notes.js` |  |
| `lessons/guard.js` | The steps of the lesson on a guard in front of the application. Its scenes have a `barrier`. | `default` | `lessons/index.js` | `app.test.mjs`, `barrier.test.mjs`, `barriers-look.test.mjs`, `barriers-signs.test.mjs`, `barriers.test.mjs`, `site.test.mjs` |
| `lessons/guard-lab.js` | The lab of that lesson: the tests, their settings and the words. | `tests`, `lab` | `lessons/guard.js` |  |
| `lessons/guard-shapes.js` | The shapes and the links that the steps and the lab of that lesson share. | 11 names | `lessons/guard-lab.js`, `lessons/guard.js` |  |
| `lessons/guard-notes.js` | The model notes of that lesson. | `notes` | `lessons/notes.js` |  |
| `lessons/transactional-outbox.js` | The lesson on the transactional outbox, with its lab. Its scenes have a `story`, also the ones of the opening. | `default` | `lessons/index.js` | 13 tests |
| `lessons/transactional-outbox-notes.js` | The model notes of that lesson. | `interrupted`, `marking`, `repeating`, `committing`, `waiting`, `testing` | `lessons/notes.js` |  |
