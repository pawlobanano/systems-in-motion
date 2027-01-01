# Publish

The site is the folder `web/`, with no build. GitHub Pages sends it from the branch `gh-pages`.

## Publish your own copy

Put your GitHub account in the place of `pawlobanano`: in the commands below, in the three addresses `canonical`, `og:url` and `og:image` in `web/index.html`, in the links of `SECURITY.md` and `CONTRIBUTING.md`, in the `module` line of `go.mod`, in the `go run` command of `README.md`, and in the `go run` and `git clone` commands of `docs/guide.md`. Delete the line `google-site-verification` in `web/index.html`, or put your own code there. Commit this change. A shared link to your copy shows the page and the picture of these addresses, and the pages of text take their addresses from `og:url`.

The name of the repository is a part of the address too. When yours is not `systems-in-motion`, put it into the commands, into `canonical`, `og:url` and `og:image`, and into `id` in `web/manifest.webmanifest`. The `id` is the whole path after the host, with a `/` at both ends, and only `/` for a page at the root of a host. Two pages of one host with the same `id` are one application for a browser. `test/manifest.test.mjs` fails when `id` and `og:url` do not fit. The list of files for offline use needs no change: the command that publishes makes it.

The opening and the foot of the lesson list name the author with a link, and the foot links to the original, as a credit. The link of the opening stands in `web/index.html`, and `AUTHOR` in `web/colophon.js` has the same name and address. The version in the foot opens a card with a link to its [CHANGELOG.md](../CHANGELOG.md). When your copy has version numbers of its own, change `REPOSITORY` in `web/colophon.js` and the lines in `web/news.js` too.

1. On https://github.com/new make a public repository `systems-in-motion`. Add no README, no .gitignore and no licence there.
2. Push the code: `git remote add origin git@github.com:pawlobanano/systems-in-motion.git`, then `git push -u origin main`. A clone has an `origin` already: use `git remote set-url` in the place of `git remote add`.
3. Publish the site with the command of the next section.
4. Open **Settings**, **Pages**. Under **Build and deployment**, **Source**, select **Deploy from a branch**. Select `gh-pages` and `/ (root)`, then **Save**.
5. On the same page, select **Enforce HTTPS** if it is not on.
6. Under **Settings**, in the security part, turn on **Private vulnerability reporting**. [SECURITY.md](../SECURITY.md) sends people there.
7. Under **Settings**, **General**, **Social preview**, upload [media/social.jpg](media/social.jpg). A shared link to the repository then shows it. A shared link to the page shows `web/preview.jpg`.
8. After some minutes open https://pawlobanano.github.io/systems-in-motion/.

## Publish a change

Commit, run the tests, then run this in the root of the repository:

```sh
git push origin main
site=$(node tools/site.mjs) && git push -f origin "$site":refs/heads/gh-pages
```

The second line makes one commit with the files of `web/` from the last commit, and puts it in the place of the old `gh-pages`. The history stays in `main`. `tools/site.mjs` adds the pages of text with the pictures of `docs/pictures/` and `sitemap.xml`, and it puts the lessons in words with the links to them into `index.html` ([ADR 0037](adr/0037-a-lesson-has-a-page-of-text.md)). Then it writes the list of all files into `worker.js`, for the readers who installed the course ([ADR 0036](adr/0036-an-installed-course-keeps-a-snapshot.md)). It pushes nothing and leaves your files and branches as they are. All content comes from the commit. Only the tool with `tools/page.css` comes from the disk, so commit a change there before you publish. When it fails, nothing goes out.

Visitors get the new site after at most twenty minutes: ten on GitHub and ten in the browser. An installed course gets it in the background and changes to it while it is out of sight. Keep `web/.nojekyll`: it tells GitHub to send the files as they are.

### The way back

Stay on `main` and give the tool an older commit or a tag:

```sh
site=$(node tools/site.mjs v1.1.0) && git push -f origin "$site":refs/heads/gh-pages
```

**Always publish with this tool.** A worker in an installed course stays when the site goes. It asks for `worker.js` and gets out only when that file tells it to. For a version with no worker, the tool puts a worker there that removes the copies and then itself. The same is true when the course leaves this address for good: put the file `tools/leaving.js` there with the name `worker.js`, and keep it for years.

### The pages of text

Look at a page before it goes out: write the files into a folder with the command of the next section, start any static server there, and open `/circuit-breaker/`. After a change of the look of a scene, run `node tools/pictures.mjs` first and commit the pictures. With a part of a name it takes only those pictures, for example `node tools/pictures.mjs guard-2`.

The line `google-site-verification` in `web/index.html` proves to Google Search Console who owns the site. Keep it: with no line there, Google takes the access away after some time.

A search engine finds `sitemap.xml` by a line in the `robots.txt` at the root of the host. For a project page of GitHub this file belongs to the repository `<account>.github.io`:

