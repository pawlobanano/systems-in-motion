import assert from "node:assert/strict";
import { test } from "node:test";
import "./three.mjs";
import { scenes } from "./outages.mjs";

const THREE = await import("three");
const { makeBreaker } = await import("../web/breaker.js");

const RIDE = 1.42 - 0.19;
const model = makeBreaker(scenes[1].entities.find(({ kind }) => kind === "breaker"));
const lever = model.shell.children.find(({ isGroup }) => isGroup);
const [blade, tip, , , grip] = lever.children;
const clips = model.shell.children.filter(({ isMesh }) => isMesh)[1];
const facts = { row: [], shift: 0, flash: 0, clock: null, trial: false, sign: null };

function at(lift) {
  model.read({ lift, says: "", ...facts });
  model.group.updateMatrixWorld(true);
  return (mesh) => new THREE.Box3().setFromObject(mesh, true);
}

function hits(mesh, x, y, z) {
  const ray = new THREE.Raycaster(new THREE.Vector3(x, y, z), new THREE.Vector3(0, 0, -1));
  mesh.material.side = THREE.DoubleSide;
  const found = ray.intersectObject(mesh, false).map(({ point }) => point.z);
  mesh.material.side = THREE.FrontSide;
  return found;
}

test("the joined tip stands between the two springs of the jaw, and they hold it", () => {
  at(0);
  const springs = hits(clips, 0.9, 1.0, 1);
  const [front, back] = hits(tip, 0.9, 1.0, 1);
  assert.equal(springs.length, 4);
  assert.ok(springs[1] > front && back > springs[2]);
  assert.ok(springs[1] - front < 0.03 && back - springs[2] < 0.03);
});

test("a call runs on the back of the joined blade, and nothing metal stands above it", () => {
  const size = at(0);
  assert.ok(Math.abs(size(blade).max.y - RIDE) < 0.02);
  for (const mesh of [tip, clips]) assert.ok(size(mesh).max.y < RIDE + 0.02);
});

test("in a trial the tip hangs free over the jaw", () => {
  const size = at(0.45);
  assert.ok(size(tip).min.y > size(clips).max.y + 0.3);
});

test("an open contact leaves a clear gap in the line", () => {
  const size = at(1);
  assert.ok(0.72 - size(tip).max.x > 0.5);
  assert.ok(size(tip).min.y > 2.5);
});

test("the grip stays on the far side of the jaw", () => {
  const size = at(0);
  assert.ok(size(grip).min.x > size(tip).max.x);
});

test("a finger beside the raised blade still finds the breaker, and nothing shows there", () => {
  at(1);
  const touch = lever.children.at(-1);
  const beside = new THREE.Vector3(1.5, 0.36, 5).applyMatrix4(lever.matrixWorld);
  const ray = new THREE.Raycaster(beside, new THREE.Vector3(0, 0, -1));
  assert.deepEqual([blade, touch].map((mesh) => ray.intersectObject(mesh, false).length > 0), [false, true]);
  assert.ok(model.pickables.includes(touch) && !touch.material.visible);
});

test("the blade has the colour of the trial only while its own breaker is half-open", () => {
  const other = makeBreaker(scenes[1].entities.find(({ kind }) => kind === "breaker"));
  const colour = () => blade.material.color.getHexString();
  at(0);
  const steel = colour();
  model.read({ lift: 0, says: "", ...facts, trial: true });
  const trial = colour();
  assert.notEqual(trial, steel);
  other.read({ lift: 0, says: "", ...facts });
  assert.equal(colour(), trial);
  at(0);
  assert.equal(colour(), steel);
});
