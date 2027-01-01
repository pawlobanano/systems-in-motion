import { execFileSync } from "node:child_process";
import { createHash } from "node:crypto";
import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { pathToFileURL } from "node:url";
import { linked, pages } from "./pages.mjs";

const [commit = "HEAD"] = process.argv.slice(2);
const FOLDER = `${commit}:web`;
const PICTURES = "docs/pictures";
const PAGE = "index.html";
const WORKER = "worker.js";
const LEAVING = new URL("leaving.js", import.meta.url);
const LEFT = /(^|\/)(\.|LICENSE|OFL-)|^(worker\.js|preview\.jpg|screen-[\w-]+\.jpg)$/;
const LINES = { VERSION: 'const VERSION = "";', FILES: "const FILES = {};" };
const TEXTS = ["lessons/index.js", "lessons/notes.js", "words.js"];
const FRAME = { AUTHOR: "colophon.js", EMBLEMS: "emblem.js", quoteLink: "proof.js", tie: "tie.js" };
const ROOM = 2 ** 30;

const box = mkdtempSync(join(tmpdir(), "site-"));
const env = { ...process.env, GIT_INDEX_FILE: join(box, "index") };
const git = (args, input) => execFileSync("git", args, { input, env, maxBuffer: ROOM, stdio: ["pipe", "pipe", "inherit"] });
const digest = (data, form) => createHash("sha256").update(data).digest(form);
const kept = (data) => git(["hash-object", "-w", "--stdin"], data).toString().trim();

function entries(folder) {
  const lines = git(["ls-tree", "-r", "-z", folder]).toString().split("\0").filter(Boolean);
  return lines.map((line) => {
    const [about, name] = line.split("\t");
    const [mode, , id] = about.split(" ");
    return { mode, id, name };
  });
}

function shots() {
  const there = git(["ls-tree", "-d", commit, PICTURES]).length > 0;
  return there ? entries(`${commit}:${PICTURES}`).map((shot) => ({ ...shot, name: `pictures/${shot.name}` })) : [];
}

function read(files) {
  const all = git(["cat-file", "--batch"], files.map(({ id }) => `${id}\n`).join(""));
  let at = 0;
  return new Map(
    files.map(({ name }) => {
      const start = all.indexOf("\n", at) + 1;
      const [, , size] = all.toString("latin1", at, start).split(" ");
      const end = start + Number(size);
      at = end + 1;
      return [name, all.subarray(start, end)];
    }),
  );
}

async function texts(contents) {
  for (const [name, data] of contents) {
    if (!name.endsWith(".js") || name.startsWith("libs/")) continue;
    mkdirSync(dirname(join(box, "web", name)), { recursive: true });
    writeFileSync(join(box, "web", name), data);
  }
  const load = (name) => import(pathToFileURL(join(box, "web", name)));
  const [{ lessons, open }, { notes }, { UI, DATES }] = await Promise.all(TEXTS.map(load));
  await Promise.all(lessons.map(open));
  const given = await Promise.all(Object.entries(FRAME).map(async ([name, file]) => [name, contents.has(file) && (await load(file))[name]]));
  return { lessons, notes, ui: UI, dates: DATES, frame: Object.fromEntries(given.filter(([, part]) => part)) };
}

async function written(contents, pictures) {
  if (!TEXTS.every((name) => contents.has(name))) return { page: contents.get(PAGE), made: [] };
  const page = contents.get(PAGE).toString();
  const [, home] = page.match(/<meta property="og:url" content="([^"]+)">/);
  const fonts = contents.get("style.css").toString().match(/@font-face \{\s*font-family: "Geist";[^}]*\}/g).join("\n");
  const own = await texts(contents);
  return { page: Buffer.from(linked(page, own.lessons, own.ui, own.frame)), made: [...pages({ ...own, home, fonts, pictures: new Set(pictures.map(({ name }) => name)) })] };
}

function stamped(source, contents) {
  const files = [...contents].filter(([name]) => !LEFT.test(name));
  const list = JSON.stringify(Object.fromEntries(files.map(([name, data]) => [name === PAGE ? "./" : name, `sha256-${digest(data, "base64")}`])), null, 2);
  const values = { VERSION: `"${digest(source + list, "hex").slice(0, 12)}"`, FILES: list };
  return Object.entries(LINES).reduce((text, [name, line]) => {
    if (text.split(line).length !== 2) throw new Error(`${FOLDER}/${WORKER} must have the line ${line} one time.`);
    return text.replace(line, () => `const ${name} = ${values[name]};`);
  }, source);
}

async function build() {
  const web = entries(FOLDER);
  const contents = read(web);
  if (!contents.has(PAGE)) throw new Error(`${FOLDER} has no ${PAGE}.`);
  const pictures = shots();
  const { page, made } = await written(contents, pictures);
  contents.set(PAGE, page);
  const worker = contents.has(WORKER) ? stamped(contents.get(WORKER).toString(), contents) : readFileSync(LEAVING);
  const own = [...made, [PAGE, page], [WORKER, worker]].map(([name, data]) => ({ mode: "100644", id: kept(data), name }));
  const all = [...web, ...pictures, ...own];
  git(["update-index", "-z", "--add", "--index-info"], all.map(({ mode, id, name }) => `${mode} ${id}\t${name}\0`).join(""));
  const tree = git(["write-tree"]).toString().trim();
  return git(["commit-tree", "-m", "Publish", tree]).toString().trim();
}

try {
  console.log(await build());
} catch (error) {
  console.error(error.message);
  process.exitCode = 1;
} finally {
  rmSync(box, { recursive: true, force: true });
}
