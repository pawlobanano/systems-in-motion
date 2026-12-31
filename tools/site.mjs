import { execFileSync } from "node:child_process";
import { createHash } from "node:crypto";
import { readFileSync } from "node:fs";

const [commit = "HEAD"] = process.argv.slice(2);
const FOLDER = `${commit}:web`;
const WORKER = "worker.js";
const LEAVING = new URL("leaving.js", import.meta.url);
const LEFT = /(^|\/)(\.|LICENSE|OFL-)|^(worker\.js|preview\.jpg|screen-[\w-]+\.jpg)$/;
const LINES = { VERSION: 'const VERSION = "";', FILES: "const FILES = {};" };
const ROOM = 2 ** 30;

const git = (args, input) => execFileSync("git", args, { input, maxBuffer: ROOM, stdio: ["pipe", "pipe", "inherit"] });
const digest = (data, form) => createHash("sha256").update(data).digest(form);

function entries(...options) {
  const lines = git(["ls-tree", "-z", ...options, FOLDER]).toString().split("\0").filter(Boolean);
  return lines.map((line) => {
    const [about, name] = line.split("\t");
    const [mode, type, id] = about.split(" ");
    return { mode, type, id, name };
  });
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

function stamped(source, contents) {
  const kept = [...contents].filter(([name]) => !LEFT.test(name));
  const list = JSON.stringify(Object.fromEntries(kept.map(([name, data]) => [name === "index.html" ? "./" : name, `sha256-${digest(data, "base64")}`])), null, 2);
  const values = { VERSION: `"${digest(source + list, "hex").slice(0, 12)}"`, FILES: list };
  return Object.entries(LINES).reduce((text, [name, line]) => {
    if (text.split(line).length !== 2) throw new Error(`${FOLDER}/${WORKER} must have the line ${line} one time.`);
    return text.replace(line, () => `const ${name} = ${values[name]};`);
  }, source);
}

function build() {
  const contents = read(entries("-r"));
  if (!contents.has("index.html")) throw new Error(`${FOLDER} has no index.html.`);
  const worker = contents.has(WORKER) ? stamped(contents.get(WORKER).toString(), contents) : readFileSync(LEAVING);
  const id = git(["hash-object", "-w", "--stdin"], worker).toString().trim();
  const tree = [...entries().filter(({ name }) => name !== WORKER), { mode: "100644", type: "blob", id, name: WORKER }];
  const made = git(["mktree", "-z"], tree.map(({ mode, type, id, name }) => `${mode} ${type} ${id}\t${name}\0`).join(""));
  return git(["commit-tree", "-m", "Publish", made.toString().trim()]).toString().trim();
}

try {
  console.log(build());
} catch (error) {
  console.error(error.message);
  process.exitCode = 1;
}
