import assert from "node:assert/strict";
import { test } from "node:test";
import { crop } from "../web/crop.js";

const BOX = { left: 0, top: 144, width: 400, height: 300 };

test("an area inside the scene is taken as it is", () => {
  const cut = crop({ left: 100, top: 200, right: 200, bottom: 300 }, BOX, [800, 600]);
  assert.deepEqual([cut.seen, cut.size, cut.corner, cut.density], [[200, 200], [200, 200], [200, 288], 2]);
  assert.deepEqual(cut.view, { left: 100, top: 200, width: 100, height: 100 });
});

test("an area over the edge moves back into the scene and keeps its size", () => {
  const cut = crop({ left: 350, top: 100, right: 450, bottom: 200 }, BOX, [800, 600]);
  assert.deepEqual([cut.size, cut.corner, cut.view.left, cut.view.top], [[200, 200], [600, 400], 300, 144]);
});

test("an area taller than the scene shrinks and still sees the whole height", () => {
  const cut = crop({ left: 0, top: 100, right: 400, bottom: 500 }, BOX, [800, 600]);
  assert.deepEqual([cut.seen, cut.size, cut.density], [[800, 600], [600, 600], 1.5]);
  assert.equal(cut.view.height, 300);
});
