import assert from "node:assert/strict";
import { test } from "node:test";
import { flicker, softness } from "../web/flicker.js";

const FRAME = 1 / 60;

function hand(speed, seconds, guard = flicker()) {
  let most = Infinity;
  for (let i = 1; i <= Math.round(seconds / FRAME); i++) most = guard(FRAME, i * speed * FRAME);
  return most;
}

function flashes(rate, most) {
  const turns = [];
  let [light, low, high, way] = [0, 0, 0, 0];
  for (let i = 0; i < 240; i++) {
    const next = Math.floor(2 * rate * i * FRAME) % 2;
    light += Math.max(-most, Math.min(most, next - light));
    [low, high] = [Math.min(low, light), Math.max(high, light)];
    const turned = way < 1 && light - low >= 0.1 ? 1 : way > -1 && high - light >= 0.1 ? -1 : 0;
    if (!turned) continue;
    way = turned;
    low = high = light;
    turns.push(i * FRAME);
  }
  return Math.max(0, ...turns.map((from) => turns.filter((t) => t >= from && t < from + 1).length)) / 2;
}

test("softness: nothing at a slow hand, all of it at a fast hand", () => {
  assert.equal(softness(0), 0);
  assert.equal(softness(1.6), 0);
  assert.equal(softness(100), 1);
  assert.ok(softness(7) < softness(8));
});

test("flicker: play at 2x and a slow hand change nothing", () => {
  for (const speed of [0, 1.6, 6]) assert.equal(hand(speed, 3), Infinity);
});

test("flicker: one jump of the time changes nothing", () => {
  const guard = flicker();
  hand(1, 1, guard);
  assert.equal(guard(FRAME, 20), Infinity);
});

test("flicker: the picture is free again soon after the hand stops", () => {
  const guard = flicker();
  assert.ok(hand(60, 1, guard) < 1);
  let frames = 0;
  while (guard(FRAME, 60) !== Infinity) frames++;
  assert.ok(frames * FRAME < 0.5);
});

test("flicker: under a fast hand no point can flash more than three times in a second", () => {
  const most = hand(60, 2);
  for (const rate of [3.5, 4, 5, 6, 8, 12]) {
    assert.ok(flashes(rate, 1) > 3);
    assert.ok(flashes(rate, most) <= 3);
  }
});
