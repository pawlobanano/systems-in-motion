import assert from "node:assert/strict";
import { test } from "node:test";
import { pause, press } from "../web/pause.js";

const still = { alt: "One moment of the story" };
const moving = {};

test("a pause of the reader lasts over a step change, and the pause of a still picture ends with its step", () => {
  const rests = pause(() => true);
  rests.hold(still);
  assert.deepEqual([rests.stands(), rests.held()], [true, true]);
  rests.hold(moving);
  assert.equal(rests.stands(), false);
  assert.equal(rests.toggle(), true);
  rests.hold(still);
  rests.hold(moving);
  assert.equal(rests.stands(), true);
  rests.play();
  assert.equal(rests.stands(), false);
});

test("one press plays a scene that stands for any reason", () => {
  const rests = pause(() => true);
  rests.hold(still);
  assert.deepEqual([rests.toggle(), rests.stands()], [false, false]);
  assert.equal(rests.stand(), true);
  assert.deepEqual([rests.toggle(), rests.stands()], [false, false]);
  rests.toggle();
  assert.deepEqual([rests.stand(), rests.held()], [false, false]);
});

test("play ends each rest, and the main button names its next act", () => {
  const rests = pause(() => true);
  rests.hold(still);
  rests.play();
  assert.deepEqual([rests.stands(), rests.held()], [false, false]);
  assert.deepEqual([{ stands: false }, { stands: true }, { stands: true, ends: true }].map((state) => press(state).name), ["pause", "play", "again"]);
});

test("a grip stops the scene but is no pause", () => {
  const rests = pause(() => false);
  rests.grip(true);
  assert.deepEqual([rests.stops(), rests.stands(), rests.gripped()], [true, false, true]);
  rests.grip(false);
  assert.equal(rests.stops(), false);
});

test("a step to come rests with a pause, or with a still picture and reduced motion", () => {
  assert.equal(pause(() => true).rests(still), true);
  assert.equal(pause(() => true).rests(moving), false);
  const rests = pause(() => false);
  assert.equal(rests.rests(still), false);
  rests.toggle();
  assert.equal(rests.rests(moving), true);
});
