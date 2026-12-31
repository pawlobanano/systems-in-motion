# Systems in Motion

An interactive course on system design. Each lesson is a live isometric 3D model of a system that the reader steps through. A lab lets the reader change the system and see what follows. The texts are in Polish and in English.

The page is plain JavaScript modules in `web/` with a copy of three.js. A small Go binary serves them, and any static host can do the same. There is no npm, no build step and no dependency to install.

## Commands

You need Go (the version in `go.mod`) and Node 22.15 or later.

```sh
go run . -dev                       # http://localhost:8585 from disk: reload the page to see an edit
go run . -dev -addr localhost:9000  # the same on another port
node --test "test/*.test.mjs"       # all JavaScript tests, some seconds
go vet ./... && go test ./...       # the server and the source check
node tools/look.mjs guard/2         # a picture of step 2 of the lesson "guard"
node tools/map.mjs                  # writes the columns of docs/modules.md from the code
node tools/still.mjs                # makes the pictures of the scene that the site carries as files
node tools/pictures.mjs             # makes the pictures of the pages of text in docs/pictures/
node tools/icon.mjs                 # makes the icons of the application from docs/media/icon.svg
node tools/site.mjs                 # makes the commit that goes out and prints its hash; it pushes nothing
```

A change is done when both test suites pass **and** you looked at a picture of each scene that it touches.

## See a scene

Node has no WebGL, so no test draws a frame. **A black scene passes all tests.** `tools/look.mjs` starts the server and an installed Chrome or Chromium, takes the pictures into `bin/look/` and stops both.

```sh
node tools/look.mjs                              # each step and each lab, and sheet.png with all of them
node tools/look.mjs guard --phone --light --pl   # one lesson on a phone, light theme, in Polish
node tools/look.mjs guard/2 --simple             # the same step with simpler graphics
node tools/look.mjs guard/2@4.5                  # second 4.5 of the story
node tools/look.mjs "guard/lab?guard=twice@6"    # a lab with a setting; an address of the page works too
node tools/look.mjs start --flat                 # a browser with no WebGL
node tools/look.mjs guard/2 --moments            # the events of the story with their seconds, no picture
```

- It prints the errors of the page, also those of a shader, and ends with exit code 1. An empty error list does not prove a good picture: open the file.
- For a change in a shared module (`kit.js`, `world.js`, `layout.js`, a style sheet) open the sheet of the desktop and the sheet of the phone.
- Look at a change of a light or a pass two times, with and without `--simple` ([0034](docs/adr/0034-the-reader-can-ask-for-simpler-graphics.md)).
- `--help` lists the other options.

## Where things are

