# A lesson has a page of text

A lesson lives behind a `#` in the address of the course. A search engine does not keep that part, and a shared link to a lesson shows the title and the picture of the whole course. So each lesson also has a page of plain HTML, in each language: `/circuit-breaker/` and `/circuit-breaker/pl/`. It has the texts, the quotes, the sources, the facts of the model note with their links, and a picture of each step. Each step has a link into the scene.

The page needs no script. It serves a reader who wants to read or to share one lesson, and a browser with no WebGL.

## What stands on it

- The reader can come from a search and know nothing about the course. So the page says at the top that the model is simplified and its numbers are only examples ([ADR 0016](0016-lesson-model-is-simplified-and-sourced.md)). Each fact about the model stands beside its other half, "In a real system".
- A fact of the kind "Sign in the scene" stays out, because it explains a thing that moves. It comes in only when it also says something about a real system.
- The lab has one paragraph about its content, not about its controls. When a lab step has a `touch` text, its first paragraph is about the controls, so the page takes the second one.
- The page follows the theme that the reader chose in the course, and it is dark when nothing is chosen, as the course is. The way between the two then changes no colours.

## The addresses

- `/<lesson>/` is the English page and `/<lesson>/pl/` the Polish one. A shortened address still opens a page. These addresses are a promise, as those of a moment ([ADR 0025](0025-a-link-opens-a-moment.md)). `test/pages.test.mjs` holds the list.
- **The language is in the address here.** In the course it is not, because the page there changes its language on the spot. A page of text cannot: a search engine keeps one text for one address, and the preview of a shared link is made with no reader. The two pages name each other with `hreflang`.
- A link into the course saves the language of the page, so the reader goes on in the same language. A visit alone saves nothing.
- The title has a term that people know and the name of the course. The title of a lesson can be a picture, for example "A guard in front of the application". So `TITLES` in `tools/pages.mjs` holds the titles of the pages.

## Where they come from

- `node tools/site.mjs` makes the pages from the lessons when the site goes out. So each text stands in one file, and an edit of a lesson needs no command. It takes the lessons of the commit, so an older version gets its pages too, and the way back breaks no address.
- `node tools/pictures.mjs` takes the pictures into `docs/pictures/`: two for each step, and one of 1200 x 630 for the preview of a link. All have words, so each language has its own. A screen of up to 560 px gets the narrow picture of a step, taken from the front as on a phone. In the wide picture the names are too small to read there. They stand outside `web/`, because the course does not show them, and the Go program stays small.
- The words under the title of a preview must tell what its picture shows. `face()` in `tools/pages.mjs` chooses the step and the words for the picture and for `og:image:alt`: the problem of the lesson for a step that shows it, or else the title of the step.
- The name of the author, the emblems, the links to a quote and the spaces of the text come from the modules of the commit too. For a version that does not give them, the tool uses its own.
- `index.html` gets the course in words at the same time: the title, one sentence, the lessons with their summaries and the links to their pages, and the author. The next section says why. The Go program has no pages of text, so its page has only the message that it did not start.
- `sitemap.xml` names all pages. A search engine reads it when the `robots.txt` at the root of the host names it.

## A start that fails

The course has about 200 files before the scene stands. One missing module of the first view stops the start. A reader meets this on a broken line. The robot of Google meets it too: it left out 27 of 194 files, saw only the message that the page did not start, and took the course for a missing page ("Soft 404").

- So the words that matter stand in the HTML and need no other file. They show when the start fails and in a browser with no JavaScript. It looks like the opening with no scene ([ADR 0026](0026-the-course-opens-with-a-story.md)), but a lesson leads to its page of text, because the course does not run here.
- A quiet note under the lessons says that the page can load again. It has `data-nosnippet`, so a search result quotes the lessons and not the fault. No heading speaks of a fault.
- The links are plain addresses with no `#`, so a robot can follow them.

## Considered options

- One file with all modules, so that a robot loads less: rejected. It needs a build step ([ADR 0001](0001-one-offline-binary-no-build-step.md)), and one lost file still stops the start.

- The pages as files of the repository: rejected. Each text then stands two times and needs a command after each edit.
- All texts inside `index.html`: rejected. It stays one address with one title, and each reader loads the text before the first picture ([ADR 0024](0024-the-text-comes-before-the-engine.md)).
- A link to the pages in the lesson list: rejected. The Go program and an installed course with no network do not have them.
- One picture for each lesson, with no words: rejected. The picture of a step carries its text, and its names must be in the language of the page.
- The date of a change in the sitemap: rejected. A date that is not exact is worse than none.
- Structured data for a course, and `llms.txt`: rejected. No search result shows them for this course.

## Consequences

- The pictures of the steps get old with a change of the look, and no test sees it. Run `node tools/pictures.mjs` after a change of a material, a light, a shape, a state colour or a name in a scene.
- A new lesson needs a title in `TITLES` and its pictures. The tests name what is missing.
- A lesson must not have the name of a folder in `web/`, or its page and that folder meet.
- An installed course does not keep the pages. They need the network ([ADR 0036](0036-an-installed-course-keeps-a-snapshot.md)).
