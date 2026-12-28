import assert from "node:assert/strict";
import { afterEach, beforeEach, mock, test } from "node:test";
import { SLOP, tap } from "../web/tap.js";

function target() {
  const added = [];
  return {
    added,
    addEventListener: (type, handler) => added.push({ type, handler }),
    fire(type, event) {
      for (const entry of added) if (entry.type === type) entry.handler(event);
    },
  };
}

let page;
let stage;
let taps;
let holds;

function press(fields) {
  const event = { pointerId: 1, pointerType: "touch", isPrimary: true, clientX: 100, clientY: 200, timeStamp: 0, ...fields };
  page.fire("pointerdown", event);
  stage.fire("pointerdown", event);
  return event;
}

const move = (fields) => stage.fire("pointermove", { pointerId: 1, clientX: 100, clientY: 200, ...fields });
const lift = (fields) => page.fire("pointerup", { pointerId: 1, clientX: 100, clientY: 200, ...fields });

beforeEach(() => {
  mock.timers.enable({ apis: ["setTimeout"] });
  page = target();
  stage = target();
  taps = [];
  holds = [];
  globalThis.addEventListener = page.addEventListener;
  tap(stage, () => true, (_, count) => taps.push(count), (event) => holds.push(event));
});

afterEach(() => {
  mock.timers.reset();
  delete globalThis.addEventListener;
});

test("a still press holds once at 0.5 s with the last point of the finger", () => {
  press({ timeStamp: 0 });
  move({ clientX: 104, clientY: 203 });
  mock.timers.tick(499);
  assert.equal(holds.length, 0);
  mock.timers.tick(1);
  assert.equal(holds.length, 1);
  assert.deepEqual([holds[0].pointerId, holds[0].clientX, holds[0].clientY], [1, 104, 203]);
  mock.timers.tick(2000);
  lift({ timeStamp: 900, clientX: 104, clientY: 203 });
  assert.equal(holds.length, 1);
  assert.deepEqual(taps, []);
});

test("travel over SLOP before 0.5 s is a turn and stops the hold", () => {
  press();
  move({ clientX: 100 + SLOP + 1 });
  move({ clientX: 100 });
  mock.timers.tick(600);
  lift({ timeStamp: 700 });
  assert.deepEqual([holds.length, taps.length], [0, 0]);
});

test("a second finger stops the hold", () => {
  press();
  press({ pointerId: 2, isPrimary: false, clientX: 160 });
  mock.timers.tick(600);
  assert.equal(holds.length, 0);
});

test("a pointer cancel stops the hold", () => {
  press();
  page.fire("pointercancel", { pointerId: 1 });
  mock.timers.tick(600);
  assert.equal(holds.length, 0);
});

test("a lift before 0.5 s is a tap and no hold", () => {
  press({ timeStamp: 0 });
  mock.timers.tick(400);
  lift({ timeStamp: 400 });
  mock.timers.tick(600);
  assert.deepEqual(taps, [1]);
  assert.equal(holds.length, 0);
});

test("a tap right after a hold has count 1", () => {
  press({ timeStamp: 0 });
  mock.timers.tick(500);
  lift({ timeStamp: 650 });
  press({ pointerId: 2, timeStamp: 700 });
  lift({ pointerId: 2, timeStamp: 760 });
  press({ pointerId: 3, timeStamp: 820 });
  lift({ pointerId: 3, timeStamp: 880 });
  assert.deepEqual(taps, [1, 2]);
  assert.equal(holds.length, 1);
});

test("a press that the accept test refuses neither taps nor holds", () => {
  const other = target();
  globalThis.addEventListener = page.addEventListener;
  const seen = [];
  tap(other, () => false, () => seen.push("tap"), () => seen.push("hold"));
  other.fire("pointerdown", { pointerId: 5, isPrimary: true, clientX: 0, clientY: 0, timeStamp: 0 });
  mock.timers.tick(600);
  page.fire("pointerup", { pointerId: 5, clientX: 0, clientY: 0, timeStamp: 100 });
  assert.deepEqual(seen, []);
});
