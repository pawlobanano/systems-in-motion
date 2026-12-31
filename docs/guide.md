# Guide

An interactive course on system design and production architecture patterns. Each lesson is a live isometric 3D model of a system (WebGL) that you step through. A lesson can have a lab, where you change the settings of the system and see what follows. The texts are in Polish and in English.

The binary holds the whole site. It runs offline: only "Check now" in the sources view needs a network connection. The files of `web/` also run on a static host, with no binary and under any path. [publish.md](publish.md) tells how to publish them. There is no npm and no build step.

The terms are in [GLOSSARY.md](../GLOSSARY.md), the files in [modules.md](modules.md), the design in [architecture.md](architecture.md) and the decisions in [adr](adr/README.md).

## Run

To run the course and change nothing, one command is enough: `go run github.com/pawlobanano/systems-in-motion@latest`.

To work on it, get the code with `git clone https://github.com/pawlobanano/systems-in-motion.git`. Then build the binary (see "Build and test"); `bin/` is not in git.

```sh
./bin/systems-in-motion                       # http://localhost:8585
./bin/systems-in-motion -addr 0.0.0.0:8585    # reachable from other devices on the network
./bin/systems-in-motion -version              # the version, for example v1.0.0
go run . -dev                                 # serves web/ from disk: reload the page to see edits
```

- A link opens one step: `http://localhost:8585/#/load-balancing/2`. `#/load-balancing/lab` opens the lab of that lesson. `#/lab` opens the lab of the first lesson that has one. `#/load-balancing` opens the first step of that lesson.
- The address with no hash opens the last place of the reader: a step or a lab. A visitor with no saved place gets the opening: a short story in which an order gets lost. A link with a hash always wins. `#/start` always gives the opening, and `#/end` gives the last page. An address of no lesson opens the list, and one sentence there says that the address is not in the course. An installed course looks for a new version first. The address bar then gets the last place of the reader. ADR 0026 gives the rules.
- An address can name a moment, for example `#/circuit-breaker/2?at=breaker-opens`. It opens the step in a pause at that event, in a lab with its settings. With `compare` it opens the comparison of two settings, for example `#/circuit-breaker/lab?test=places&places=long&compare=long-breaker&at=service-late.4`. The chain button above the tape copies such an address, or shares it on a phone. ADR 0025 gives the form.
- On the public site each lesson is also a page of text with pictures, for example https://pawlobanano.github.io/systems-in-motion/circuit-breaker/, and in Polish `circuit-breaker/pl/`. A button there opens the lesson in 3D.
- A browser with no WebGL gets the lessons in words: the opening shows a list with the summaries, and each step shows its text.
- While the files load, the page shows a spinner. After 400 ms the name of the course and one sentence come under it. A fast load ends before that.
- After the first picture the page loads the other lessons and the model notes, the neighbours first. From then on it needs no network. When a lesson or a note does not load, a message in its place says so and gives a button for a new load.
- `web/index.html` lists the modules of the first view in `<template id="first">` and those of the engine in `<template id="engine">`, so the browser asks for all of them in one step. `test/ahead.test.mjs` compares the lists with the imports and names each file that is missing or too much.
- The page saves its settings in `localStorage`, with the keys `sim:*`. It saves the place, the steps that the reader opened, the language, the camera view, the theme, the switch "Simpler graphics", the readout choice (totals strip and server label numbers), the choice to show the labels, the switch of the shortcuts of one character, the switch of the vibration, and the gestures that the reader has done, so no hint teaches them again. A visitor with no saved theme gets dark, and simpler graphics is off at first. A visitor with no saved camera view gets 45° with a mouse and 0° with a finger, because a flat scene is wider on a phone. A visitor with no saved language gets the first language of the browser that the course has, or else English.

## Install

You can install the course as an application, with its own icon and its own window. The link "Install the course" stands in the foot of the lesson list.

- **Chrome, Edge and other Chromium browsers, on a computer and on Android**: press the link, and the browser asks. The link is not there when the course is installed already, or when the browser does not offer it.
- **Safari on an iPhone, an iPad and a Mac**: press the link, and a card gives the steps, because Safari has no button for it. The application starts with no saved steps: Safari gives it its own storage.
- **Firefox**: there is no link. On Windows, use the button "Add tab to taskbar" in the address bar. On Android, use "Add app to Home screen" in the menu.

After the installation the browser loads all files of the course to the device. From then on the course works with no network. Safari is the exception: there the application needs the network.

A new version comes by itself. The course loads it in the background and changes to it while the course is out of sight. You come back to the same step and the same second. The change waits while a menu, a card or a comparison is open. The row "New version of the course" in the lesson list does the change at once. [ADR 0036](adr/0036-an-installed-course-keeps-a-snapshot.md) gives the rules.

After the first finished lesson one hint names the way to the link. It comes one time, and a press on it goes there. In the installed course "Share the course" stands in the place of the link. The foot of the lesson list shows the version of the course. A press on it opens a card with what is new. [ADR 0035](adr/0035-the-lesson-list-offers-the-installation.md) gives the rules of the link, and [ADR 0036](adr/0036-an-installed-course-keeps-a-snapshot.md) those of the offline use.

## Use

### Mouse and keyboard

