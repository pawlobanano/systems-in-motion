# Small modules with one job, and only app.js connects them

The page is many small modules in `web/`, each with one job (ADR 0002). `web/app.js` connects them and holds only the shown step. Each other state of the page has one owner: `settings.js` the language, the view, the theme and the graphics choice, `pause.js` the pause, `whereabouts.js` the place and the lab values, `engine.js` the world and the diorama. No module imports `app.js`. A module gets the state that it needs as arguments, as getters at creation or as callbacks. So a module that imports nothing can have a Node test (ADR 0001). The tests of `app.js` run it with a stand-in for the page and for `world.js` (`test/page.mjs`).

The rules:

- A module hides more than it shows. A file that is about as complex as its interface only moves code, so the page does not get it.
- A seam needs two real adapters. A seam with one adapter has nothing that varies. The traffic of a scene is such a seam (ADR 0020).
- The box of the hidden `#frame` element is the only layout switch. The `media` attribute of `compact.css` in `index.html` decides when the box shows, and JavaScript holds no breakpoint numbers.
- Dead code goes in the same change: unused exports, functions, CSS rules, UI strings and files. An export that only a test reads goes too, because a test uses the public interface.

## Considered options

- All the page logic in one `app.js`: rejected. A test of one rule then has to run the whole page.
- A pure table for the key handler: rejected. The real faults sit in the order of the key listeners across modules, and a table hides them (ADR 0004).
- The change of a step in a module of its own: rejected. It calls more than twenty parts in a fixed order, so its interface would be as large as its code. The same goes for the list of the hints.
- A separate framing module: rejected. The fit already lives in `World.focus`, and its `trial` mode serves the second caller, the spread choice of `Diorama`.
