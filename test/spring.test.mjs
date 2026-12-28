import assert from "node:assert/strict";
import { test } from "node:test";
import { spring } from "../web/spring.js";

const TURN = 2 * Math.PI;
const near = (actual, expected, slack = 1e-9) => assert.ok(Math.abs(actual - expected) < slack, `${actual} is not ${expected}`);
const run = (s, seconds, dt) => {
  for (let i = 0; i < Math.round(seconds / dt); i++) s.step(dt);
  return s;
};

test("a new spring is at rest", () => {
  const s = spring(3);
  assert.equal(s.step(0.016), false);
  assert.equal(s.value(), 3);
});

test("a critical spring follows 1 - (1 + t) / e^t", () => {
  const s = spring(0, { response: TURN, damping: 1 });
  s.to(1);
  assert.equal(s.step(1), true);
  near(s.value(), 0.2642411177);
  s.step(1);
  near(s.value(), 0.5939941503);
});

test("a damping of 0.6 gives an overshoot of 9.48% after half a swing", () => {
  const s = spring(0, { response: TURN, damping: 0.6 });
  s.to(1);
  s.step(Math.PI / 0.8);
  near(s.value(), 1.0947802248);
});

test("a critical spring never passes its target", () => {
  const s = spring(0, { response: 0.3, damping: 1 });
  s.to(1);
  for (let i = 0; i < 100; i++) {
    s.step(1 / 120);
    assert.ok(s.value() <= 1);
  }
});

test("a damping above 1 acts as 1", () => {
  const firm = spring(0, { response: 0.3, damping: 2 });
  const plain = spring(0, { response: 0.3, damping: 1 });
  for (const s of [firm, plain]) {
    s.to(1);
    s.step(0.05);
  }
  assert.equal(firm.value(), plain.value());
});

test("the size of the step does not change the path", () => {
  for (const damping of [0.6, 1]) {
    const [fast, slow, late] = [1 / 120, 1 / 60, 0.05].map((dt) => {
      const s = spring(0, { response: 0.3, damping });
      s.to(1);
      return run(s, 0.1, dt);
    });
    near(fast.value(), slow.value());
    near(fast.value(), late.value());
  }
});

test("a very long step lands on the target", () => {
  const s = spring(0, { response: 0.05, damping: 0.5 });
  s.to(1);
  assert.equal(s.step(1000), false);
  assert.equal(s.value(), 1);
});

test("a new target keeps the value and the speed", () => {
  const s = spring(0, { response: 0.3, damping: 0.8 });
  s.to(1);
  s.step(0.08);
  const before = s.value();
  s.step(1e-5);
  const turned = s.value();
  s.to(0, { response: 0.16, damping: 1 });
  assert.equal(s.value(), turned);
  s.step(1e-5);
  near((s.value() - turned) / (turned - before), 1, 0.01);
});

test("a tuning holds for one target only", () => {
  const one = spring(0, { response: 0.3 });
  const two = spring(0, { response: 0.3 });
  one.to(5, { response: 0.1 });
  one.set(0);
  for (const s of [one, two]) {
    s.to(1);
    s.step(0.05);
  }
  assert.equal(one.value(), two.value());
});

test("a kick rises to speed / (e * rate) and comes back", () => {
  const s = spring(0, { response: TURN, damping: 1 });
  s.kick(Math.E);
  s.step(1);
  near(s.value(), 1);
  assert.equal(s.step(20), false);
  assert.equal(s.value(), 0);
});

test("a pass over the target is not a rest", () => {
  const s = spring(-1e-9, { response: 0.3, damping: 0.6 });
  s.to(0);
  s.kick(5);
  assert.equal(s.step(1e-6), true);
});

test("a spring stops within the rest distance and lands on the target", () => {
  const s = spring(0, { response: 0.3, damping: 1, rest: 0.5 });
  s.to(100);
  let last = 0;
  while (s.step(1 / 60)) last = s.value();
  assert.ok(100 - last < 5);
  assert.equal(s.value(), 100);
  assert.equal(s.step(1 / 60), false);
});

test("a set lands at once and stops the motion", () => {
  const s = spring(0);
  s.to(1);
  s.step(0.05);
  s.set(1);
  assert.equal(s.value(), 1);
  assert.equal(s.step(0.016), false);
  assert.equal(s.value(), 1);
});

test("a step of no time changes nothing", () => {
  const s = spring(0);
  s.to(1);
  assert.equal(s.step(0), true);
  assert.equal(s.value(), 0);
});