| Input | Action |
|---|---|
| `←` `→` | The previous or the next step. After the last step come the lab and then the next lesson, and after the last lab a lesson that you have not opened yet, or else the last page. In the opening they move the time. |
| Two fingers to the side on a trackpad, over the text | Turn to the next or the previous step. The text follows the fingers and the scene goes with it. A short push goes back. |
| `Space` | Pause or play the scene, or play it again at its end. On a button that the keyboard reached, `Space` presses that button. |
| `←` `→` `↑` `↓` in the scene menu | `←` and `→` go around the options. `↓` and `↑` also go out to "Numbers", beyond "Labels". `Enter` or `Space` runs the option. `Esc` and `Tab` close the menu. |
| `,` `.` | In a scene with a story, with calls, with a herd or with a barrier: go to the previous or the next event. The story then stands. |
| `←` `→` `Home` `End` on the tape | `←` and `→` do the same as `,` and `.`. `Home` goes to the start of the story, `End` to its end. |
| Drag on the tape | Move the story in time. The handle goes with the pointer and stops at both ends. |
| Click on the tape | Go to the event under the pointer. A mouse over a part shows the name of its event before the press. |
| Two fingers to the side on a trackpad, over the drawer | Move the story in time. The inertia ends on an event that is near its end. |
| Drag an envelope, an order or a parcel in a pause of "Transactional outbox" | The thing goes along its own route, and the time follows. A click on it shows or hides the route. |
| `Tab` to the ring of a thing, then the arrows, `Page Up`, `Page Down`, `Home` or `End` | Pull the thing along its route. |
| One notch of a mouse wheel, over the drawer | Go to the next event or the event before. Safari does not do this. |
| `R` | Play the scene again from zero, also in a pause. The step text stays. |
| `L` | Open the lab of the present lesson, or go back to its first step. |
| `C` | In a lab with the button "Compare": put two settings side by side, or go back to one. While two stand side by side, `←` and `→` move the rod. |
| `E` | In "Transactional outbox", when a thing is on its way: pause, and give its ring the focus. |
| `←` `→` `Home` `End` on the grip of the rod | Move the border between the two settings. |
| Hold the mouse button or `Space` on a setting that is off | Show that setting at the same second. The release brings the chosen one back. |
| `F` | Large scene on or off. The scene gets the full window, and the bars step back after 2 seconds with no use. The pointer at the top or bottom edge, a finger or `Tab` to a button brings them back. In the phone layout, the text panel goes between peek and half. |
| `/` | The lesson menu with search. Each lesson has one small square for each step, in the colour of its chapter. A full square is a step that the reader opened. `Tab` goes from the search field to the foot under the last lesson: the opening, the installation, the author, the version and the code. Then it goes to the update row. |
| `Tab` to the last row, then `Space`, in the lesson menu | Turns the shortcuts of one character off or on: `R`, `L`, `F`, `C`, `E`, `Q`, `/`, `?`, `,` and `.`. |
| Hold `Q`, or hold the right mouse button on the scene | The scene menu (a wheel). A quick press leaves it open. The pie button in the top bar opens it too. On a phone the pie row of the menu opens it. |
| `?`, or the `?` button | The card with all keys and the gestures of the mouse and the trackpad. It has a button that shows the scene menu again. On a phone the button opens the gesture card. |
| `Esc` | Close the open menu or dialog, end the comparison, or leave the large scene. |
| Drag on the scene, scroll wheel | Turn the scene, zoom. When a turn stops, the camera fits the scene again and keeps the heading. The turn stays between the steps and the lab of one lesson. Another lesson, the opening and the last page start from the front. After a zoom it keeps the zoom until the next framing (a step, a view reset or switch, a resize of the scene). A turn of a phone to landscape and back is no framing, and a choice in a lab with a story is none either: the zoom stays. While a zoom holds the view off the fit, a "Fit" button shows above the legend at the right. A click fits the scene again and keeps the heading. |
| Drag on the scene with `Shift`, or with the wheel pressed | Move the scene over its floor. The place under the pointer stays under it, and the move ends at the edge of the scene. "Fit" fits the scene again and keeps the heading, as after a zoom. |
| Pointer on a shape | A card with live facts. |
| `Tab` to the label of a shape, then `Enter` | The card of the shape with its live facts. In a lab it also has buttons, for example "Break server". `Esc` closes it and goes back to the label. |
| Double click on empty scene | The camera goes back to the framing of a fresh load. |
| Pointer on a paragraph | The scene gets darker and slows down. |
| Click on a line of "Watch for" | The story goes to the moment of the line and stands, and the shape of the line gets a ring. A second click plays on. |
| Click on an underlined name in a paragraph | A ring shows that shape for 3 seconds. |
| Click on "Link to this moment", or on the chain after the name of the event | Copy a link to this moment. |
| Click on the chain beside the title | Copy a link to the step, or to the lab with its present settings. On a phone the chain opens the share sheet. |
| Click on "Copy the step text", under the last paragraph | Copy the whole text of the step with its sources. |

In the lab of "Load balancing", the cursor over a server is a hammer or a wrench. A click breaks or repairs that server. A click with `Shift` slows it down, or gives it its speed back. On a phone the two are buttons on the card of the server.

In the lab of "Transactional outbox" you choose what to test, and then one setting of that shape. Each press starts the story of the choice from zero, also a press on the chosen option. In a pause it shows the result at once: the still picture, its totals and its sentence. A click on the service, the relay or the warehouse, when the scene has it, chooses the test of that shape.

The lab of "Circuit breaker" works in the same way. "Places" tests the service, and "Threshold" and "Wait" both test the breaker. "Slow" tests the carrier. A click on the breaker chooses "Threshold", and a click on the carrier chooses "Slow".

The lab of "The thundering herd problem" also works in this way. "Herd" tests the cache, "Hang" the database and "Returns" the buyers.

The lab of "A guard in front of the application" also works in this way. "Threshold" tests the guard, "Waiting" the pages and "Failure" the database.

