import assert from "node:assert/strict";
import { test } from "node:test";
import { letters, muted } from "../web/letters.js";

const press = (key, more) => ({ key, target: { matches: () => false }, ...more });

test("only single characters without a modifier are shortcuts, and typing in a field is not one", () => {
  assert.deepEqual(["r", "/", ",", "Q"].map((key) => muted(press(key))), [true, true, true, true]);
  assert.deepEqual([" ", "ArrowRight", "Escape", "Tab"].map((key) => muted(press(key))), [false, false, false, false]);
  assert.equal(muted(press("r", { metaKey: true })), false);
  assert.equal(muted(press("r", { target: { matches: () => true } })), false);
});

test("the switch stops the letters and is kept for the next visit", () => {
  const kept = {};
  globalThis.localStorage = { getItem: (key) => kept[key] ?? null, setItem: (key, value) => (kept[key] = value) };
  let hear;
  globalThis.window = { addEventListener: (type, listen) => (hear = listen) };
  let stopped = 0;
  const hit = () => hear(press("r", { stopImmediatePropagation: () => stopped++ }));
  let told = 0;
  const one = letters(() => told++);
  hit();
  assert.deepEqual([one.on(), stopped], [true, 0]);
  one.flip();
  hit();
  assert.deepEqual([one.on(), stopped], [false, 1]);
  assert.deepEqual([letters().on(), told], [false, 1]);
});
