# The lesson list offers the installation

A browser can install the course as an application: an icon on the device and a window with no browser bars. Few readers know the command for it, and many readers do not want it. So the page offers it in one quiet place: a link in the foot of the lesson list. One hint points to the link, one time ever.

## The link

The link stands in the foot of the list, between the sentence about the course and the author. These lines are about the course as a whole, and the installation is one of them. It has the size and the colour of its neighbours, so it does not look like a lesson. It is a button in the look of a link, because it opens no page.

The foot is in the lesson menu and in the lesson sheet, so the place and the hint are the same in each window. In the menu the foot scrolls with the lessons.

The words say "course" and not "application", because an application is a thing in the scenes of the lessons.

The link shows only while a press on it leads to an installation. `web/install.js` knows this:

| Browser | The link | A press |
|---|---|---|
| Chrome, Edge and other Chromium browsers | From the event `beforeinstallprompt` on | Opens the window of the browser |
| Safari on an iPhone, an iPad and a Mac | Always, on a Mac from Safari 17 on | Opens a card with the steps by hand, because Safari has no call for it |
| Firefox and all others | No link | |
| The window of the installed application | "Share the course" in its place ([ADR 0038](0038-the-chain-sends-what-is-on-the-screen.md)) | Passes the address of the course on |

- `install.js` listens at its top level, and `app.js` imports it with a static import. So the event cannot come before the listener. `preventDefault()` keeps Chrome on Android from its own offer, so the reader gets one offer and not two.
- One event gives one question. After a refusal Chrome sends a new event at once. The link waits half a second for it and then goes away.
- `appinstalled` takes the link away. A change of `display-mode` does too, because Chrome on a computer moves the open tab into the new window with no reload. `fullscreen` is not in the test: Firefox gives this mode to a normal window on the full screen.
- An iPad says that it is a Mac. Only its touch points tell them apart (`web/safari.js`).
- The words after the dot say what the reader gets in this browser. Safari has only the window, so they make no other promise there ([ADR 0036](0036-an-installed-course-keeps-a-snapshot.md)).
- A new version has a row of its own, and it does not scroll with the lessons. In the lesson sheet it stands above the foot, in the lesson menu under it. It comes seldom, and it is useful at that moment, so it may take the room.

## The card for Safari

The card has the exact names of the buttons in Safari 27, in the language of the page. The share sheet of an iPhone and of an iPad opens with four buttons and no list. So "View More" is a step of its own. The small lines give the other names and places in iOS 26. It has no picture of Safari, because the place of the buttons changes with the version and with the layout that the reader chose. It says that the application starts with no saved steps: Safari gives an application its own storage. It gives no limit of days for the storage of a tab, because this rule changes from version to version.

## The hint

The hint waits until the reader has opened each step of one lesson and goes on to another place. Then the reader knows the value of the course. It comes after 4 quiet seconds, only while the link shows, and only when the story has 5 more seconds. At the end of a story it goes away. A press on it opens the list, scrolls to the link and puts the focus and a ring on it. In the menu the link stands under the last lesson, so without this a reader sees only lessons. `ever` in `web/tips.js` counts it as known from its first second, so no reload brings it back. A press on the link ends it too.

## The manifest

- `id` is the whole path `/systems-in-motion/`. A browser reads a short `./` from the root of the host, and all projects of one account share that host.
- `orientation` is `portrait`. An Android phone then keeps the application upright. Android ignores it on a large screen from version 16 on. An iPhone ignores it too: there the application turns, and the turn message shows ([ADR 0008](0008-no-landscape-layout-on-phones.md)).
- The two colours are the ground of the dark theme, because the page is dark for a reader with no saved theme. A manifest holds one colour for all readers.
- The icon fills its whole square. The pin and the knot stay in the circle that no mask cuts, and a mask can take only a part of the cloth and of the wall. So one picture of 512 px serves as `any` and as `maskable`. `node tools/icon.mjs` makes the files from one source.
- The four screenshots give the large installation window of Chrome in place of the small one: one for a computer and three for a phone, each one from another lesson. `node tools/still.mjs` takes them. Chrome draws the rest of this window.

## Considered options

- A bar, a popup or a button in the top bar: rejected. It asks for a decision before the reader knows the course, and it takes room from the scene.
- A row with a tile that stays under the lessons: rejected. It looks like one more lesson, it covers a part of the list, and it asks again at each opening.
- A row in the menu `[☰]` and a line in the card of the keys: rejected. From 640 px there is no `[☰]`, and on a touch screen `?` opens the card of the gestures. So a tablet needs a third place, and the hint needs three texts.
- An action on the last page: rejected. It comes when the course is over.
- An option in the scene menu: rejected. All its options act on the scene.
- The listener in the inline script of the head: rejected. A static import is early enough, and the script would hold a second owner of the event.
- `navigator.install()` and the element `<install>`: rejected. Only Chromium on a computer has them, so they would be a second way beside the event.
- A link in Firefox: rejected. It has no event. On Windows and on Android the browser has its own button, and on a Mac it has no installation.
- A text on an iPhone that asks to install before the storage of the tab goes away: rejected. The time depends on the version of Safari.
- A `short_name` of 12 characters, for example "In Motion": rejected. It is whole under the icon, but a reader who has many applications types the first letters of the name, and the search then finds nothing.

## Consequences

- A content blocker can cut `<link rel="manifest">` out of the page, for example the lists "Annoyances" and "Mobile App Banners" of AdGuard on Android. The event then never comes, and the link does not show. The page does not work around it: the reader chose the blocker.
- The page of the program on `localhost` has the link too. An application from there opens only while the program runs.
- A new icon after a release needs a new file name, because an installed application on a computer keeps the picture of an old address. An iPhone keeps the first icon for good.
- On an iPhone the lower part of the bottom bar lies in the zone of the home indicator. We accept this: a tap there hits the right button, and iOS hides the indicator while the page is still. With `viewport-fit=cover` the page could keep the zone free, but the scene and the text would lose 34 px of height.
- In a small window on an iPad the three window buttons cover the emblem of the lesson button. We accept this, because iPadOS gives the page no value for their place. The full window has no overlap.
- No test and no tool of the repository shows the window of a browser. A change of the manifest needs a look in a real browser ([publish.md](../publish.md#the-application)).
