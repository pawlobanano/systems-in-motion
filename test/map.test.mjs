import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import { drawn, listed, modules } from "../tools/map.mjs";

const map = readFileSync(new URL("../docs/modules.md", import.meta.url), "utf8");

test("the map has one row for each module of web/ and no other", () => {
  assert.deepEqual(listed(map).toSorted(), modules.toSorted());
});

test("the columns of the map say what the code says: node tools/map.mjs writes them", () => {
  assert.equal(map, drawn(map));
});
