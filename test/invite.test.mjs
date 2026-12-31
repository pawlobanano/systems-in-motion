import assert from "node:assert/strict";
import { beforeEach, test } from "node:test";
import { invite } from "../web/invite.js";

const [one, two] = ["one", "two"].map((id) => ({ id, steps: [{}, {}] }));
const own = {};
let now = 0;
let due;

const at = (lesson, index = 0, more) => (own.here = { lesson, index, lab: false, ...more });
const after = (seconds) => {
  now += seconds * 1000;
  return due();
};

beforeEach(() => {
  globalThis.performance = { now: () => now };
  Object.assign(own, { able: true, left: Infinity, read: { one: [true, true], two: [false, false] } });
  due = invite({ able: () => own.able, lessons: [one, two], read: ({ id }) => own.read[id], here: () => own.here, left: () => own.left });
});

test("the hint is due some seconds after the reader goes on from the first finished lesson", () => {
  at(two);
  assert.deepEqual([due(), after(3), after(1)], [false, false, true]);
  assert.equal(after(30), true);
});

test("the hint waits while the reader is in the lesson, also at its last step", () => {
  for (const index of [1, 0]) {
    at(one, index);
    due();
    assert.equal(after(60), false);
  }
  at(one, 0, { lab: true });
  due();
  assert.equal(after(4), true);
});

test("a lesson with an open step is not finished", () => {
  own.read.one = [true, false];
  at(two);
  due();
  assert.equal(after(60), false);
});

test("the hint is due only while the page can be installed", () => {
  own.able = false;
  at(two);
  due();
  assert.equal(after(60), false);
  own.able = true;
  assert.equal(due(), true);
  own.able = false;
  assert.equal(due(), false);
});

test("each new place gets its quiet seconds first", () => {
  at(two);
  due();
  assert.equal(after(4), true);
  at(two, 1);
  assert.deepEqual([due(), after(3), after(1)], [false, false, true]);
});

test("the hint starts only with time to read it, and it never stands over the end of a story", () => {
  at(two);
  own.left = 6;
  due();
  own.left = 2;
  assert.equal(after(4), false);
  own.left = 5;
  assert.equal(due(), true);
  own.left = 1;
  assert.equal(due(), true);
  own.left = 0;
  assert.equal(due(), false);
});