In the labs of "Circuit breaker" and "The thundering herd problem" the button "Compare" puts a second setting beside the present one at the same second. A glass rod divides the scene. Drag it over a shape to see what changes there. The totals show both numbers, left and right. On the tape an event of one side has the colour of that side. Press a setting to put it on the marked side, or press a name beside the grip to mark a side. The comparison opens in a pause at the result when the two sides are equal at that second. The chain above the tape copies an address that opens the same two settings at the same second.

### Phone

The phone layout is for each touch screen and for a window with a mouse narrower than 1040 px, in portrait and in landscape. A tablet has no layout of its own: it gets the phone layout with the text panel as a card. A window with a mouse that is 480 px high or lower, for example at 400% zoom, gets the low layout: one column that scrolls as a normal page.

- The scene is at the top. The step text is in a panel at the bottom. Drag the grip, the eyebrow row or the title to move the panel, or tap "Read". "Read" gives the panel 60% of the height between the top block (the top bar and the totals strip) and the bottom bar. A hint shows only while the panel is at peek. At peek the legend is the full box. Above peek it is a row of short names on one or two lines, and the camera keeps room for it. In a lab the legend keeps the room of its largest set of keys, so the camera stays when the test changes. At full height the legend is hidden. With the totals strip hidden, the "Simplified model" chip has a row of its own under the top bar. While the panel is above peek, the chip is an icon in the top left corner of the scene, and the scene gets the 52 px of the row. A press on the chip opens the model note over the scene. The press moves the panel down to peek, and a close by the reader brings the panel back to its height.
- Push the text to the side to turn to the next or the previous step, the lab or the next lesson. The next text and the scene follow the finger. A short slow push goes back, and a flick or a push of 40% of the width goes on. A start at the edge of the screen is the back gesture of the phone. While the drawer is open, push the rows of the title above it.
- Pull the bottom bar up to bring the lesson sheet: a small mark that points up stands on its top edge. Or tap the name of the lesson at the top. It has a row for each lesson, with a line on what breaks in it and a tile for each step and for the lab. A dot marks a step that the reader opened. Slide over the tiles: they grow under the finger, the row names the step, and the release goes there. One pull can go up and then aside to a tile. Pull the sheet down to close it. A pull down closes the sources too. With a mouse the same place opens the lesson menu.
- A scene with a story, with calls, with a herd or with a barrier plays one time and stops at its end. The main button then says "Replay", and the replay button hides until the time moves. One second later a circle "Play again" comes to the middle of the scene, and the scene behind it gets a gentle blur. Both stay while you turn, zoom or move the scene. A click or a tap beside the circle takes both away, so you can look at the sharp result. A press on the circle or on the main button takes the time back to the start: the last picture melts into the first one in half a second, and the scene runs. `R` does the same at each second. A press on the circle with `Shift` or with the wheel belongs to the scene and does not play. "Load balancing" has no end and runs on.
- In a scene with a story, with calls, with a herd or with a barrier a pause opens the drawer above the bottom bar, and play closes it. The drawer opens at the end of the story too. On a phone with a raised text panel it stays closed when the story ends by itself, so it does not cover the lines that you read. When you move the time to the end, the drawer stays open. The drawer holds the tape. It is the whole story, with one part for each event: a long event has a wide part, and an event that does harm is red. A handle stands at the present time. Pull it, or put a finger on another place and slide: the scene and the name follow, and the release leaves the story there. A tap goes on to the picture of the event. A quick swipe up gives the old place back. Two fingers to the side on a trackpad, over the drawer, move it too, and a notch of a mouse wheel goes to the next event, but not in Safari. The time stops at the start and at the end of the story, and the button to that end is pale. A line under the parts shows how long a shape is down. The counter, for example 12/17, shows the number of the present event and of all events in the story. The chain after the name copies a link to this moment. The two buttons go to the event before and the event after, and after the last event to the end. "1×" changes the speed: 0.5×, then 1.5×, then 2×, then 1× again. The story keeps the speed for the next steps, and the pause button shows it. The ring around the pause button shows the place in the story. The drawer covers the end of the text panel and nothing of the scene. It is closed at full height of the text panel, and while the model note covers the scene or the text panel.
- In a pause of "Transactional outbox" a ring stands on the envelope, the order or the parcel. Pull it along its route, and the time follows. When the thing waits, the ring fills while you pull, and then the thing leaves with the finger. A tap shows or hides the route. A second finger ends the pull and zooms the scene.
- Drag the scene to turn it. The turn stays between the steps and the lab of one lesson. Another lesson, the opening and the last page start from the front. Pinch to zoom about the point between the fingers, and move two fingers to move the view. A double tap on empty scene resets the view (not while the panel is at full height). The camera fits the scene again after a turn and keeps a zoom, as on the desktop. While a zoom holds the view off the fit, a "Fit" button shows at the right edge of the scene, above the legend row. A tap fits the scene again and keeps the heading. After a large turn the same button is "Start view", and a tap gives the view reset. The button hides while a tap card stands at the bottom of the scene, while the model note is open, and when the scene is too low for it.
- Hold a finger still on the scene for 0.5 s to open the scene menu under the finger. Slide to an option and lift to run it. A lift with no slide leaves the menu open for a tap. Until the finger moves 10 px from where it was when the menu opened, no option is chosen, so a lift in place runs nothing. The hold works on empty scene, on shapes and on labels. It does not work on the text panel, the bars, a card or a button. More than 10 px of travel before 0.5 s turns the scene, and a second finger zooms. The pie row of the menu `[☰]` opens it too. The scene menu closes the bar menu. An open tap card fades out while the menu is open and shows again after it, unless the choice closes it (a replay). A view switch keeps the card.
- On Android the phone gives a short vibration at four moments: a push, the text panel or the lesson sheet passes the point where a release chooses another place, the tape comes to its end, the press and hold opens the scene menu, and a server breaks. The row "Vibration" of the menu `[☰]` turns it off. The first tap on the page must come before it.
- Hold a setting of the labs of "Circuit breaker" and "The thundering herd problem" to see it at the same second. The release brings the chosen setting back, and a tap chooses. A pull up on the bar ends the look and brings the lesson sheet.
- "Compare" moves the panel down to peek and hangs the rod with its grip above the legend, where the thumb is. When the scene is lower than 280 px, the legend gives its place to the scene.
- A tap on a shape opens a card with live facts. In a lab the card has the button of its shape, for example "Break server", "Repair server" or "Test the warehouse". With the panel above peek the card is short: the name and the live values, with no sentences, so the scene stays in view. The card is also short when the tall one would cover its shape at both edges of the scene. When the card does not fit above the panel, the tap moves the panel down to peek. A panel move that ends above peek closes a card that does not fit there. The card stays open through a view switch. When the camera comes to rest and the card covers its shape or the label of its shape, the card goes to the other edge of the scene: it fades out, changes the edge and fades in. The same rule acts after every other move of the shape: a pinch, a turn, a server-count change, the totals strip or a panel move. A shape near the middle that the card does not cover keeps the card where it is.
- In a window with a mouse the phone layout keeps the mouse behaviour: the hover card, the scene menu by the right button or Q, the wheel zoom, the mouse words in the hints and the gesture card, and no touch zones. A turn of the wheel down over the panel at peek raises it to half, and there the wheel scrolls the text. From 700 px, and in a landscape window, the text panel is a card of 684 px in the middle with the scene at its sides, the totals strip is one row, and the lesson menu, the sources view and the proof view are a card. At full height the card is as tall as its text, and it leaves at least 26% of the window height to the scene, which stays awake and fits above the card. The grip and "Read" skip a full height that is not more than 24 px over half. They also skip a half height that leaves less scene than that 26%, and full height then goes up to the top block, with the scene only at the sides of the card. A drag of the window edge across 1040 px keeps the scene in its place, and the camera then glides to the new fit. With reduced motion a change of the window size takes the scene to the new fit in one step.
- The top bar folds. In order of importance it holds the lesson, "Lesson" and "Lab", the scene menu, the camera angle, the language, the appearance and the hints. A part that has no room is a row of the menu `[☰]` at the right end. A phone keeps only the lesson, the two modes and `[☰]`. From 640 px every part is in the bar and `[☰]` is gone.
- "Lesson" and "Lab" have their icons, a book and a flask, when the full lesson name stays in view beside them. Else both show the words alone. The rule measures the name again after a change of the lesson, the language or the window size. The page draws its first text when the fonts are ready, so a late font does not change the width of the name.
- A value button of the bar (the camera angle, the language, the appearance) shows one value and opens a list of the options. A step, lesson or lab change, a press outside and a new window width close an open list and the menu.
- A phone in landscape gets no layout of its own. A message covers the page and asks the reader to turn the phone upright: an icon, "Turn your phone upright" and one sentence, with no buttons. The test is a coarse pointer, a page height of 500 px or less, and a width of 7:4 of the height or more, so an upright phone with the keyboard open, a split screen and a tablet do not get it. Under the message the page keeps its state and the scene stops. When the phone is upright again, the card of the message fades out in 0.15 s and the plain cover stays. Under the cover the page settles: the cover waits 250 ms after the last resize at the size from before the turn, or at most 400 ms. A resize under the message does not refit the camera. When the scene comes back at the size from before the turn, the camera keeps its place, its heading and a zoom of the reader, and the "Fit" button shows again. This is also true when Chrome sends a middle size on the way back. When the final size is different, the camera fits the new size once, with no glide in view, and keeps the ratio of the reader's zoom to the fit. The scene draws two frames, and then the cover fades out in 0.45 s (0.2 s with reduced motion). Chrome on Android sends one more resize with the same window size about 0.5 s later; a resize that does not change the window size changes nothing in the layout or the camera. When it shows, the bar menu, the scene menu, the lesson menu and the sources close. An open tap card stays open under it. The gesture card and the hints wait until the phone is upright.

