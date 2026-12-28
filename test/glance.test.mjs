import assert from "node:assert/strict";
import { test } from "node:test";
import { box, go, key, run } from "./page.mjs";

const note = () => box("time").children.find((at) => at.classes.has("glance"));
const shown = () => note().classes.has("on");
const words = () => note().children.at(-1).replaceAll("\u00a0", " ");

test("the hint for a long press waits for a pause in a lab with pairs of settings, and goes with the pause", () => {
  go("#/circuit-breaker/lab");
  run(12);
  assert.equal(shown(), false);
  key(" ");
  run(10);
  assert.equal(shown(), true);
  assert.equal(words(), "Przytrzymaj inne ustawienie, aby je podejrzeć");
  key(" ");
  run(0.5);
  assert.equal(shown(), false);
});

test("no hint speaks of a long press in a lab with no pairs or while two settings stand side by side", () => {
  for (const enter of [() => go("#/guard/lab"), () => (go("#/circuit-breaker/lab"), key("c"))]) {
    enter();
    run(1);
    if (box("pause").ariaLabel !== "Wznów") key(" ");
    run(20);
    assert.equal(shown(), false);
    key(" ");
  }
});
