import assert from "node:assert/strict";
import { test } from "node:test";
import { fling, track } from "../web/roll.js";

const FREE = { length: 1000, events: [] };
const LOOP = { length: 12, events: [0, 1.2, 4.95, 7.35, 9.8].map((seen) => ({ seen })) };
const near = (a, b, d = 1e-9) => assert.ok(Math.abs(a - b) < d, `${a} is not ${b}`);
const finger = (points, now) => {
  const own = track();
  for (const [t, place] of points) own.add(t, place);
  return own.speed(now ?? points.at(-1)[0]);
};
const steady = (speed, until = 160, gap = 8) => Array.from({ length: until / gap + 1 }, (_, i) => [i * gap, (speed * i * gap) / 1000]);
const film = (roll, dt) => {
  const places = [];
  while (roll.moves()) places.push(roll.step(dt));
  return places;
};
const goal = (from, speed, loop) => film(fling(from, speed, loop), 1 / 120).at(-1);

test("the speed of a finger does not depend on the number of its reports", () => {
  for (const gap of [4, 8, 16, 32]) near(finger(steady(20, 160, gap)), 20);
  near(finger(steady(-7)), -7);
});

test("only the last moment before the release counts, and a rest gives no speed", () => {
  const late = steady(20).map(([t, place]) => [t + 1000, 5 + place]);
  near(finger([[0, 0], [500, 5], ...late]), 20);
  near(finger(steady(20), 160 + 16), 20);
  assert.equal(finger(steady(20), 160 + 90), 0);
  assert.equal(finger([[0, 0]], 5), 0);
  assert.equal(finger([[0, 0], [0, 3]], 5), 0);
  assert.equal(finger([[0, 0], [1, 0.3]], 5), 0);
});

test("the finger tells how old the last drawn place is", () => {
  const own = track();
  own.add(10, 0);
  own.show();
  own.add(18, 1);
  own.add(26, 2);
  assert.equal(own.fresh(), 16);
  own.show();
  assert.equal(own.fresh(), 0);
});

test("a roll starts at the speed of the finger, only slows down, and stops in a finite time", () => {
  for (const speed of [3, 11, 23, 38, -23]) {
    const places = [100, ...film(fling(100, speed, FREE), 1 / 120)];
    const steps = places.slice(1).map((place, i) => (place - places[i]) / speed);
    near(steps[0] * 120, 1, 0.08);
    assert.ok(steps.every((step, i) => step >= 0 && (!i || step <= steps[i - 1])));
    assert.ok(places.length / 120 < 1.8);
  }
});

test("a usual swipe goes 4 to 6 s far, a strong one more than 12 s, and a slow finger starts none", () => {
  const far = (speed) => goal(100, speed, FREE) - 100;
  assert.ok(far(23) > 4 && far(23) <= 6);
  assert.ok(far(38) > 12 && far(38) < 16);
  assert.equal(fling(100, 1, FREE), null);
});

test("a roll of 60, 120 or 17 frames a second ends at the same place and the same time", () => {
  const ends = [1 / 60, 1 / 120, 1 / 17].map((dt) => {
    const places = film(fling(3, 23, LOOP), dt);
    return [places.at(-1), places.length * dt];
  });
  for (const [end, time] of ends) {
    assert.equal(end, ends[0][0]);
    near(time, ends[0][1], 0.08);
  }
});

test("a roll ends on the picture of an event near its natural end, or at an end of the tape", () => {
  const stops = [...LOOP.events.map(({ seen }) => seen), 12];
  for (const speed of [8, 15, 23, 38, -15, -23, -35]) {
    const free = goal(500, speed, FREE) - 500;
    for (let from = 0.05; from < 11.9; from += 0.1) {
      const end = goal(from, speed, LOOP);
      const part = (end - from) / free;
      assert.ok(end >= 0 && end <= 12 && part > 0 && part <= 2 + 1e-9, `${speed} ${from} ${end}`);
      if (Math.abs(free) > 4) assert.ok(stops.some((at) => Math.abs(at - end) < 1e-9), `${speed} ${from} ${end}`);
    }
  }
});

test("a finger that pushes over an end where the story stands starts no roll", () => {
  assert.equal(fling(0, -45, LOOP), null);
  assert.equal(fling(12, 45, LOOP), null);
});

test("a roll that would pass an end slows down to it and stands there", () => {
  for (const [from, speed, end] of [[10, 23, 12], [2, -23, 0], [6, 38, 12], [6, -38, 0], [11.5, 6, 12]]) {
    const places = [from, ...film(fling(from, speed, LOOP), 1 / 240)];
    const steps = places.slice(1).map((place, i) => (place - places[i]) * Math.sign(speed));
    assert.equal(places.at(-1), end);
    assert.ok(steps.every((step, i) => step >= 0 && (!i || step <= steps[i - 1] + 1e-9)), `${from} ${speed}`);
  }
});