### Simpler graphics

The switch "Simpler graphics" takes work off a slow or a warm device. The scene then has no cast shadows, no glow and no blur at its edges. In the light theme the difference is small. While nobody touches it, a fast screen gets fewer frames. The size of the picture, the shapes, the signs and the times stay.

- The switch is the last row of the list "Appearance", under the themes. The button of this list has the icon of the theme. Under 640 px the switch is a row of the menu `[☰]`, below "Appearance".
- The scene changes at once, also in a pause, and the list stays open.
- Only the reader turns it on. The page does not suggest it, and an address does not hold it.

[ADR 0034](adr/0034-the-reader-can-ask-for-simpler-graphics.md) gives the reasons and the measurements.

### Sources

Each claim in a step has a quote from a public source. A marker after a paragraph (for example 4.2–4.4) opens the sources view at that quote. The copy icon beside a quote copies the quote, the title of its source and the full link. The "Check now" button in the sources view asks the binary to load each source page and find the quote. The button is there only when the binary serves the page: the binary puts the mark `<meta name="check">` into it. On a static host the view shows the date of the last check, the links and the copy icons. The binary loads only `https` addresses that a lesson file names in double quotes, and it follows up to 5 `https` redirects from them.

Every scene, in the steps and in the lab, runs a simplified model. `web/traffic.js` holds the numbers of the model with rates. A scene with a `story` plays the fixed moments of its lesson file. The page marks each model as "Simplified model", and the note under the mark comes from the lesson. The note groups its facts under "In this model", "Sign in the scene", "In a real system" and "Risk", and its links stand at the end. In the wide layout an open note takes at most half of the text column and scrolls inside, so the step title and the start of the text stay in view. With reduced motion a step with a still picture opens paused: the scene shows one moment of the story, one sentence in the "Watch for" box says what happened, and "Play" plays the story from its start. A scene that opens while the page is paused does the same. A screen reader gets the same sentence as the name of the scene.

