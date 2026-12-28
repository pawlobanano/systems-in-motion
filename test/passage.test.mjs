import assert from "node:assert/strict";
import { test } from "node:test";
import "./three.mjs";
const { come, gone, veil } = await import("../web/passage.js");

const shares = Array.from({ length: 101 }, (_, i) => i / 100);

test("the old shapes are down before the last new shape is up, and both ends are exact", () => {
  assert.deepEqual([gone(0), gone(1), come(0), come(1), come(1, 9)], [1, 0, 0, 1, 1]);
  for (const share of shares) assert.ok(gone(share) + come(share) <= 1.01, `${share}`);
});

test("the things of a story are gone at the half, where the scene changes sides", () => {
  assert.deepEqual([veil(0), veil(0.49), veil(0.5), veil(1)], [1, 0, 0, 1]);
});
