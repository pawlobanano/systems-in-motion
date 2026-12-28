# One offline Go binary, no build step

Systems in Motion is one Go binary that embeds `web/` and serves it with no network access. The front end is plain JavaScript modules: three.js is a copy in `web/libs` and loaded through an import map. There is no npm, no bundler and no build step. With `-dev` the binary serves `web/` from disk, so an edit needs no new binary. The folder `web/` alone is a full site for a static host such as GitHub Pages. Only the check of the sources needs the binary.

## Considered options

- A bundler with npm packages: rejected. It adds a toolchain to keep current and a build before each test.
- One file with all the modules, made by the server: rejected. Only the first load on a slow link gets faster. Each later load parses all the text again and takes about three times as long, and the modules lose their addresses in the developer tools.
- Modules that the browser finds one import at a time: rejected. The chain is six levels deep, and each level costs a round trip. `index.html` lists the modules, and ADR 0024 gives the rules. The four fonts have a `preload` link: the text waits for them, and with the links it comes 0.3 s earlier on slow 4G.
- A minified three.js: rejected. The npm package has no minified build, so it needs a build step.
- The name `web/vendor` for the work of other people: rejected. Go leaves each folder `vendor` out of a module, so `go install` gives a program with no 3D scene and no error. `assets_test.go` stops this name.
- A page that asks the server if it can check its sources: rejected. On a static host the question is a failed request in the console. The binary puts the mark `<meta name="check">` into the page, and the page shows the button only with the mark.
- Addresses with a hash on the static host too: rejected. They need a build step. GitHub Pages lets a browser keep a file for ten minutes, so for that time after an update a visitor can have old and new files together. When the page then does not start, it says so and asks the visitor to load it again in a few minutes.

## Consequences

- JavaScript tests run with `node --test` only. Node can import a module that imports nothing or only relative files. Node cannot import a module that imports `three` through the browser import map. So logic that needs tests goes in modules free of three.js. The test of a module that uses the DOM puts small stubs on `globalThis`.
- The release binary must be built again to take changes in `web/`.
- `assets.go` sends text with gzip and gives each answer an ETag from the content. The files of the binary have no date, so the content is the only validator. Dev mode follows the same rules, and only the source of the files differs.
- The page loads more than 200 files, over HTTP/1.1 on at most six connections, and each round trip costs time. So the server adds a hash of the content to each address in `index.html`, in the style sheets and in the import map (`app.js?v=<hash>`). The browser keeps such a file and does not ask again. An edit changes the hash, so a reload loads only the edited files.
- The server lists each module of `web/` in the import map, because an import inside a module has no hash. One module must have one address: two addresses give two copies of its state. `pages_test.go` compares the map with the real imports.