## Build and test

```sh
go build -o bin/systems-in-motion .                                       # this computer
GOOS=linux GOARCH=amd64 go build -o bin/systems-in-motion-linux-amd64 .   # a Linux server
go test -race ./...                                                       # the server and the source check
node --test "test/*.test.mjs"                                             # JavaScript tests, no npm
```

## Add a lesson

1. Add `web/lessons/<id>.js`. Use `web/lessons/load-balancing.js` as the model for a lesson with rates, and `web/lessons/transactional-outbox.js` for a lesson with fixed moments. Both have a lab.
   - Each shape in a scene has `about`, the line under its name on the card, and `rows`, the names of the live facts on the card. The words of the rows are in `web/words.js`.
   - Five fields give a shape its furniture. `tables` is the list of the tables on a database, each `{ id, label }`. `shelf: true` gives a service the shelf for its own message. `board` gives a consumer the list board with this title and the ledge for repeated messages. `asks` gives a relay the plate with this title and the last number that it sent. `variants` gives a consumer two texts beside its name, one for each half of a story with a `half`.
   - Each step has `note`, the name of its model note `{ items, links }`. The model notes of a lesson are in `web/lessons/<id>-notes.js`, and `web/lessons/notes.js` holds them all. "The model note of a step" gives the format.
   - `tall: true` keeps the room for the list board over a consumer that has no board, and for the plate over a relay that has no plate, so the camera does not move between two choices of a lab.
   - A scene that plays fixed moments has a `story`. "The moments of a story" gives its format.
   - A scene in which requests wait for a supplier and time out has `calls`. "The calls of a scene" gives its format.
   - A scene in which many requests ask one database at once has a `herd`. "The herd of a scene" gives its format.
   - A scene in which a guard stops requests in front of an application has a `barrier`. "The barrier of a scene" gives its format.
   - A scene with rates can have `breaks`, the id of the server that breaks and comes back in a loop. `MODEL` in `web/traffic.js` holds the times of the loop. It has `still`, the second of its still picture, and its step has `alt`. A step can also have `invite`, the call to press play. It stands after `alt` in the panel, and the label of the scene does not have it. In the lab of rates, the first action of the reader on a still picture makes it the present, and play goes on from it.
   - `summary` has at most 110 characters, so that it fits the two lines of the lesson menu.
   - `trouble` is one line of at most 44 characters on what breaks when the pattern of the lesson is not there. The lesson sheet on a phone shows it.
   - A lesson can have `words`: search words that a reader knows and the lesson text does not use, for example "bezpiecznik". The lesson menu finds the lesson by them and never shows them.
   - A lesson can have a `lab`. "The lab of a lesson" gives its format. A lesson with no `lab` has the "Lab" button off.
2. Name the lesson in each list that knows all lessons. A Node test fails for each one that is missing.
   - `web/lessons/heads.js`: the fields, the names of the steps and the name of the lab that the lists show before the lesson is there. They repeat the words of the lesson.
   - `web/lessons/index.js`: the file in `FILES`, the name in the line that reads `heads`, in the same order, and a section in `course`.
   - `web/lessons/notes.js`: the model notes.
   - `web/hues.js`: the ground of the scene in both themes. The light one has `page`, `floor`, `grid` and `print`, the colour and the strength of the shade under a shape. The dark one has `page`, `floor`, `pool` and `wide`, the size of the pool of light. Both have `wire`: the tone of the copper on this ground, and how much of the ground it covers ([ADR 0033](adr/0033-each-colour-has-one-job.md)).
   - `web/hues.css`: the colours of the page, one block for each theme. `--page` is the `page` of `hues.js`. `--fill` is the button and `--on-fill` its words, `--word` the small headings, `--tint` and `--hem` the box of the key point and its edge, `--paper` the panels, `--quiet` the gray words, and `--shade` the edge of the light page. [ADR 0031](adr/0031-each-lesson-has-its-own-colour.md) says which colours are free.
   - `web/emblem.js`: the emblem, a drawing in a box of 24 x 24. It must be clear at 11 px, its size in the narrow bar of a phone, and it takes its colour with `currentColor`.
   - `web/words.js`: the number of lessons and of minutes on the button of the opening, two times in each language.
   - `PUBLIC` in `test/moments.test.mjs`: the names of the moments, for a lesson with a story. They are a promise (ADR 0025).
   - `TITLES` and `PUBLIC` for the page of text: its title in `tools/pages.mjs`, and its two addresses in `test/pages.test.mjs`. They are a promise too ([ADR 0037](adr/0037-a-lesson-has-a-page-of-text.md)). `FACES` in `tools/pages.mjs` names the step for the preview of a link. Then `node tools/pictures.mjs <id>` takes the pictures.
   - [modules.md](modules.md): a row for each new file. Then `node tools/map.mjs` writes the other columns.
