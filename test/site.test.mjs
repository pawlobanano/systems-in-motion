import assert from "node:assert/strict";
import { execFileSync, spawnSync } from "node:child_process";
import { createHash } from "node:crypto";
import { cpSync, mkdirSync, mkdtempSync, readFileSync, readdirSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { after, test } from "node:test";
import { fileURLToPath } from "node:url";
import { runInNewContext } from "node:vm";

const root = fileURLToPath(new URL("..", import.meta.url));
const box = mkdtempSync(join(tmpdir(), "site-"));
after(() => rmSync(box, { recursive: true, force: true }));

const who = { GIT_AUTHOR_NAME: "a", GIT_AUTHOR_EMAIL: "a@b.test", GIT_COMMITTER_NAME: "a", GIT_COMMITTER_EMAIL: "a@b.test" };
const env = { ...process.env, ...who, GIT_CONFIG_GLOBAL: join(box, "none"), GIT_CONFIG_NOSYSTEM: "1" };
const sha = (data) => `sha256-${createHash("sha256").update(data).digest("base64")}`;

function repository(name) {
  const cwd = join(box, name);
  mkdirSync(cwd);
  const git = (...args) => execFileSync("git", args, { cwd, env, maxBuffer: 2 ** 30 });
  git("init", "-q");
  return {
    cwd,
    git,
    commit(files) {
      for (const [path, data] of Object.entries(files)) {
        mkdirSync(dirname(join(cwd, path)), { recursive: true });
        writeFileSync(join(cwd, path), data);
      }
      git("add", "-A");
      git("commit", "-q", "-m", "one");
    },
    site: (...args) => spawnSync("node", [join(root, "tools/site.mjs"), ...args], { cwd, env, encoding: "utf8" }),
    files: (hash) => git("ls-tree", "-r", "--name-only", hash).toString().trim().split("\n"),
    file: (hash, path) => git("show", `${hash}:${path}`),
  };
}

const worker = readFileSync(join(root, "web/worker.js"));
const stamp = (source) => runInNewContext(`${source}; ({ VERSION, FILES })`, { registration: { scope: "" }, addEventListener() {} });
const small = { "web/index.html": "<p>one</p>", "web/app.js": "one", "web/lessons/guard.js": Buffer.from([0, 10, 255, 10]), "web/worker.js": worker, "README.md": "one" };

test("the site is the folder web/ of the commit, and only the worker differs when the commit has no lessons: it names each file with its hash", () => {
  const { commit, site, files, file, git } = repository("small");
  commit(small);
  writeFileSync(join(box, "small/web/app.js"), "an edit with no commit");
  const { stdout, stderr, status } = site();
  const hash = stdout.trim();
  assert.deepEqual([status, stderr, /^[0-9a-f]{40,64}$/.test(hash)], [0, "", true]);
  assert.deepEqual(files(hash), ["app.js", "index.html", "lessons/guard.js", "worker.js"]);
  assert.equal(file(hash, "app.js").toString(), "one");
  assert.deepEqual({ ...stamp(file(hash, "worker.js")).FILES }, { "app.js": sha("one"), "./": sha("<p>one</p>"), "lessons/guard.js": sha(small["web/lessons/guard.js"]) });
  assert.equal(git("log", "--format=%s|%P", hash).toString(), "Publish|\n");
  assert.equal(git("status", "--short").toString(), " M web/app.js\n");
  assert.equal(git("for-each-ref").toString().trim().split("\n").length, 1);
});

test("equal files give an equal version, and an edit of a file or of the worker gives another", () => {
  const { commit, site, file } = repository("edits");
  const version = (...args) => stamp(file(site(...args).stdout.trim(), "worker.js")).VERSION;
  commit(small);
  const first = version();
  assert.match(first, /^\w{12}$/);
  commit({ "README.md": "two" });
  assert.equal(version(), first);
  commit({ "web/app.js": "two" });
  const second = version();
  commit({ "web/worker.js": `${worker}\n` });
  assert.equal(new Set([first, second, version()]).size, 3);
  assert.equal(version("HEAD~1"), second);
});

test("a site from before the worker gets the leaving worker", () => {
  const { commit, site, files, file } = repository("old");
  commit({ "web/index.html": "old" });
  const hash = site().stdout.trim();
  assert.deepEqual(files(hash), ["index.html", "worker.js"]);
  assert.equal(file(hash, "worker.js").toString(), readFileSync(join(root, "tools/leaving.js"), "utf8"));
});

test("a tool that cannot make the site prints no hash and fails, so nothing goes out", () => {
  const { commit, site } = repository("broken");
  commit({ ...small, "web/worker.js": "const FILES = {};\n" });
  for (const args of [[], ["no-such-tag"]]) {
    const { stdout, stderr, status } = site(...args);
    assert.deepEqual([stdout, status], ["", 1]);
    assert.ok(stderr);
  }
});

test("the list of the course holds each file that the page can ask for, and leaves out what only others ask for", () => {
  const { cwd, git, site, files, file } = repository("course");
  for (const folder of ["web", "docs/pictures"]) cpSync(join(root, folder), join(cwd, folder), { recursive: true });
  const colophon = join(cwd, "web/colophon.js");
  writeFileSync(colophon, readFileSync(colophon, "utf8").replace(/name: "[^"]+"/, 'name: "The author of the commit"'));
  git("add", "-A");
  git("commit", "-q", "-m", "one");
  const hash = site().stdout.trim();
  const { FILES } = stamp(file(hash, "worker.js"));
  const all = files(hash).map((name) => (name === "index.html" ? "./" : name));
  const left = all.filter((name) => !FILES[name]);
  const texts = left.filter((name) => /^pictures\/|\/index\.html$/.test(name));
  assert.equal(texts.length, readdirSync(join(root, "docs/pictures")).length + 10);
  assert.deepEqual(left.filter((name) => !/(^|\/)(\.|LICENSE|OFL-)/.test(name) && !texts.includes(name)), ["preview.jpg", "screen-narrow-breaker.jpg", "screen-narrow-herd.jpg", "screen-narrow.jpg", "screen-wide.jpg", "sitemap.xml", "worker.js"]);
  assert.equal(FILES["./"], sha(file(hash, "index.html")));
  assert.match(file(hash, "guard/index.html").toString(), /The author of the commit<\/a>/);
  assert.equal(file(hash, "index.html").toString().match(/<noscript>[^]*<\/noscript>/)[0].match(/<a href="[\w-]+\/(pl\/)?"/g).length, 10);
  assert.ok(Object.keys(FILES).every((name) => /^[\w./-]+$/.test(name)));
  const page = readFileSync(join(root, "web/index.html"), "utf8");
  const styles = all.filter((name) => name.endsWith(".css")).map((name) => file(hash, name)).join("");
  const asked = [...page.matchAll(/(?:href|src)="([^"#:]+)"/g), ...styles.matchAll(/url\("?([^")#:]+)"?\)/g)].map(([, name]) => name);
  assert.ok(asked.length > 200);
  assert.deepEqual([...new Set(asked)].filter((name) => !FILES[name]), []);
});
