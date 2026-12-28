import assert from "node:assert/strict";
import { existsSync, readFileSync } from "node:fs";
import { test } from "node:test";

const root = new URL("../", import.meta.url);
const read = (name) => readFileSync(new URL(name, root), "utf8");
const there = (name) => ["", "web/", "tools/", "test/"].some((folder) => existsSync(new URL(folder + name, root)));

test("each file that AGENTS.md, the design and the map name without a folder is there", () => {
  for (const page of ["AGENTS.md", "docs/architecture.md", "docs/modules.md"]) {
    for (const [, name] of read(page).matchAll(/`([\w-]+\.(?:m?js|go|html|css))`/g)) assert.ok(there(name), `${page}: ${name}`);
  }
});

test("AGENTS.md stays short, and CLAUDE.md only points to it", () => {
  assert.ok(read("AGENTS.md").split("\n").length < 200);
  assert.equal(read("CLAUDE.md").trim(), "@AGENTS.md");
});
