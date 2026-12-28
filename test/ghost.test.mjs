import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import { ghost } from "../web/ghost.js";

function target() {
  const added = [];
  return {
    added,
    addEventListener: (type, handler, capture) => added.push({ type, handler, capture }),
    fire(type, event) {
      for (const entry of added) if (entry.type === type) entry.handler(event);
      return event;
    },
  };
}

function event(fields = {}) {
  const e = { isTrusted: true, target: null, timeStamp: 1100, stopped: 0, prevented: 0, ...fields };
  e.stopPropagation = () => e.stopped++;
  e.preventDefault = () => e.prevented++;
  return e;
}

const seen = (e) => [e.stopped, e.prevented];

test("listeners: pointerdown, keydown and click, all in the capture phase", () => {
  const t = target();
  ghost(t);
  assert.deepEqual(
    t.added.map(({ type, capture }) => [type, capture]),
    [
      ["pointerdown", true],
      ["keydown", true],
      ["click", true],
    ],
  );
});

test("listeners with press: mousedown comes before click", () => {
  const t = target();
  ghost(t, { press: true });
  assert.deepEqual(
    t.added.map(({ type, capture }) => [type, capture]),
    [
      ["pointerdown", true],
      ["keydown", true],
      ["mousedown", true],
      ["click", true],
    ],
  );
});

test("a guard that is not armed lets clicks through", () => {
  const t = target();
  ghost(t);
  assert.deepEqual(seen(t.fire("click", event())), [0, 0]);
});

test("an armed guard drops exactly the next trusted click", () => {
  const t = target();
  const guard = ghost(t);
  guard.arm(1000);
  assert.deepEqual(seen(t.fire("click", event())), [1, 1]);
  assert.deepEqual(seen(t.fire("click", event())), [0, 0]);
});

test("pointerdown and keydown disarm", () => {
  for (const type of ["pointerdown", "keydown"]) {
    const t = target();
    const guard = ghost(t);
    guard.arm(1000);
    t.fire(type, event({ isTrusted: false }));
    assert.deepEqual(seen(t.fire("click", event())), [0, 0], type);
  }
});

test("an untrusted click passes and keeps the guard armed", () => {
  const t = target();
  const guard = ghost(t);
  guard.arm(1000);
  assert.deepEqual(seen(t.fire("click", event({ isTrusted: false }))), [0, 0]);
  assert.deepEqual(seen(t.fire("click", event())), [1, 1]);
});

test("the limit: a click 599 ms after the arm is dropped, a click 600 ms after it passes", () => {
  const t = target();
  const guard = ghost(t);
  guard.arm(1000);
  assert.deepEqual(seen(t.fire("click", event({ timeStamp: 1599 }))), [1, 1]);
  guard.arm(1000);
  assert.deepEqual(seen(t.fire("click", event({ timeStamp: 1600 }))), [0, 0]);
});

test("a late click clears the flag", () => {
  const t = target();
  const guard = ghost(t);
  guard.arm(1000);
  t.fire("click", event({ timeStamp: 1700 }));
  assert.deepEqual(seen(t.fire("click", event({ timeStamp: 1100 }))), [0, 0]);
});

test("a slow handler between the arm and the click does not count: the guard reads the event times only", (t) => {
  const page = target();
  const guard = ghost(page);
  guard.arm(1000);
  t.mock.timers.enable({ apis: ["Date"], now: 0 });
  t.mock.timers.tick(5000);
  t.mock.method(performance, "now", () => performance.timeOrigin + 5000);
  assert.deepEqual(seen(page.fire("click", event({ timeStamp: 1020 }))), [1, 1]);
});

test("renew moves the arm of an armed guard to a later time", () => {
  const t = target();
  const guard = ghost(t);
  guard.arm(1000);
  guard.renew(2000);
  assert.deepEqual(seen(t.fire("click", event({ timeStamp: 2599 }))), [1, 1]);
});

test("renew does not arm a guard that was never armed or that a pointerdown, keydown or click cleared", () => {
  const t = target();
  const guard = ghost(t);
  guard.renew(2000);
  assert.deepEqual(seen(t.fire("click", event({ timeStamp: 2100 }))), [0, 0]);
  for (const type of ["pointerdown", "keydown", "click"]) {
    guard.arm(1000);
    t.fire(type, event());
    guard.renew(2000);
    assert.deepEqual(seen(t.fire("click", event({ timeStamp: 2100 }))), [0, 0], type);
  }
});

test("inside: a click in the node only stops propagation", () => {
  const card = { contains: (node) => node === "in" };
  const t = target();
  const guard = ghost(t, { inside: card });
  guard.arm(1000);
  assert.deepEqual(seen(t.fire("click", event({ target: "in" }))), [1, 0]);
  assert.deepEqual(seen(t.fire("click", event({ target: "in" }))), [0, 0]);
});

test("inside: a click outside the node disarms and passes", () => {
  const card = { contains: (node) => node === "in" };
  const t = target();
  const guard = ghost(t, { inside: card });
  guard.arm(1000);
  assert.deepEqual(seen(t.fire("click", event({ target: "out" }))), [0, 0]);
  assert.deepEqual(seen(t.fire("click", event({ target: "in" }))), [0, 0]);
});

test("inside: a click in the node after the limit passes", () => {
  const card = { contains: (node) => node === "in" };
  const t = target();
  const guard = ghost(t, { inside: card });
  guard.arm(1000);
  assert.deepEqual(seen(t.fire("click", event({ target: "in", timeStamp: 1600 }))), [0, 0]);
});

test("press: a trusted mousedown is prevented only while armed, and does not disarm", () => {
  const t = target();
  const guard = ghost(t, { press: true });
  assert.deepEqual(seen(t.fire("mousedown", event())), [0, 0]);
  guard.arm(1000);
  assert.deepEqual(seen(t.fire("mousedown", event({ isTrusted: false }))), [0, 0]);
  assert.deepEqual(seen(t.fire("mousedown", event())), [0, 1]);
  assert.deepEqual(seen(t.fire("click", event())), [1, 1]);
  assert.deepEqual(seen(t.fire("mousedown", event())), [0, 0]);
});

test("press: the mousedown guard has the same limit", () => {
  const t = target();
  const guard = ghost(t, { press: true });
  guard.arm(1000);
  assert.deepEqual(seen(t.fire("mousedown", event({ timeStamp: 1599 }))), [0, 1]);
  assert.deepEqual(seen(t.fire("mousedown", event({ timeStamp: 1600 }))), [0, 0]);
  assert.deepEqual(seen(t.fire("click", event({ timeStamp: 1601 }))), [0, 0]);
});

test("without press a mousedown has no listener", () => {
  const t = target();
  const guard = ghost(t);
  guard.arm(1000);
  assert.deepEqual(seen(t.fire("mousedown", event())), [0, 0]);
});

test("each guard has its own flag", () => {
  const t = target();
  ghost(t);
  const two = ghost(t, { inside: { contains: (n) => n === "in" } });
  two.arm(1000);
  const e = t.fire("click", event({ target: "out" }));
  assert.deepEqual([e.stopped, e.prevented], [0, 0]);
});

test("ghost.js imports nothing", () => {
  const source = readFileSync(new URL("../web/ghost.js", import.meta.url), "utf8");
  assert.doesNotMatch(source, /^import /m);
  assert.doesNotMatch(source, /\b(window|document|location|matchMedia|performance|Date)\b/);
});