```
Sitemap: https://pawlobanano.github.io/systems-in-motion/sitemap.xml
```

### Another host

This command writes the same files into a new folder `site` beside the repository, for any static host:

```sh
site=$(node tools/site.mjs) && mkdir ../site && git archive "$site" | tar -x -C ../site
```

The host must send the files as they are. A host that changes a file on the way, for example to make it smaller, breaks its hash. The page then works, but an installed course has no copy for offline use, and it loads all files again at each start. So do not use such a host.

## A version

The number has the form of [Semantic Versioning](https://semver.org). Addresses are the promise of this course ([ADR 0025](adr/0025-a-link-opens-a-moment.md)), so they decide:

| Next number after `v1.0.0` | When |
|---|---|
| `v2.0.0` | a saved address stops working |
| `v1.1.0` | a lesson, a lab or a feature comes in |
| `v1.0.1` | a fault goes away |

1. Put the number into `VERSION` in `web/version.js`, because the foot of the lesson list shows it. Put the number and the date into `CITATION.cff`. Write what is new at the top of [CHANGELOG.md](../CHANGELOG.md): first for a reader, then the subjects of the commits with their links. A test fails when the three files differ. When a reader can notice the change, write one to three lines about it in both languages into [`web/news.js`](../web/news.js), with the number and the date of the version. A version with repairs only leaves that file as it is. For `v2.0.0` also put `/v2` at the end of the `module` line in `go.mod`: without it Go does not take the number from the tag. Put the same `/v2` before `@latest` in the `go run` command of `README.md` and `docs/guide.md`, or it starts the last `v1`. Commit, and publish the change as above.
2. Set the tag, here for `v1.0.1`. The program takes its version from it. The first line of its text is the name. The next line gives the address of the changelog, because GitHub shows the text of a tag with no links and no lists.

   ```sh
   git tag -a v1.0.1 -m "Systems in Motion v1.0.1" -m "What is new: https://github.com/pawlobanano/systems-in-motion/blob/main/CHANGELOG.md#v101"
   git push origin v1.0.1
   ```

The page [Tags](https://github.com/pawlobanano/systems-in-motion/tags) has an archive of the source for each version. A public tag stays as it is: a repair gets the next number. The changelog has a link that needs the tag, so push the tag soon after you publish.

There is no GitHub release and no built file, because the course runs from its address. To build the program for a computer with no Go, use a fresh clone of the tag, so that only files of the repository go into it:

```sh
git clone --branch v1.0.1 https://github.com/pawlobanano/systems-in-motion.git ../release && cd ../release &&
CGO_ENABLED=0 GOOS=windows GOARCH=amd64 go build -trimpath -o bin/systems-in-motion.exe .
```

`go tool dist list` names the other computers. With `-version` the program prints `v1.0.1`. Give `CREDITS.md` with it, because it holds the licences. The program has no signature, so macOS and Windows can warn before the first start.

## The application

A browser can install the site as an application ([ADR 0035](adr/0035-the-lesson-list-offers-the-installation.md)). `web/manifest.webmanifest` describes it. Never rename this file and never change its `id`: an installed application looks for both.

- **The icon.** Its source is `docs/media/icon.svg`, or in its place a PNG file `icon.png` in the same folder, with 1024 px or more. It fills the whole square, with no transparent part, and all that matters stays in a circle of 80% of the width. Then run `node tools/icon.mjs`. It writes the PNG files that the manifest and `web/index.html` name. The mark of the browser tab and of the top bar, `web/favicon.svg`, is a drawing of its own. Change it by hand, then run `node tools/still.mjs`, because `web/preview.jpg` shows it.
- **A new icon after a release** also needs new file names in the manifest, in `web/index.html` and in `assets_test.go`. An installed application on a computer does not load an old address again. Delete the old files.
- **The name under the icon** is `name` in the manifest. The manifest has no `short_name`, so a search for the first letters finds the application. A phone cuts the end of the name under the icon.
- **The four pictures** of the installation window come from `node tools/still.mjs`.

After a change here, look at the application in Chrome: **DevTools**, **Application**, **Manifest** shows each error. Then install it one time from the public address on a phone. An address in the home network does not work: a browser installs only from `https` and from `localhost`.

To look at the worker, install the course from a page that `tools/site.mjs` made. The page of `go run .` has no worker. In Chrome **DevTools**, **Application**, **Service workers** shows it, and **Cache storage** shows the snapshot. Then stop the network and start the application.

## Insurance

- [Software Heritage, Save Code Now](https://save.softwareheritage.org): choose `git` and give the address of the repository. It keeps the code with its history.
- [Internet Archive, Save Page Now](https://web.archive.org/save): give the address of the site, and then the address of the repository.
