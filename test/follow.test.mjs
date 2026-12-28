import assert from "node:assert/strict";
import { test } from "node:test";
import { stage } from "./ways.mjs";

const { follower, rail } = await import("../web/follow.js");
const { default: outbox } = await import("../web/lessons/transactional-outbox.js");

const screen = (scale) => ([x, y, z]) => [x * scale, (z * 0.72 - y * 0.85) * scale];
const leg = (from, to, ...points) => ({ stay: false, from, to, nodes: points.map((at, i) => ({ t: from + ((to - from) * i) / (points.length - 1), at })) });
const wait = (from, to, at) => ({ stay: true, from, to, nodes: [{ t: from, at }] });
const flat = (parts) => rail({ parts }, (at) => at);

const corner = () => flat([wait(0, 1, [0, 0]), leg(1, 2, [0, 0], [100, 0], [200, 0]), wait(2, 4, [200, 0]), leg(4, 5, [200, 0], [200, 100], [200, 200]), wait(5, 6, [200, 200])]);

function line(parts, way, blur = 0) {
  const order = way > 0 ? parts : parts.toReversed();
  const raw = order.filter(({ stay }) => !stay).flatMap(({ nodes }) => (way > 0 ? nodes : nodes.toReversed()).map(({ at }) => at));
  const points = raw.flatMap((at, i) => {
    const from = raw[i - 1] ?? at;
    const count = Math.max(1, Math.ceil(Math.hypot(at[0] - from[0], at[1] - from[1]) / 5));
    return Array.from({ length: count }, (_, k) => from.map((x, axis) => x + ((at[axis] - x) * (k + 1)) / count));
  });
  const cut = points.map((_, i) => {
    const near = points.slice(Math.max(0, i - blur), i + blur + 1);
    return [0, 1].map((axis) => near.reduce((sum, point) => sum + point[axis], 0) / near.length);
  });
  const { on, back } = order.at(-1);
  const out = way > 0 ? on : back;
  return [...cut, ...Array.from({ length: 25 }, (_, k) => raw.at(-1).map((x, axis) => x + out[axis] * k * 3))];
}

test("a thing on a leg stays under the finger", () => {
  const run = follower(corner(), 1.25);
  assert.deepEqual(run.at(), [50, 0]);
  run.to([120, 6]);
  assert.ok(Math.abs(run.at()[0] - 120) <= 1);
  assert.ok(Math.abs(run.time() - 1.6) < 0.01);
  run.to([80, -4]);
  assert.ok(Math.abs(run.at()[0] - 80) <= 1);
});

test("a pull straight at the next part of the way takes the corner, from the place of the grip", () => {
  for (const [short, sharp] of [[10, 0], [30, 0], [60, 0], [30, 60]]) {
    const bend = flat([leg(1, 2, [0, 0], [100, 0], [200, 0]), wait(2, 4, [200, 0]), leg(4, 5, [200, 0], [200 - sharp / 2, 50], [200 - sharp, 100])]);
    const from = [200 - short, 0];
    const run = follower(bend, 1 + from[0] / 200);
    const goal = [200 - sharp, 100];
    for (let k = 1; k <= 40; k++) run.to(from.map((at, i) => at + ((goal[i] - at) * k) / 40));
    assert.ok(run.time() > 4.8, `${short} ${sharp} ${run.time()}`);
  }
});

test("a thing that waits holds the finger, shows the wait, and then leaves with it", () => {
  const run = follower(corner(), 1.9);
  run.to([200, 0]);
  const waits = [6, 12, 24, 40].map((y) => {
    run.to([200, y]);
    assert.deepEqual(run.at(), [200, 0]);
    return run.waits();
  });
  assert.ok(waits.every((share, i) => share > (waits[i - 1] ?? 0) && share < 1));
  assert.ok(run.time() > 2.5 && run.time() < 4);
  run.to([200, 60]);
  assert.equal(run.waits(), null);
  assert.ok(Math.abs(run.at()[1] - 60) <= 1);
});

test("a finger that turns round in a wait takes the time back", () => {
  const run = follower(corner(), 1.9);
  run.to([200, 0]);
  run.to([200, 20]);
  run.to([200, 5]);
  assert.ok(run.time() < 2.4);
  run.to([170, 0]);
  assert.ok(run.time() < 2 && run.time() > 1.7);
});

test("a pull past an end stays at the end", () => {
  const run = follower(corner(), 5.5);
  run.to([200, 400]);
  assert.equal(run.time(), 6);
  assert.deepEqual(run.at(), [200, 200]);
});

test("a thing at rest after its trip starts at the present time and leaves after a short pull", () => {
  const run = follower(corner(), 9);
  assert.equal(run.time(), 9);
  run.to([200, 190]);
  assert.ok(run.time() < 9 && run.time() > 5);
  run.to([200, 150]);
  assert.ok(Math.abs(run.at()[1] - 150) <= 1);
});

test("steps of the keys go through each part and back", () => {
  const run = follower(corner(), 0);
  let was = 0;
  for (let i = 0; i < 60; i++) {
    run.push(12);
    assert.ok(run.time() >= was);
    was = run.time();
  }
  assert.equal(was, 6);
  for (let i = 0; i < 60; i++) run.push(-12);
  assert.equal(run.time(), 0);
  run.end(1);
  assert.equal(run.time(), 6);
});

for (const view of ["front", "iso"]) {
  test(`a finger takes each thing along its whole route and back, view ${view}`, () => {
    outbox.steps.forEach(({ scene }, i) => {
      const { trips } = stage(scene, view);
      for (const scale of [15, 34]) for (const trip of trips) for (const way of [1, -1]) for (const blur of [0, 2]) {
        const parts = rail(trip, screen(scale));
        if (parts.every(({ stay }) => stay)) continue;
        const run = follower(parts, way > 0 ? trip.from : trip.to);
        line(parts, way, blur).forEach(([x, y], k) => run.to([x + 1.5 * Math.sin(k), y + 1.5 * Math.cos(k * 1.7)]));
        const left = way > 0 ? trip.to - run.time() : run.time() - trip.from;
        assert.ok(left < 0.05, `step ${i + 1}, thing ${trip.n}, scale ${scale}, way ${way}, blur ${blur}: ${left.toFixed(2)} s are left`);
      }
    });
  });
}

test("the stations of a trip are its waits and its two ends, and a sharp turn is none", () => {
  const run = follower(corner(), 0);
  const seen = [run.station()];
  for (const by of [100, 150, 100, 400]) {
    run.push(by);
    seen.push(run.station());
  }
  assert.deepEqual(seen.map((each) => each === null), [false, true, false, true, false]);
  const turn = follower(flat([wait(0, 1, [0, 0]), leg(1, 2, [0, 0], [100, 0], [0, 0]), wait(2, 4, [0, 0])]), 1.25);
  turn.to([110, 0]);
  assert.deepEqual([turn.at(), turn.station()], [[100, 0], null]);
});
