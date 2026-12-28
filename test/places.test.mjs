import assert from "node:assert/strict";
import { test } from "node:test";
import { framing, layout } from "../web/layout.js";
import breaker from "../web/lessons/circuit-breaker.js";
import loadBalancing from "../web/lessons/load-balancing.js";
import outbox from "../web/lessons/transactional-outbox.js";

const VIEWS = { front: { away: [-Math.SQRT1_2, -Math.SQRT1_2], turn: Math.PI / 4, layer: 7 }, iso: { away: [0, -1], turn: 0, layer: 7.8 } };
const HALF = { service: 2.15, relay: 1.75, broker: 1.05 };
const close = (a, b) => Math.abs(a - b) < 1e-9;
const [first, second, third] = outbox.steps.map((step) => step.scene);

function measured(scene, view, spread) {
  const [ax, ay] = VIEWS[view].away;
  return new Map([...layout(scene, view, spread)].map(([id, { x, y }]) => [id, { away: x * ax + y * ay, right: -x * ay + y * ax }]));
}

for (const view of Object.keys(VIEWS)) {
  test(`${view}: the senders stand in one row and each store stands behind the shape that feeds it`, () => {
    for (const scene of [first, second, third]) {
      const spots = measured(scene, view);
      const front = scene.entities.filter(({ kind }) => HALF[kind]).map(({ id }) => spots.get(id));
      assert.ok(front.every(({ away }) => close(away, 0)));
      assert.ok(close(spots.get("db").right, spots.get("service").right));
      assert.ok(close(spots.get("warehouse").right, spots.get("broker").right));
      assert.ok(close(spots.get("db").away, spots.get("warehouse").away) && spots.get("db").away > 6);
    }
  });

  test(`${view}: the free room of the front row is shared evenly`, () => {
    const spots = measured(second, view);
    const at = (id) => spots.get(id).right;
    const left = at("relay") - HALF.relay - at("service") - HALF.service;
    assert.ok(left > 0.4 && close(left, at("broker") - HALF.broker - at("relay") - HALF.relay));
  });

  test(`${view}: the shapes of the first step keep their places in the other steps`, () => {
    const before = layout(first, view);
    for (const scene of [second, third]) for (const [id, { x, y }] of before) {
      const spot = layout(scene, view).get(id);
      assert.ok(close(spot.x, x) && close(spot.y, y), id);
    }
  });

  test(`${view}: a scene with stores faces the reader, and a scene with layers does not turn`, () => {
    for (const { turn } of layout(second, view).values()) assert.equal(turn, VIEWS[view].turn);
    for (const step of loadBalancing.steps) for (const { turn } of layout(step.scene, view).values()) assert.equal(turn, 0);
  });

  test(`${view}: the layers stand at equal distances in the direction of the links`, () => {
    const { scene } = loadBalancing.steps[2];
    const spots = measured(scene, view, 1.5);
    for (const { from, to } of scene.links) assert.ok(close(spots.get(to).away - spots.get(from).away, VIEWS[view].layer), `${from} ${to}`);
  });

  test(`${view}: a spread moves the shapes of the front row apart, and each store stays behind its shape`, () => {
    const [near, wide] = [1, 1.5].map((spread) => measured(second, view, spread));
    assert.ok(wide.get("broker").right - wide.get("relay").right > near.get("broker").right - near.get("relay").right + 1);
    for (const [store, sender] of [["db", "service"], ["warehouse", "broker"]]) assert.ok(close(wide.get(store).right, wide.get(sender).right) && close(wide.get(store).away, near.get(store).away));
  });

  test(`${view}: only the spread of a scene with layers stays the same at each stop of the text panel`, () => {
    const [layers, stores] = [loadBalancing.steps[2].scene, second].map((scene) => framing(scene, view));
    assert.ok(layers.steady && !stores.steady);
    assert.ok(stores.band > layers.band);
    assert.equal(stores.spreads[0], 1);
  });

  test(`${view}: the copies stand on the rungs of a ladder, and each breaker stands on its copy`, () => {
    const spots = measured(breaker.steps[3].scene, view);
    const at = (id) => spots.get(id);
    assert.ok(close(at("service").away, 0) && close(at("service").right, 0) && close(at("service-b").right, 0));
    assert.ok(at("service-b").away > 6 && at("buyers").away > at("service-b").away + 6);
    for (const [guard, copy] of [["breaker", "service"], ["breaker-b", "service-b"]]) assert.ok(close(at(guard).away, at(copy).away) && at(guard).right > 2);
    assert.ok(close(at("buyers").away, at("carrier").away) && close(at("buyers").right, -at("carrier").right));
    assert.ok(at("carrier").right > 5.5, "the lanes stand outside the slabs");
    for (const { turn } of layout(breaker.steps[3].scene, view).values()) assert.equal(turn, VIEWS[view].turn);
  });

  test(`${view}: beside the copies the ends stand outside the slabs, and the copies keep their places`, () => {
    const { scene } = breaker.steps[3];
    const [behind, beside] = [1, "beside"].map((spread) => measured(scene, view, spread));
    for (const id of ["service", "breaker", "service-b", "breaker-b"]) assert.deepEqual(beside.get(id), behind.get(id));
    for (const id of ["buyers", "carrier"]) assert.ok(beside.get(id).away > 0 && beside.get(id).away < beside.get("service-b").away && Math.abs(beside.get(id).right) > 6.5);
    const one = breaker.steps[2].scene;
    assert.deepEqual(layout(one, view, "beside"), layout(one, view));
  });

  test(`${view}: the copy of step 3 keeps its place in step 4, and the ends go outwards and back`, () => {
    const [before, after] = [2, 3].map((i) => measured(breaker.steps[i].scene, view));
    for (const id of ["service", "breaker"]) assert.deepEqual(after.get(id), before.get(id));
    for (const id of ["buyers", "carrier"]) assert.ok(after.get(id).away > before.get(id).away && Math.abs(after.get(id).right) > Math.abs(before.get(id).right));
  });
}
