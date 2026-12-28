# The text comes before the 3D engine

three.js and the modules that draw with it are more than half of the first download. The text does not need them. So `app.js` imports only modules with no three.js, and it draws the bar, the text, the totals and the dock. Then it loads `world.js`, `diorama.js` and `glass.js` with `import()`, and the scene comes in on its own place. On slow 4G with a CPU four times slower the text shows after 2.3 s and the scene after 6.5 s. With one import graph the text waits for the scene.

The seam is the pair `world` and `diorama` in `web/engine.js`. `web/understudy.js` fills it until the engine is there. It plays the same runs (`web/runs.js`) with no picture, so the totals, the legend and the tape are right from the first moment, and nothing changes its place when the scene comes.

The rules:

- The state of the page is in no part of the engine. When the scene comes, it shows the step, the pause and the lab values of that moment. So no press is lost, and nothing has to be played again.
- The engine starts to load 0.15 s after the text is drawn. Its start blocks the page, and by then the text is on the screen. The `modulepreload` links of all its modules go out as soon as the early page stands. The two files of three.js are the last ones, because they are more than half of the bytes and the small modules would wait behind them.
- The modules of the first view stand in a `<template>` of `index.html`, and those of the engine in a second one. A script behind the style sheets puts the first list into the head. So the first paint does not wait, and the chain of imports costs one round trip in place of six. The first action comes 0.7 s earlier with it on slow 4G.
- A lesson loads when it is needed. The lists, the search and the bar know each lesson by its head in `lessons/heads.js`. `ahead.js` asks for the lesson of the address while the early page still loads. When the text stands, the page asks for the lesson of the next place, and after the scene for all the others.
- A place whose lesson is not there yet does not show. The page stays at the last place, says that the lesson loads, and changes when it is there. A push to such a place finds no page. A browser keeps the failure of a module until the page loads again, so the message about a lesson that did not load has a button for that and no second try.
- The shapes of a model are made at its first use. On a CPU four times slower the scene comes 0.2 s earlier with it.
- A press that needs the picture (the scene menu, the hints) waits, and the last one runs when the scene is there.
- The model notes load after the scene, because they stand behind a button. A press from before that asks for them at once and opens the note when it comes.
- The shapes rise from the floor at once. The camera stands in its place from the first frame, so nothing flies in beside a text that the reader has started.
- A static import that reaches three.js from `app.js` brings the wait back. `test/early.test.mjs` finds it.
- When the engine does not load, the text stays, and a message in the place of the scene says what to do.

## Considered options

- An early page with no totals and no tape: rejected. They change the free room of the scene and the height of the dock, so the page jumps when they come.
- A queue of the presses: rejected. The state already holds their result.
- The engine starts to load before the text is drawn: rejected. On slow 4G the scene comes 0.1 to 0.3 s earlier. On a fast line the start of three.js then holds the text back for half a second.
- The two files of three.js asked for in the head: rejected. On one connection they stand before the modules of the first view, and the first action comes 2.6 s later.
- The comparison, the lists, the tour, the opening, the runs and the looks of the other lessons after the scene: rejected. Each one is under 10 KB, so it wins less than 0.1 s, and each one needs its own wait.
- The two Polish font files only for a page in Polish: rejected. A page in English wins less than 0.1 s.
