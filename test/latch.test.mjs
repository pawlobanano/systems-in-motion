import assert from "node:assert/strict";
import { test } from "node:test";
import { latch } from "../web/latch.js";

test("a finger that crosses a line gets one word, and the way back needs 8 px", () => {
  const line = latch(0);
  const at = (x) => line(x > 100 ? 1 : 0, x);
  assert.deepEqual([90, 101, 99, 101, 94, 93, 99, 101].map(at), ["", "line", "", "", "", "back", "", "line"]);
});

test("a finger that takes a page past its line crosses nothing at the start", () => {
  const line = latch(0, 1);
  assert.deepEqual([line(1, 150), line(0, 90)], ["", "back"]);
});