3. Give every claim in the lesson text a source in `sources`. Each source is `{ title, url }`; write the url in double quotes, or "Check now" refuses it. Set `checked` to the date when you checked the quotes: the sources view needs it.
4. Add a `proof` item for the claim to its step: `{ claim, quote, source, part, lead? }`.
   - `source` is an index into `sources`.
   - `part` names the part of the step text that the quote supports: a `body` paragraph index (from 0) or `"takeaway"`.
   - For a quote that supports two parts or more, give a list, for example `["takeaway", 1]`. The order in the list does not matter. The quote then has its marker in each part and one row in the sources view. Do not add a second proof item with the same quote.
   - `lead` is optional. It sets the link to the source page for a quote of more than 8 words. The link uses the first `lead` words (5 when absent) and the last 5 words. A shorter quote goes into the link whole.
   - `web/refs.js` computes the reference numbers from this data. Do not write a number in the lesson.
   - `watch` holds the lines of "Watch for" in both languages, and `when`, one entry for each line: `{ at, ring, set }`. `at` is the name of an event, with seconds after it when the line needs another picture than the one of the event: `"lost-2"`, `"lost-2+2.0"`. `ring` is the `id` of the shape that gets the ring; when absent, it is the shape of the event. `set` holds the values of a lab that the line names. In a lab an entry can be a list, and the first event that the present story has wins. `null` leaves a line plain.
   - `names` of the lesson gives, for each shape and each language, the pattern of the words that mean it in the paragraphs. A step can have its own `names`.
5. Run `node --test "test/*.test.mjs"`. The data tests run for each lesson in `web/lessons/index.js`. One of them allows at most 88 Polish words in the `body` of a step.

### The model note of a step

`items` holds the facts of the note, and `links` holds its further reading. The page draws a group for each kind that has a fact, in the order of the table. A group has an icon and a rail that goes down to its last line, and its name stays at the top of the note while its facts scroll. The order inside a group is the order of `items`.

| `kind` | Heading | What the fact says |
|---|---|---|
| `model` | "In this model" | What the model simplifies or fixes. |
| `sign` | "Sign in the scene" | What a drawn mark means, when only the reader sees it. |
| `real` | "In a real system" | What a real system does and the scene does not show. |
| `risk` | "Risk" | What the pattern does not protect. |

- `head` is the heading of the fact. A note uses a heading once.
- A fact has `text`, `rows` or both. `rows` is a list of `{ label, value }`, for example the numbers of the model. The rows stand side by side when each value has at most 48 characters, and else one under the other. Give the rows short values in both languages or in none, and an even number of short rows.
- `real` beside a `text` is the other half of a pair: what a real system does at this point. It gets the icon and the name of the kind `real`. A fact with `real` has no `rows`.
- `**` before and after words in `text`, `real` or a `value` makes them bold. Mark only the words that carry the fact.
- A link is `{ title, source, url }`. `source` is the name of the publisher.

```js
{
  items: [
    {
      kind: "model",
      head: { pl: "Numer widać tu za wcześnie", en: "The number shows too early" },
      text: { pl: "Numer widać już **na tacy**.", en: "The number is **on the tray** already." },
      real: { pl: "Wiersz dostaje numer **dopiero w tabeli**.", en: "The row gets its number **only in the table**." },
    },
  ],
  links: [{ title: "Deregistration delay", source: "AWS", url: "https://docs.aws.amazon.com/…" }],
}
```

### The lab of a lesson

`lab` holds the controls of the bar and one function, `step(values)`. The function takes the present value of each control and returns a step: `chapter`, `title`, `lead`, `body`, `note`, `watch` and `scene`, as in a step of a lesson, and `alt`. The note is the same for all values.

- A control has `id`, `kind`, `start` and its words. `slider` has `min`, `max`, `name` and `unit`, with the plural forms of each language. `stepper` has `min`, `max`, `name`, `less` and `more`, and `glyph`, the icon beside its number where the bar has no room for the name. `segments` has `title` and `options`, each `{ id, name, title }`, and a visible `name` when it needs one. A line break in the name of an option is a line break on the button.
- `pair` on an option of the test names two settings of that test. It gives the test the comparison. All settings of such a test need stories of one length (`test/pair.test.mjs`).
- `of` names another control. The control then shows only while the value of that control is its own `id`, or the value of `on` when it has one. All controls with one `of` stand in one place, and the controls of one option stand there side by side.
- `lead` in the step is the first line of the text and names the present setting. It keeps the room of two lines, and the low panel of the phone shows both. The sentence of the still picture stands under it and keeps the room of three. `touch` is the first paragraph of `body` for a finger.
- `hand` on a shape says what a click or the button on its card does. `"break"` breaks and repairs a server, and it has a second action that slows it down. `{ set, hint, label }` sets the values in `set`, with `hint` on the hover card and `label` on the button.
- `widest` gives the values that need the most room in the scene. Without it, the scene of the present values sets the frame.
- `tested: true` on a shape gives its name a line in the colour of the lesson. It marks the shape that the present choice tests.
- A lab has no `proof`. The source of a claim in it goes into the `links` of the model note of the lab.

In a lab with stories the control `test` chooses what to check. Each option of it is a **test**, and each test has its own control with the **settings**. The first setting of the first test is a design that fails. A test has two settings or more, and one row of the phone must hold them.

To add a test to a lab:

