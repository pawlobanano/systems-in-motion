import assert from "node:assert/strict";
import { existsSync, readdirSync, readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { test } from "node:test";
import { fileURLToPath } from "node:url";

const root = fileURLToPath(new URL("..", import.meta.url));
const inside = (folder) => readdirSync(join(root, folder), { recursive: true }).map((name) => join(folder, name));
const pages = [...readdirSync(root), ...inside("docs"), ...(existsSync(join(root, ".claude")) ? inside(".claude") : [])].filter((name) => name.endsWith(".md"));
const read = (page) => readFileSync(join(root, page), "utf8");
const missing = (find) => pages.flatMap((page) => find(read(page), page).map((name) => `${page}: ${name}`));

const slug = (title) => title.toLowerCase().replace(/[^\p{L}\p{N} _-]/gu, "").replaceAll(" ", "-");
const anchors = (page) => [...read(page).matchAll(/^#+ (.+)$/gm)].map(([, title]) => slug(title));

test("each link between the documents leads to a file, and to a heading that is there", () => {
  const broken = missing((text, page) =>
    [...text.matchAll(/\]\((?!https?:)([^)#]*)(?:#([^)]+))?\)/g)]
      .filter(([, path, heading]) => {
        const target = path ? join(dirname(page), path) : page;
        return !existsSync(join(root, target)) || (heading && !anchors(target).includes(heading));
      })
      .map(([link]) => link),
  );
  assert.deepEqual(broken, []);
});

test("each file that a document names is there", () => {
  const broken = missing((text) => [...text.matchAll(/`((?:web|test|docs|tools)\/[\w./-]+\.\w+)`/g)].map(([, path]) => path).filter((path) => !existsSync(join(root, path))));
  assert.deepEqual(broken, []);
});

test("each decision that a document names is there, and no two have one number", () => {
  const numbers = readdirSync(join(root, "docs/adr")).flatMap((name) => name.match(/^\d{4}/) ?? []);
  assert.equal(new Set(numbers).size, numbers.length);
  assert.deepEqual(missing((text) => [...text.matchAll(/ADR (\d{4})/g)].map(([, number]) => number).filter((number) => !numbers.includes(number))), []);
});
