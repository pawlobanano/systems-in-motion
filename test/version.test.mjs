import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import { VERSION } from "../web/version.js";

test("the page and CITATION.cff name the same version", () => {
  const [, cited] = readFileSync(new URL("../CITATION.cff", import.meta.url), "utf8").match(/^version: (.+)$/m);
  assert.equal(VERSION, cited);
  assert.match(VERSION, /^\d+\.\d+\.\d+$/);
});