1. Add it to `tests` in the lesson file, or in `web/lessons/guard-lab.js`. Its settings differ in one thing only, and each one has its own still picture and `alt`.
2. Keep its name short. The names of the tests stand in one row of the phone with replay and pause, so together they have at most 28 characters in each language. `test/lab.test.mjs` holds this limit.
3. Give each setting of the herd lab an `id` that no other test of that lab uses. `TRIALS` in `test/herds.mjs` finds a setting by its `id` alone.
4. When two tests have one `shape`, a click on that shape chooses the first one. On the shape under test there is no `hand`. Compare the shapes in `hand()` for this, as `web/lessons/circuit-breaker.js` does, and not the tests.
5. Write the results by hand in the tests, before you look at what the model gives. The barrier has its table in `test/barriers.test.mjs`. The other labs have theirs in `test/lab.test.mjs`, with the counts, the first values, the words for the second model, the changed setting, the still pictures and the shapes that a click chooses. A failing test names what is missing.
6. Name the test in the paragraphs on the labs under [Mouse and keyboard](#mouse-and-keyboard), and give a reason that the code does not show to ADR 0021.

`test/lab.test.mjs` applies the rules of a scene and of its texts to each combination of the values that the controls allow. A new setting needs the points 1, 3 and 5.

### The moments of a story

`scene.story` holds the story as data. It plays one time and stops at `length`, so the picture of that second must show the result (ADR 0032). All times are seconds of the storyboard, and the page plays them at 0.8 of their speed.

| Field | Meaning |
|---|---|
| `length` | The second at which the story ends. No moment of an order comes after it. |
| `still` | The moment of the still picture. Its step needs `alt: { pl, en }`, the sentence that says what happened. |
| `totals` | The names of the totals in the strip, in order. When absent: `orders`, `messages`, `parcels`, `lost`. `lost`, `skipped`, `doubled`, `missing` and `stray` turn red above 0. |
| `half` | For a story with two variants: the start of the second one, which is the `at` of an order. The totals and the counts on the cards then hold only the present variant, and start from zero with each one. The list board and the numbers go on. The tape has a stop there. Absent for a story with one variant. |
| `legend` | The names of the legend, in order. |
| `breaks` | `{ shapeId: [from, to] }`: the shape is broken between the two times. A shape that breaks more than once has a list of such pairs. A story with no break has `{}`. |
| `looks` | The times at which the relay looks for rows below its line. One look takes 0.6 s. Absent for a relay that records each send. |
| `waits` | From this time on, a look that finds an open row is a wait. The wait ends at the commit of that row. With 0 the relay always waits, so its pause cell stands from the start. Absent for a relay that never waits. |
| `orders` | The orders of the story. The totals and the counts on the cards follow from their times. |

An order has `at`, its start in the story. Its other times count from `at`. A time below 0 comes before the order shows, so its rows are saved from the start. The totals count such a time at `at`.

- `place`: 0 or 1, the place of its rows in the tables and of its parcel. When absent, it is the index of the order. Two orders can use one place, one after the other.
- `slide`: its rows and its parcel start to leave, so that the next half finds an empty place. When absent, they stay to the end of the story.
- `leave`, `dock`, `commit`: the row leaves the service, stands over the table and is saved.
- `gone`: a crash of the service takes the open rows of the order. It stands in place of `commit`. When a message of this order arrives, the total `stray` counts its parcel, and the place of its row turns red. The tape has a stop at this time.
- `sends`: one item for each time that the message goes out. `take` (the relay takes it; absent when the service sends it), `send`, `land` (the broker has it), `out`, `door` (it is at the consumer), `aside` (the consumer puts a repeated message aside). A message that a crash destroys has `lost` and `gone` in place of the times that it does not reach. The list is empty for a message that the relay never takes.
- `records`: one item for each time that the relay records the message as sent. `show`, then `land`, or `lost` and `gone`.
- `missing`: the empty place of the parcel shows its number. For an order with no `sends`, this is the end of the look that passes its row, and the total `skipped` counts it. The total `missing` counts each such place.
- `deliveries`: the broker keeps the message until the ack, and sends a copy for each item. `sends` then holds only the way to the broker: `take`, `send`, `land`. A delivery has `out` and `door`. A delivery with `enter` (it goes in) or `aside` (the consumer puts it aside) waits at the door until that time.
- `parcel`, `number`: the two writes of a delivery in the database of the consumer, the parcel and the message number on the list. Each has `open` (the write starts), and then `commit`, or `gone` (a crash takes the write). Two equal `commit` times are one transaction.
- `ack`: `{ send, land }`. The ack leaves the consumer after its work, and lands at the broker. The broker keeps the message until then.

The number on the plate and the places of the line follow from `land` and `slide`. The rows have boxes when an order of the story has `records`. The list board shows the saved numbers. With `deliveries`, a parcel and a number count at their `commit`. The next parcel of an order stands beside the saved one, and it takes the place of one that a crash took.

`test/rules.mjs` holds the rules for this data, for the steps and for the labs, for example that a broken shape sends nothing, that each move has a link, that the relay takes no row above its line, and that the ack leaves after the work.

### The calls of a scene

`scene.calls` holds the arrivals and the settings of a story. `web/outage.js` computes every other moment: who waits, each timeout, each change of the breaker and each answer. All times are seconds of the storyboard, and the page plays them at 0.8 of their speed. The totals count from the start of the story.

| Field | Meaning |
|---|---|
| `length`, `still`, `legend` | As in a `story`. |
| `price`, `status` | The arrival times of the requests that need the supplier, and of those that do not. The copies get the requests in turn. |
| `silent` | `[from, to]`: a call that starts in this time gets no answer. |
| `slow`, `drag` | `[from, to]`: a call that starts in this time gets its answer after `drag` seconds. |
| `atOnce` | The limit of calls at the same time in one copy. A price request over it makes no call and gets the backup rate at once. The scene draws one socket with one dot, so use only 1. |
| `start` | `row`: the results that the breaker knows at the start. `open`: the breaker starts open, with this pause left. |
| `totals` | The names of the totals: `real`, `backup`, `waited`, `failedTrials`, `needless`. The last three turn red above 0. |
| `harm` | The names of more totals that turn red above 0. With `backup` in it, each backup rate at a buyer is a red event. |
| `places`, `timeout`, `pause`, `window`, `minimum`, `ratio`, `answer` | Settings. When absent, the value of `MODEL` in `web/outage.js` applies. |
| `opening` | Seconds that a tag stands longer in its place after its timeout opened the breaker, so that the blade moves alone. |
| `lost` | The arrival times of calls that get no answer outside the silence. |

The scene gives the copies and their breakers: each shape of the kind `desk` is a copy, and a `breaker` has `of`, the id of its desk. A `clients` shape with `rail: true` has the shelf for the last two answers. A `carrier` has `mute` and `lazy`, the words that its label shows while it gives no answer and while it is slow.

Two requests can wait in front of a service: the first one at the step, and the next one behind it. A test in `test/calls.test.mjs` refuses a third one in a lab, and a second one in a step.

### The herd of a scene

`scene.herd` holds the arrivals and the settings of a story. `web/herd.js` computes every other moment: each expiry, who asks the database, who waits and where, and each answer. The times and the totals follow the rules of `calls`. With `half` the second variant starts with a cut, and the totals count only the present variant.

| Field | Meaning |
|---|---|
| `length`, `still`, `half`, `legend` | As in a `story`. |
| `lists` | The times when a request for the list reaches the cache. |
| `orders` | The times when an order reaches the database. An order never asks the cache. |
| `fresh` | Seconds for which the first list is still fresh. When absent, the cache starts empty. Each stored list lives `life` seconds. |
| `rule` | `each` (default): each request with no fresh list sends its own query. `one`: one query runs at a time, and the other requests wait at the cache. |
| `old` | Seconds for which a list may be served after its time. The default is 0. |
| `breaks` | The restarts of the database: `{ t, spread, seed }`. The four apps lose their answers at `t`. Each asks again after `base` seconds and a random extra of up to `spread` seconds. One `seed` always gives the same waits. |
| `hang`, `stop` | Seconds that the first query takes in place of `query`, and the timeout in the database after which a query starts again. A query that takes longer than `query` fills no podium. After `query` seconds it has the clock sign, and the label of the database shows the word of `stuck`. |
| `limit`, `then` | Seconds after which requests at the cache stop waiting: `one` sends one more query, `all` lets each request ask. |
| `totals` | The names of the totals: `asked`, `stood`, `delayed`, `stale`, `own`, `renewed`, `last`. `delayed` turns red above 0. `renewed` is the time in seconds from the first query to the first new list. It turns red when it is longer than `hang`. `last` is the time in seconds from the first failure to the last answer to an app that lost its connection, and it never turns red. Both times show – until their moment, but the still picture shows them at once. |
| `query`, `order`, `own`, `way`, `walk`, `late`, `life`, `base`, `away`, `apps` | Settings. When absent, the value of `MODEL` in `web/herd.js` applies. |

The scene has three shapes: `clients` with `rail: 4`, a `cache` and a `db` with `bays`, the number of its places: 2 or 4. The rail has four slots for the answers. `bar` gives the cache the bar for the time of its list, and `ledge` gives it the ledge for the requests that wait. The `db` has `mute`, the word that its label shows during a restart, and `stuck`, the word for a query that hangs. The ledge and the bench of the database have three spots each, and a test in `test/herds.test.mjs` refuses a fourth request.

### The barrier of a scene

`scene.barrier` holds the changes of the list and the settings of a story. `web/barrier.js` computes every other moment: the message, the wave of cards, who passes the guard, when the barrier moves, what the application stores and each answer. The totals count from the last change of the list on, or from `half` on. At `half` the picture of the first variant fades into the second one.

| Field | Meaning |
|---|---|
| `length`, `still`, `half`, `legend` | As in a `story`. |
| `changes` | The times when the list leaves the cache. The message, the old lists and the questions follow. A negative time starts the story inside a wave. |
| `asks` | The times when all pages ask, for a story in which the message came before. |
| `orders` | The times when an order leaves the pages. An order passes beside the guard. |
| `halves` | The asks and the group of each half. Each half is a run of its own, so no query of the first one acts in the second one. |
| `group` | What the guard takes as the same: `none` (default: no guard), `one`, `language` or `page`. |
| `key` | What the cache takes as the same: `one` (default), `language` or `page`. Pages 1 to 3 are `EN`, and 4 to 6 are `PL`. |
| `cache` | `shared` (default), `own` for a cache in each of three copies, or `none`. For the numbers in the notes. |
| `threshold`, `guards` | How many requests pass with no check, and the number of guards. Two guards have three pages each, and each one counts by itself. |
| `hold`, `again` | Seconds for which the guard holds a request before it sends it away with a 503 (0: at once), and seconds after which the page asks again (0: never). |
| `fault`, `cleanup`, `timeout` | What happens to the first query: `error` or `hang`. With `cleanup` the barrier stays down after an error. After `timeout` seconds the next request passes. |
| `totals` | The names of the totals: `reached`, `asked`, `delayed`, `vain`, `halted`, `knocks`, `empty`, `final`. `delayed`, `vain` and `empty` turn red above 0. `final` is the time in seconds from the question to the last page with a new list. It shows – until then, but the still picture shows it at once. |
| `query`, `longer`, `order`, `walk`, `way`, `look`, `lift`, `send`, `call`, `read`, `notice`, `late`, `cooldown`, `hang` | Settings. When absent, the value of `MODEL` in `web/barrier.js` applies. `longer` is what the query for the `EN` list takes more. |

The scene has the shapes `pages`, `barrier`, `app` and `db`, and they stand in a column. A scene with no guard has no `barrier`, and the others keep their places. `tongues` gives three windows a round top. The `barrier` has `bar`, the bar of its rest in the kerb, `plates`, `counter`, and `copies: 2` for two guards. The `app` has `niches`: 1 or 2. The `db` has `bench: 5`, the small drum with a bench of five spots, and `stuck`. A link can have `by`: it then starts and ends at the `doors` of that name on its two shapes, and not at their nearest ports.
