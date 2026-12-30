# Publish

The site is the folder `web/`, with no build. GitHub Pages sends it from the branch `gh-pages`.

## Publish your own copy

Put your GitHub account in the place of `pawlobanano`: in the commands below, in the two addresses `og:url` and `og:image` in `web/index.html`, in the links of `SECURITY.md` and `CONTRIBUTING.md`, in the `module` line of `go.mod`, in the `go run` command of `README.md`, and in the `go run` and `git clone` commands of `docs/guide.md`. Commit this change. A shared link to your copy shows the page and the picture of these addresses.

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
site=$(git commit-tree -m Publish HEAD:web) && git push -f origin "$site":refs/heads/gh-pages
```

The second line makes one commit with exactly the files of `web/` from the last commit, and puts it in the place of the old `gh-pages`. The history stays in `main`. Visitors get the new site after at most twenty minutes: ten on GitHub and ten in the browser. To go back, use an older commit in the place of `HEAD`. Keep `web/.nojekyll`: it tells GitHub to send the files as they are.

## A version

The number has the form of [Semantic Versioning](https://semver.org). Addresses are the promise of this course ([ADR 0025](adr/0025-a-link-opens-a-moment.md)), so they decide:

| Next number after `v1.0.0` | When |
|---|---|
| `v2.0.0` | a saved address stops working |
| `v1.1.0` | a lesson, a lab or a feature comes in |
| `v1.0.1` | a fault goes away |

1. Put the number and the date into `CITATION.cff`. For `v2.0.0` also put `/v2` at the end of the `module` line in `go.mod`: without it Go does not take the number from the tag. Put the same `/v2` before `@latest` in the `go run` command of `README.md` and `docs/guide.md`, or it starts the last `v1`. Commit, and publish the change as above.
2. Set the tag, here for `v1.0.1`. The program takes its version from it. The first line of its text is the name, and the lines under it say what is new for a reader.

   ```sh
   git tag -a v1.0.1 -m "Systems in Motion v1.0.1" -m "- What is new, one line for each change"
   git push origin v1.0.1
   ```

The page [Tags](https://github.com/pawlobanano/systems-in-motion/tags) shows the text and an archive of the source for each version, and `git tag -n99` prints all texts. A public tag stays as it is: a repair gets the next number.

There is no GitHub release and no built file, because the course runs from its address. To build the program for a computer with no Go, use a fresh clone of the tag, so that only files of the repository go into it:

```sh
git clone --branch v1.0.1 https://github.com/pawlobanano/systems-in-motion.git ../release && cd ../release &&
CGO_ENABLED=0 GOOS=windows GOARCH=amd64 go build -trimpath -o bin/systems-in-motion.exe .
```

`go tool dist list` names the other computers. With `-version` the program prints `v1.0.1`. Give `CREDITS.md` with it, because it holds the licences. The program has no signature, so macOS and Windows can warn before the first start.

## Insurance

- [Software Heritage, Save Code Now](https://save.softwareheritage.org): choose `git` and give the address of the repository. It keeps the code with its history.
- [Internet Archive, Save Page Now](https://web.archive.org/save): give the address of the site, and then the address of the repository.
