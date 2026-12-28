import assert from "node:assert/strict";
import { test } from "node:test";
import { loss } from "../web/loss.js";

function watch(t) {
  t.mock.timers.enable({ apis: ["setTimeout"] });
  const states = [];
  return { states, gone: loss((state) => states.push(state)) };
}

test("a context that comes back within a moment shows no message", (t) => {
  const { states, gone } = watch(t);
  gone.lost(0, false);
  t.mock.timers.tick(1100);
  gone.back();
  t.mock.timers.tick(60000);
  assert.deepEqual(states, ["gone", ""]);
});

test("a longer loss shows the wait sentence, then the end message after 8 seconds", (t) => {
  const { states, gone } = watch(t);
  gone.lost(0, false);
  t.mock.timers.tick(1500);
  assert.equal(gone.state, "late");
  t.mock.timers.tick(6499);
  assert.equal(gone.state, "late");
  t.mock.timers.tick(1);
  assert.deepEqual(states, ["gone", "late", "over"]);
});

test("a context that comes back after the end message brings the scene back", (t) => {
  const { gone } = watch(t);
  gone.lost(0, false);
  t.mock.timers.tick(1500);
  t.mock.timers.tick(6500);
  assert.equal(gone.state, "over");
  gone.back();
  assert.equal(gone.state, "");
});

test("a second loss within a minute ends at once and for good", (t) => {
  const { states, gone } = watch(t);
  gone.lost(0, false);
  gone.back();
  gone.lost(59999, false);
  gone.back();
  gone.lost(200000, false);
  gone.seen(true);
  gone.seen(false);
  t.mock.timers.tick(60000);
  assert.deepEqual(states, ["gone", "", "over"]);
});

test("a page with no context from the start ends at once and for good", (t) => {
  const { states, gone } = watch(t);
  gone.end();
  gone.back();
  gone.seen(false);
  t.mock.timers.tick(60000);
  assert.deepEqual(states, ["over"]);
});

test("losses a minute apart each start again", (t) => {
  const { states, gone } = watch(t);
  for (const now of [0, 60000, 120000]) {
    gone.lost(now, false);
    gone.back();
  }
  assert.deepEqual(states, ["gone", "", "gone", "", "gone", ""]);
});

test("the wait counts only while the page is seen", (t) => {
  const { gone } = watch(t);
  gone.lost(0, true);
  t.mock.timers.tick(60000);
  assert.equal(gone.state, "gone");
  gone.seen(false);
  t.mock.timers.tick(1500);
  assert.equal(gone.state, "late");
  gone.seen(true);
  t.mock.timers.tick(60000);
  assert.equal(gone.state, "gone");
});

test("the end message stays through a hide and a show", (t) => {
  const { states, gone } = watch(t);
  gone.lost(0, false);
  t.mock.timers.tick(1500);
  t.mock.timers.tick(6500);
  gone.seen(true);
  gone.seen(false);
  t.mock.timers.tick(60000);
  assert.deepEqual(states, ["gone", "late", "over"]);
});

test("a show of a page with its context changes nothing", (t) => {
  const { states, gone } = watch(t);
  gone.seen(true);
  gone.seen(false);
  assert.deepEqual(states, []);
});
