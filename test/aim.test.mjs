import assert from "node:assert/strict";
import { test } from "node:test";
import { aim, extent, middle, walk } from "../web/aim.js";

const TOP = -Math.PI / 2;
const LABELS = Math.PI / 6;

test("a point nearer than 36 to the centre picks nothing", () => {
  for (const hold of [true, false]) {
    assert.equal(aim(35.9, TOP, 6, 2, hold), -1);
    assert.equal(aim(36, TOP, 6, 2, hold), 0);
  }
});

test("each slice spans 60 degrees around its middle", () => {
  for (const hold of [true, false]) {
    assert.equal(aim(100, -0.01, 6, 2, hold), 1);
    assert.equal(aim(100, 0.01, 6, 2, hold), 2);
    assert.equal(aim(100, Math.PI / 3 - 0.01, 6, 2, hold), 2);
    assert.equal(aim(100, Math.PI / 3 + 0.01, 6, 2, hold), 3);
    assert.equal(aim(100, (-2 * Math.PI) / 3 - 0.01, 6, 2, hold), 5);
    assert.equal(aim(100, (-2 * Math.PI) / 3 + 0.01, 6, 2, hold), 0);
    assert.equal(aim(100, -Math.PI + 0.01, 6, 2, hold), 5);
    assert.equal(aim(100, Math.PI - 0.01, 6, 2, hold), 4);
  }
});

test("the segment beyond the labels slice spans the same 60 degrees", () => {
  assert.equal(aim(200, -0.01, 6, 2, true), 1);
  assert.equal(aim(200, 0.01, 6, 2, true), 6);
  assert.equal(aim(200, Math.PI / 3 - 0.01, 6, 2, true), 6);
  assert.equal(aim(200, Math.PI / 3 + 0.01, 6, 2, true), 3);
});

test("the ring edge plus half the seam splits the labels slice from the segment", () => {
  for (const hold of [true, false]) {
    assert.equal(aim(159, LABELS, 6, 2, hold), 2);
    assert.equal(aim(159.01, LABELS, 6, 2, hold), 6);
  }
});

test("a hold picks the slice or the segment at any distance", () => {
  assert.equal(aim(5000, LABELS, 6, 2, true), 6);
  assert.equal(aim(5000, TOP, 6, 2, true), 0);
  assert.equal(aim(5000, LABELS, 6, -1, true), 2);
});

test("a click picks a slice up to 8 beyond the ring edge and the segment up to 8 beyond its rim", () => {
  assert.equal(aim(164, TOP, 6, 2, false), 0);
  assert.equal(aim(164.01, TOP, 6, 2, false), -1);
  assert.equal(aim(230, LABELS, 6, 2, false), 6);
  assert.equal(aim(230.01, LABELS, 6, 2, false), -1);
  assert.equal(aim(164.01, LABELS, 6, -1, false), -1);
});

test("the wheel box holds the ring and the segment", () => {
  assert.deepEqual(extent(6, -1), { left: 156, top: 156, right: 156, bottom: 156 });
  const box = extent(6, 2);
  assert.deepEqual([box.left, box.top, box.right], [156, 156, 222]);
  assert.equal(box.bottom.toFixed(2), "192.26");
  const left = extent(6, 5);
  assert.deepEqual([left.left, left.right, left.bottom], [222, 156, 156]);
  assert.equal(left.top.toFixed(2), "192.26");
});

const walked = (key, from, n = 6, deep = 2) => {
  const seen = [from];
  for (let k = 0; k < 7; k++) seen.push(walk(key, seen.at(-1), n, deep));
  return seen.slice(1);
};

test("right and left go around the slices", () => {
  assert.deepEqual(walked("ArrowRight", -1), [0, 1, 2, 3, 4, 5, 0]);
  assert.deepEqual(walked("ArrowLeft", -1), [5, 4, 3, 2, 1, 0, 5]);
  assert.deepEqual([walk("ArrowRight", 6, 6, 2), walk("ArrowLeft", 6, 6, 2)], [3, 1]);
});

test("down and up also go out to the segment beyond the labels slice and back", () => {
  assert.deepEqual(walked("ArrowDown", -1), [0, 1, 2, 6, 3, 4, 5]);
  assert.deepEqual(walked("ArrowUp", -1), [5, 4, 3, 6, 2, 1, 0]);
  assert.deepEqual(walked("ArrowDown", -1, 6, -1), [0, 1, 2, 3, 4, 5, 0]);
});

test("another key moves no aim", () => {
  for (const key of ["Enter", " ", "r"]) assert.equal(walk(key, 0, 6, 2), null);
});

test("the middle of each option picks that option", () => {
  for (let i = 0; i <= 6; i++) {
    const { r, a } = middle(i, 6, 2);
    assert.equal(aim(r, a, 6, 2, false), i);
  }
});
