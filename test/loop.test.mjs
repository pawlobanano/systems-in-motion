import assert from "node:assert/strict";
import { test } from "node:test";
import { early, loop } from "../web/loop.js";

const watch = () => {
  const calls = [];
  return { calls, frames: loop((on) => calls.push(on)) };
};

test("a woken loop runs until a frame moves nothing", () => {
  const { calls, frames } = watch();
  frames.sleep(false);
  frames.end(true);
  frames.end(true);
  assert.deepEqual(calls, [true]);
  frames.end(false);
  assert.deepEqual(calls, [true, false]);
});

test("an ask starts a quiet loop once", () => {
  const { calls, frames } = watch();
  frames.sleep(false);
  frames.end(false);
  frames.ask();
  frames.ask();
  assert.deepEqual(calls, [true, false, true]);
});

test("an ask while asleep draws nothing", () => {
  const { calls, frames } = watch();
  frames.ask();
  frames.sleep(false);
  frames.sleep(true);
  frames.ask();
  assert.deepEqual(calls, [true, false]);
});

test("sleep stops a moving loop", () => {
  const { calls, frames } = watch();
  frames.sleep(false);
  frames.end(true);
  frames.sleep(true);
  assert.deepEqual(calls, [true, false]);
});

test("a screen of 120 Hz draws every second frame while nobody touches the scene, and each one under a hand", () => {
  const drawn = (rate, busy) => {
    let [last, count] = [0, 0];
    for (let i = 1; i <= rate; i++) {
      const now = (i * 1000) / rate;
      if (early(now - last, busy)) continue;
      last = now;
      count++;
    }
    return count;
  };
  assert.deepEqual([60, 90, 120].map((rate) => drawn(rate, false)), [60, 90, 60]);
  assert.equal(drawn(120, true), 120);
});
