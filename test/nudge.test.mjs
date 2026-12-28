import assert from "node:assert/strict";
import { test } from "node:test";
import { nudge } from "../web/nudge.js";

function page({ still = false } = {}) {
  const state = { able: true, animations: [], pressed: null };
  const attributes = new Set();
  const part = (name) => {
    const animation = { animationName: name, cancelled: false, effect: { target: { animate: () => ({ finished: Promise.resolve() }) }, pseudoElement: null, getKeyframes: () => [{ offset: 0, translate: "none" }] } };
    animation.finished = new Promise((done) => (animation.finish = done));
    animation.cancel = () => (animation.cancelled = true);
    return animation;
  };
  globalThis.document = {
    documentElement: { toggleAttribute: (name) => attributes.add(name), removeAttribute: (name) => attributes.delete(name) },
    getAnimations: () => (attributes.has("data-nudge") ? (state.animations = state.animations.length ? state.animations : ["nudge-lift", "nudge-grip", "other"].map(part)) : []),
  };
  globalThis.getComputedStyle = () => ({ translate: "none" });
  globalThis.matchMedia = () => ({ matches: still });
  globalThis.addEventListener = (type, act) => (state.pressed = act);
  return { state, tip: nudge(() => state.able), playing: () => attributes.has("data-nudge"), settle: () => new Promise((done) => setImmediate(done)) };
}

const cancelled = ({ animations }) => animations.map((animation) => animation.cancelled);

test("the nudge has its moment while the panel can move, and not with reduced motion", () => {
  const { state, tip } = page();
  assert.equal(tip.ready(), true);
  state.able = false;
  assert.equal(tip.ready(), false);
  assert.equal(page({ still: true }).tip.ready(), false);
});

test("the play leaves nothing behind when its animations end, and does not come again", async () => {
  const { state, tip, playing, settle } = page();
  tip.show(true);
  assert.deepEqual([playing(), tip.ready()], [true, true]);
  for (const animation of state.animations) animation.finish();
  await settle();
  assert.deepEqual([playing(), tip.ready()], [false, false]);
});

test("a press or another cover during the play ends it with the return to rest", async () => {
  for (const stop of [({ state }) => state.pressed(), ({ tip }) => tip.show(false)]) {
    const own = page();
    own.tip.show(true);
    stop(own);
    assert.deepEqual([cancelled(own.state), own.playing()], [[true, true, false], true]);
    await own.settle();
    assert.deepEqual([own.playing(), own.tip.ready()], [false, false]);
  }
});
