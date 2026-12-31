# Security

Report a weakness in private with [**Report a vulnerability**](https://github.com/pawlobanano/systems-in-motion/security/advisories/new). Do not open a public issue for it. One person looks after this project, so an answer can take some weeks. Only the last commit on `main` gets fixes.

What can be attacked:

- The site is static files. It has no accounts, no cookies and no tracking. The settings of a reader stay in the `localStorage` of the browser. A reader who installs the course also gets a service worker and a copy of the files of the site. The worker answers only for these files.
- The Go binary serves the same files on `127.0.0.1`. Its one other address, `/check`, loads a source page of a lesson. It takes only `https` addresses that a lesson file names, and follows at most five redirects.
- three.js is a copy in `web/libs`. It gets no automatic updates.
