import assert from "node:assert/strict";
import { test } from "node:test";
import { fall } from "../web/fall.js";
import { aside, free, lands, rises, stretched } from "../web/push.js";

test("a finger at the edge of the screen belongs to the system", () => {
  assert.deepEqual([0, 23, 24, 200, 388, 389].map((x) => free(x, 412)), [false, false, true, true, true, false]);
});

test("a slow release goes to the nearer step, a flick goes with the hand", () => {
  assert.equal(lands(-150, 0, 412), false);
  assert.equal(lands(-220, 0, 412), true);
  assert.equal(lands(-40, -600, 412), true);
  assert.equal(lands(-300, 600, 412), false);
  assert.equal(lands(180, 280, 412), true);
});

test("a sheet goes back after a short pull and goes on after a long pull or a flick", () => {
  assert.equal(rises(560, 480, 0, 560), true);
  assert.equal(rises(560, 420, 0, 560), false);
  assert.equal(rises(560, 540, -500, 560), false);
  assert.equal(rises(0, 60, 0, 560), false);
  assert.equal(rises(0, 150, 0, 560), true);
  assert.equal(rises(0, 40, 700, 560), true);
});

test("the rubber keeps the direction, starts 1:1 and never passes its room", () => {
  assert.ok(stretched(4, 130) > 3.7);
  assert.equal(stretched(-90, 130), -stretched(90, 130));
  assert.ok(stretched(5000, 130) < 130);
  for (let x = 1; x < 400; x += 7) assert.ok(stretched(x + 7, 130) > stretched(x, 130));
});

test("the fall starts with the speed of the hand and ends at its stop", () => {
  const { lasts, curve } = fall(200, 400, 1200);
  const path = curve.slice(7, -1).split(", ").map(Number);
  assert.equal(path[0], 0);
  assert.equal(path.at(-1), 1);
  assert.ok(path[1] * 200 > 1200 / 60 * 0.8);
  assert.ok(lasts > 200 && lasts <= 800);
  assert.ok(fall(200, 400, 0).curve !== curve);
});

test("a finger that pulls up goes aside only when it leaves its own height behind", () => {
  const up = aside({ x: 100, y: 700 });
  assert.deepEqual([700, 660, 610, 560].map((y, i) => up({ x: 100 + 9 * i, y })), [false, false, false, false]);
  assert.equal(up({ x: 146, y: 556 }), false);
  assert.equal(up({ x: 152, y: 552 }), true);
});
