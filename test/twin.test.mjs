import assert from "node:assert/strict";
import { test } from "node:test";
import "./three.mjs";

globalThis.matchMedia = () => ({ matches: false });
const THREE = await import("three");
const { Diorama } = await import("../web/diorama.js");
const { Twin } = await import("../web/twin.js");
const { lessons } = await import("./lessons.mjs");
const { fresh } = await import("../web/place.js");

const { lab } = lessons.find(({ id }) => id === "circuit-breaker");
const scene = (places) => lab.step({ ...fresh(lab), places }).scene;

function open() {
  const world = { scene: new THREE.Scene(), tickers: new Set(), bloom: { shield() {} }, renderer: {}, camera: new THREE.PerspectiveCamera(), ask() {}, compile() {} };
  const lead = new Diorama(world);
  lead.show(scene("long"), "pl", { fresh: true });
  const twin = Object.assign(new Twin(world, lead), { setTheme() {} });
  const run = (seconds) => {
    for (let i = 0; i < seconds * 20; i++) for (const one of twin.scene ? [lead, twin] : [lead]) one.tick(0.05);
  };
  return { world, lead, twin, run };
}

test("the twin stands at the same second as its lead, in a run, in a pause and after a pull of the tape", () => {
  const { lead, twin, run } = open();
  run(3);
  twin.open(scene("long-breaker"), "pl");
  for (const act of [() => {}, () => (lead.speed = 2), () => (lead.paused = true), () => lead.seek(15.6), () => lead.seek(30), () => (lead.paused = false)]) {
    act();
    run(1.5);
    assert.deepEqual(twin.now(), lead.now());
  }
  lead.seek(15.6);
  lead.paused = true;
  run(0.1);

  assert.equal(lead.totals()[0].value, 4);
  assert.equal(twin.totals()[0].value, 2);
});

test("a comparison ends on both sides in one frame, and both go back together", () => {
  const { lead, twin, run } = open();
  twin.open(scene("long-breaker"), "pl");
  lead.seek(lead.loop().length - 1);
  let frames = 0;
  while (!lead.now().ends) {
    assert.ok(!twin.now().ends && frames++ < 60);
    run(0.05);
  }
  assert.deepEqual([twin.now(), twin.now().ends], [lead.now(), true]);
  run(1);
  assert.deepEqual(twin.now(), lead.now());
  lead.seek(0);
  run(0.5);
  assert.deepEqual([twin.now(), twin.now().ends], [lead.now(), false]);
});

test("the twin opens complete, on the places of its lead, and does not touch the tickers of the world", () => {
  const { world, lead, twin, run } = open();
  run(3);
  twin.open(scene("long-breaker"), "pl");
  assert.equal(world.tickers.size, 1);
  for (const [id, { model }] of lead.models) assert.deepEqual(twin.models.get(id).model.group.position.toArray(), model.group.position.toArray(), id);
  assert.ok([...twin.models.values()].every(({ rise, model }) => rise === 1 && model.tag.object.visible));
  twin.open(scene("long"), "pl");
  assert.equal(twin.leaving.length, 0);
  assert.deepEqual([...twin.models.keys()], [...lead.models.keys()]);
});
