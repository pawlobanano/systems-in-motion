import assert from "node:assert/strict";
import { test } from "node:test";
import "./three.mjs";

const THREE = await import("three");
const { Elbow } = await import("../web/elbow.js");
const { way } = await import("../web/ports.js");

const shape = (x, z, rung) => ({ model: { group: { position: new THREE.Vector3(x, 0, z), rotation: { y: 0 } }, rung } });

test("only the wire of a slab has a corner, and the corner stands in the lane of the other end", () => {
  const ports = [[4, 0, 0], [0, 0, 1]];
  assert.equal(way([shape(0, 0), shape(6, -7)], ports).length, 2);
  const [from, corner, to] = way([shape(0, 0, 1.75), shape(6, -7)], ports);
  assert.deepEqual([from, corner, to].map(({ x, z }) => [x, z]), [[4, 0], [6, 0], [6, -6]]);
});

test("a door of a shape with no slab has a finite corner in each lane", () => {
  for (const x of [-6, 0, 1, 6])
    for (const spot of way([shape(0, 0), shape(x, -7)], [[4, 0, 0], [0, 0, 1]], "message")) assert.ok(spot.toArray().every(Number.isFinite), String(x));
});

test("a wire goes round its corner in a small curve", () => {
  const elbow = new Elbow();
  elbow.v1.set(5, 0, 0);
  elbow.v2.set(5, 0, -5);
  assert.ok(Math.abs(elbow.getPoint(0.5).distanceTo(elbow.v1) - 0.32) < 0.01);
  assert.deepEqual([0.3, 0.7].map((t) => elbow.getPoint(t).toArray().map((v) => Number(v.toFixed(3)))), [[3, 0, 0], [5, 0, -2]]);
});
