import { readFileSync, readdirSync, writeFileSync } from "node:fs";
import { posix } from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = new URL("../", import.meta.url);
const FILE = new URL("docs/modules.md", ROOT);
const ROW = /^\| `([\w/-]+\.js)` \| (.*?) \|.*$/gm;
const MANY = 6;

const read = (path) => readFileSync(new URL(path, ROOT), "utf8");
const list = (folder, end) => readdirSync(new URL(folder, ROOT)).filter((name) => name.endsWith(end));
const all = (source, pattern) => [...source.matchAll(pattern)].map(([, name]) => name);
const names = [...list("web", ".js"), ...list("web/lessons", ".js").map((name) => `lessons/${name}`)];
const sources = new Map(names.map((name) => [name, read(`web/${name}`)]));

const gives = (source) => [...all(source, /^export (?:async )?(?:const|let|class|function\*?) (\w+)/gm), ...(/^export default/m.test(source) ? ["default"] : [])];
const asks = (name) => all(sources.get(name), /(?:from|import|register) ?\(?"(\.[^"]+)"/g).map((path) => posix.join(posix.dirname(name), path));
const page = all(read("web/index.html"), /<script type="module" src="([^"]+)"/g);

const tests = new Map(list("test", ".mjs").map((name) => [name, read(`test/${name}`)]));

function reads(test, seen = new Set()) {
  if (seen.has(test)) return [];
  seen.add(test);
  const source = tests.get(test) ?? "";
  return [...all(source, /web\/([\w/-]+\.js)/g), ...all(source, /"\.\/([\w-]+\.mjs)"/g).flatMap((helper) => reads(helper, seen))];
}

const short = (items, what) => (items.length > MANY ? `${items.length} ${what}` : items.map((item) => `\`${item}\``).join(", "));

const cells = (name) => [
  sources.get(name) ? short(gives(sources.get(name)), "names") : "gone",
  short([...(page.includes(name) ? ["index.html"] : []), ...names.filter((other) => sources.get(name) && asks(other).includes(name))], "modules"),
  short([...tests.keys()].filter((test) => test.endsWith(".test.mjs") && reads(test).includes(name)), "tests"),
];

export const listed = (text) => all(text, ROW);
export const modules = names;
export const drawn = (text) => text.replace(ROW, (row, name, job) => `| \`${name}\` | ${job} | ${cells(name).join(" | ")} |`);

if (process.argv[1] === fileURLToPath(import.meta.url)) writeFileSync(FILE, drawn(readFileSync(FILE, "utf8")));