| Question | Place |
|---|---|
| How do the parts work together? | [docs/architecture.md](docs/architecture.md) |
| Which module does this, who uses it, which test reads it? | [docs/modules.md](docs/modules.md) |
| Why is it like this? | [docs/adr/](docs/adr/README.md) |
| What does this word mean? | [GLOSSARY.md](GLOSSARY.md) |
| How do I add or change a lesson, a lab, a test in a lab, a moment? | [the steps of the work](.claude/skills/add-lesson/SKILL.md), [the format of the data](docs/guide.md#add-a-lesson) |
| How does the page behave for a reader? | [docs/guide.md](docs/guide.md#use) |
| How does the site go out? | [docs/publish.md](docs/publish.md) |
| What did each version bring? | [CHANGELOG.md](CHANGELOG.md) |
| Whose work is in here, with which licence? | [CREDITS.md](CREDITS.md) |

`web/lessons/` holds the content. `web/libs/` and `web/fonts/` hold the work of other people: leave them as they are.

## Rules of the code

Each rule has a reason in its ADR. Read it before you go against the rule.

- **No comments.** Names and small functions carry the meaning. The reason for strange code goes into an ADR ([0002](docs/adr/0002-no-comments-in-source.md)).
- **No dependency and no build step.** Use the platform, the Go standard library and the three.js that is here ([0001](docs/adr/0001-one-offline-binary-no-build-step.md)).
- **One module, one job.** Only `app.js` connects modules, and no module imports it. A module gets what it needs as arguments. Delete dead code in the same change ([0015](docs/adr/0015-small-modules-with-one-job.md)).
- **The rules of a scene load no three.js.** They compute all moments first. A pose follows from the time alone, and a drawer turns it into a picture ([0020](docs/adr/0020-a-story-is-data-behind-the-traffic-seam.md)).
- **A lesson names shapes and links, no position.** `layout.js` computes the places ([0014](docs/adr/0014-layout-is-computed.md)).
- **A change of the picture asks for a frame** with `world.ask()`. A scene at rest draws nothing ([0011](docs/adr/0011-scene-draws-only-on-change.md)).
- **A claim in a lesson has a quote from a source.** The sources decide what is correct ([0016](docs/adr/0016-lesson-model-is-simplified-and-sourced.md)).
- **A look or a gesture follows the design rules** ([0017](docs/adr/0017-ui-and-ux-design-rules.md)). For example: the scene explains itself, one gesture has one job, reduced motion stays calm.
- **Each text of the page exists in both languages**: in `words.js`, in `news.js`, or as `{ pl, en }` in a lesson.
- **Documents and commits.** Short sentences, plain verbs, the present state only. One file holds a fact and the others link to it. Commits are Conventional Commits with a subject of 50 characters at most.

## Traps

- **The names of events are a promise.** They stand in addresses that people keep, for example `?at=breaker-opens`. A new kind of event, a new rank or a changed time can rename others. `PUBLIC` in `test/moments.test.mjs` lists them: a change there breaks links ([0025](docs/adr/0025-a-link-opens-a-moment.md)).
- **The text comes before the engine.** One static import that leads from `app.js` to three.js makes the text wait for the scene. `test/early.test.mjs` finds it ([0024](docs/adr/0024-the-text-comes-before-the-engine.md)).
- **A new module goes into two lists.** One is a `<template>` in `web/index.html`: `first` for the first view, `engine` for the modules behind three.js. The other is `docs/modules.md`: add a row with the name and the job, then run `node tools/map.mjs`. A lesson file needs only the row. Tests name what is missing.
- **A new test can change the map too.** Run `node tools/map.mjs` after it.
- **A paused scene keeps the old picture** when a change does not ask for a frame. It looks like a change with no effect.
- **The order of the key listeners matters** across modules: the wheel and the tour take the keys before the page ([0004](docs/adr/0004-wheel-and-tour-own-key-capture.md)).
- **The pictures of the scene that the site carries are files.** After a change of a material, a light, a state colour, or the first frame of the opening, run `node tools/still.mjs`. It writes `web/still-*.webp`, `web/preview.jpg` ([0026](docs/adr/0026-the-course-opens-with-a-story.md)) and the four `web/screen-*.jpg` of the installation window. These four show the bars too, so a change of the bars makes them old. Run `node tools/pictures.mjs` for the pages of text, also after a change of a shape or of a name in a scene ([0037](docs/adr/0037-a-lesson-has-a-page-of-text.md)). The pictures and films of `README.md` in `docs/media/` show the scene and the tape too. No tool in the repository makes them: take them again by hand, or leave them and say so in the commit.
- **Each colour has one job.** Blue is only for what travels and for time, and copper only for wires and contacts. `test/roles.test.mjs` stops a new blue ([0033](docs/adr/0033-each-colour-has-one-job.md)).
- **The address of a source stands in double quotes** in a lesson file. The server looks for exactly that text.
- **A lesson colour stands in two files.** `web/hues.css` colours the page and `web/hues.js` the ground of the scene, and `page` must be equal in both. An element with `data-lesson` takes the colours of that lesson, so a style uses `var(--fill)`, `var(--word)` and `var(--tint)` and no hex value ([0031](docs/adr/0031-each-lesson-has-its-own-colour.md)).
- **The layout has three forms**: wide, phone and low. A style that works in one can break another. The `media` attributes in `web/index.html` are the only place with their limits.
- **The version stands in three files**: `web/version.js` for the page, `CITATION.cff` and the top of `CHANGELOG.md`. A release changes all three, and `web/news.js` when a reader can notice the change ([publish.md](docs/publish.md#a-version)).
- **A worker outlives its site.** An installed course asks `web/worker.js` for good. Never rename this file, never publish without `node tools/site.mjs`, and keep its word `take`. The old version writes the record `sim:return` and the new one reads it, so its fields keep their names and their meaning ([0036](docs/adr/0036-an-installed-course-keeps-a-snapshot.md)).
- **`web/.nojekyll` looks useless and is not** ([publish.md](docs/publish.md)).
