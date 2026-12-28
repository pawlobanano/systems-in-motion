import assert from "node:assert/strict";
import { test } from "node:test";
import { OUTER, RIM, SEAM } from "../web/aim.js";
import { HUB, plates } from "../web/plates.js";

const REST = { drop: 1, flow: 1, part: 1, reach: 0 };

test("at rest the slices stand between the hub and the outer radius", () => {
  const list = plates(REST, 6, 2);
  const [slice, segment, hub] = [list[0], list[6], list[7]];
  assert.equal(list.length, 8);
  assert.ok(slice.inner > HUB && slice.outer === OUTER && slice.gap > 0);
  assert.ok(segment.outer < slice.outer && segment.inner > slice.inner);
  assert.equal(hub.outer, HUB);
  assert.equal(hub.inner, -hub.outer);
});

test("the drop holds every slice before they flow out", () => {
  const list = plates({ ...REST, drop: 0.5, flow: 0, part: 0 }, 6, 2);
  for (const { outer } of list.slice(0, 7)) assert.ok(outer <= HUB * 0.5);
});

test("the full segment stands beyond its slice with a seam between them", () => {
  const list = plates({ ...REST, reach: 1 }, 6, 2);
  const { inner, outer, angle, gap } = list[6];
  assert.deepEqual([inner, outer, gap], [OUTER + SEAM, RIM, list[2].gap]);
  assert.ok(Math.abs(angle - Math.PI / 6) < 1e-9);
});

test("a wheel with no segment has the slices and the hub alone", () => {
  assert.equal(plates(REST, 6, -1).length, 7);
});
