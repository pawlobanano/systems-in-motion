import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import { VERSION } from "../web/version.js";

const read = (name) => readFileSync(new URL(`../${name}`, import.meta.url), "utf8");

test("the page, CITATION.cff and the top of CHANGELOG.md name the same version, with one date", () => {
  const cited = ["version", "date-released"].map((name) => read("CITATION.cff").match(new RegExp(`^${name}: "?([^"\\n]+)"?$`, "m"))[1]);
  const [, version, date] = read("CHANGELOG.md").match(/^## v(.+)\n\n(.+)$/m);
  assert.deepEqual([version, date], cited);
  assert.equal(VERSION, version);
  assert.match(VERSION, /^\d+\.\d+\.\d+$/);
});
