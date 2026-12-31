# An installed course keeps a snapshot

A person who installs the course expects it to start from the device, also with no network. A service worker makes this possible. It keeps a **snapshot**: all files of one version, each one checked with its SHA-256. It answers from the snapshot first, so a start needs no network and never mixes two versions.

A worker is a promise with no end date. It answers for the site before the site can say a word, and it stays on the device when the site no longer names it. So it runs only where a reader gets something for it, and the way out is ready.

## Who gets the worker

`web/offline.js` starts `web/worker.js` in the window of the installed application and at the event `appinstalled`. A reader in a tab who never installs keeps the plain site: each new version at once, and no copy on the device.

| Place | Worker | Reason |
|---|---|---|
| The application in Chromium and in Firefox | Yes | |
| A tab of a browser that has the application | Yes | The worker answers for an address, not for a window. |
| Safari, and all browsers on an iPhone | No | WebKit bug 332764 reports that an application in the Dock with a worker starts for good on the HTML of its first start. |
| The page of the Go binary | No | Its files are on the device already. The mark `<meta name="check">` tells. |

`navigator.vendor` tells WebKit from the other two engines. The HTML standard sets one value for each engine, so this needs no reading of a user agent string.

## The list of files

- `node tools/site.mjs` writes the list when the site goes out ([publish.md](../publish.md#publish-a-change)). It reads the files of the commit from git, puts their hashes into `worker.js`, and makes the commit that the host gets. So nobody can forget the list, and an edit of `web/` needs no command.
- `web/worker.js` in the repository has an empty list. Such a worker answers nothing, and everything comes from the network.
- The list has each file that the running course can ask for. It leaves out what only other programs ask for: the picture of a shared link, the pictures of the installation window and the licence files. It also leaves out the pages of text with their pictures ([ADR 0037](0037-a-lesson-has-a-page-of-text.md)). The tool changes `index.html` before it makes the hash of that file.
- The name of a snapshot is `sim:<address of the site>#<version>`. A worker deletes only names with its own address. All projects of one account share one host and its storage, and a second copy of this course can be one of them.
- The worker answers for the address of the folder and for `index.html` with the same file. It leaves each address that is not in the list to the browser. So a course at the root of a host does not answer for the other projects there.
- The worker reads a kept file whole before it answers. Chrome 159 can pass a file straight from the storage to the page. It then sometimes cancels some modules, and the page does not start: 3 to 7 times in 100 starts here. With whole files it did not happen in 770 starts, and a start takes the same time.
- An installation asks for each file past the cache of the browser. When one hash is wrong, for example in the first minutes after a publication, the whole installation fails. The old snapshot stays, and the browser tries again at the next start.

## A new version

- The browser looks for a new `worker.js` at each start. The page also asks when it comes back to the front after a day or more. An application on a phone can stay open for weeks.
- The new version fills its own snapshot and then waits. It takes over by itself when all windows of the course are closed.
- While it waits, a row in the lesson list says so. A press sends the word `take` to the waiting worker, and then the page loads again one time at the same address. Nothing else tells of the version, and the page never loads again without a press.
- The new worker takes over when the old one has no more work. This takes about a second, but on a busy computer Chrome 159 took 30 seconds. So the page shows the sign that a lesson loads, and it waits 35 seconds at most. Then the list opens again with the row. A reader who goes to another place ends the wait.
- An old page sends `take` to a newer worker. So each future worker must know this word.
- One press replaces the version for all windows. Another open window keeps its loaded page, and its row stays. A press there only loads the page again.

### What is new

The version in the foot of the lesson list opens a card over the list. The card has one to three lines about the last version that a reader can notice, in the language of the page, and a link to all versions. It works offline. Nothing points to it: no dot, no message and no window. The version matters only to the reader who asks.

- `web/news.js` holds the lines in both languages. A version with repairs only leaves them as they are, so the card keeps the number and the date of the last news.
- The card has a close button. `Esc`, Back and a tap beside it close it too. It has no button "OK", because there is nothing to agree to.

## An address that the snapshot does not know

A shared address works ([ADR 0025](0025-a-link-opens-a-moment.md)), also when it names a lesson that is newer than the snapshot. So the page looks for a new version before it says that the address is not in the course. It shows the last place of the reader and the sign that a lesson loads.

- With a new version, the page takes it and loads again at the wanted address. This is the one load with no press: the reader asked for this address. The sign stays until the new worker takes over, with the same limit as for the row.
- With no new version, the sentence comes after one answer of the network. A dead network fails at once, and one that never answers gets 4 seconds. The files of a new version get 30 seconds.
- After that load the page does not look again, so it cannot go round in a circle.
- A reader who goes to another place in the meantime ends the search. The page then stays there, also when the new worker takes over later.

## A version that does not start

A waiting version stays in the background when the page loads again. So a plain load would keep a reader on a version with a fault, also after its repair is out. The buttons "Load again" call `reload()` in `web/index.html`. It sends `take` to the newer worker, or looks for one first, and then loads the page. After 10 seconds it loads the page in any case. The function stands in the HTML in old JavaScript, because it must work when no module does.

## The way out

A worker outlives its site. When `worker.js` is gone from the host, Chrome keeps the old worker, and the reader keeps the old course for good. So the address `worker.js` must always answer with a worker.

`node tools/site.mjs` puts `tools/leaving.js` there when the commit has no worker of its own, for example a version from before it. The leaving worker takes over at once, deletes the snapshots and removes itself. The next start is the plain site. When the browser still keeps the modules of the last ten minutes, they register the leaving worker one more time. It then stays, but it holds no files and answers nothing.

## The storage

A browser can delete the data of a site when the device is full. In the application the page asks Chromium to keep the snapshot and the saved steps, with `navigator.storage.persist()`. Chromium decides without a question to the reader. Firefox shows a question, so the page does not ask there.

## Considered options

- No worker: rejected. The application then shows an error page with no network.
- A worker for all readers: rejected. A reader in a tab then gets each new version one start late, downloads the whole course, and has a worker that outlives the site.
- Network first, with a copy of what came: rejected. It holds files of different days, and one changed name of an export stops the page. It also waits for a network that never answers.
- An old copy at once and a new one in the background, file by file: rejected. The next start then mixes two versions, because the names of the files never change.
- A page that only says "no network": rejected. It has the same life as a full worker, and the whole course is only about 1.2 MB on the way.
- The list as a file of the repository: rejected. Each edit of `web/` then needs a command, and a copy of the course with another address breaks its own list with no sign.
- `skipWaiting()` at the installation: rejected. An open page of the old version then gets files of the new one.
- A message over the page about a new version: rejected. The version does not matter in the middle of a lesson.
- A worker in Safari with a repair for the old HTML: rejected. Nobody has tested an application in the Dock with it, and a reader cannot repair one that stays old.

## Consequences

- Each version costs an installed reader one download of all files, because GitHub Pages gives each file a new mark at each publication.
- Publish only with `node tools/site.mjs`. A site that goes out without it has the empty list: the course works, but not offline.
- `worker.js` never changes its name, and it has no import. The browser reads an imported file from its cache, so a new list could come late.
- The two lines `const VERSION` and `const FILES` stay as they are. The tool fails when it does not find them.
- A reader who removes the application keeps the worker in the tabs of that browser. The row tells of new versions there too.
- An address with an unknown step, moment or setting of a known lesson starts no search. The page opens the nearest thing that it has, and the row offers the new version.
- An application in Safari needs the network for a start.
- An application in the Dock can start one time with the old HTML and the new modules, also with no worker. When the page does not start, the button "Load again" repairs it, so the page compares no versions.
- No test of the repository runs a worker in a browser. `test/worker.test.mjs` runs the file with a false browser around it.
