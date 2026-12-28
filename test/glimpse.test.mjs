import assert from "node:assert/strict";
import { test } from "node:test";

const page = new EventTarget();
globalThis.addEventListener = page.addEventListener.bind(page);
globalThis.removeEventListener = (type, hear, capture) => page.removeEventListener(type, hear, { capture });
const { glimpse } = await import("../web/glimpse.js");

const marks = new Set();
const button = { value: "breaker", closest: () => button, classList: { add: (name) => marks.add(name), remove: (name) => marks.delete(name) } };

function open() {
  const heard = {};
  const said = [];
  glimpse({ addEventListener: (type, run) => (heard[type] = run) }, { takes: () => true, show: ({ value }) => said.push(value), hide: () => said.push("back") });
  const finger = (type, { at = 0, ...more } = {}) => Object.assign(Object.defineProperty(new Event(type, { cancelable: true }), "timeStamp", { value: at }), { pointerId: 1, clientX: 0, clientY: 0, ...more });
  return { heard, said, down: (pointerType = "touch") => heard.pointerdown({ target: button, pointerId: 1, pointerType, clientX: 0, clientY: 0, button: 0, timeStamp: 0 }), send: (type, more) => page.dispatchEvent(finger(type, more)) };
}

test("a long press shows a setting, and the release takes it back", (t) => {
  t.mock.timers.enable({ apis: ["setTimeout"] });
  const { said, down, send } = open();
  down();
  t.mock.timers.tick(200);
  assert.deepEqual(said, []);
  t.mock.timers.tick(30);
  assert.deepEqual(said, ["breaker"]);
  send("pointerup");
  assert.deepEqual(said, ["breaker", "back"]);
});

test("a tap and a moved finger show nothing", (t) => {
  t.mock.timers.enable({ apis: ["setTimeout"] });
  const { said, down, send } = open();
  down();
  send("pointerup");
  t.mock.timers.tick(500);
  down();
  send("pointermove", { clientX: 30 });
  t.mock.timers.tick(500);
  assert.deepEqual(said, []);
});

test("a pull up on the bar takes the look back at once, and the release chooses nothing", (t) => {
  t.mock.timers.enable({ apis: ["setTimeout"] });
  const { said, down, send } = open();
  down();
  t.mock.timers.tick(230);
  send("pointermove", { clientX: 14 });
  assert.deepEqual([said, [...marks]], [["breaker"], ["glimpsed"]]);
  send("pointermove", { clientY: -12 });
  assert.deepEqual([said, [...marks]], [["breaker", "back"], []]);
  send("pointerup", { at: 300 });
  assert.equal(send("click"), false);
  t.mock.timers.tick(100);
  assert.deepEqual(said, ["breaker", "back"]);
});

test("a mouse that moves up keeps the look", (t) => {
  t.mock.timers.enable({ apis: ["setTimeout"] });
  const { said, down, send } = open();
  down("mouse");
  t.mock.timers.tick(230);
  send("pointermove", { clientY: -40 });
  assert.deepEqual(said, ["breaker"]);
  send("pointerup", { at: 900 });
  t.mock.timers.tick(100);
  assert.deepEqual(said, ["breaker", "back"]);
});

test("a held space bar shows a setting too, and it does not press the button", () => {
  const { heard, said } = open();
  let stopped = 0;
  const key = (repeat) => ({ key: " ", repeat, target: button, type: "keyup", preventDefault: () => stopped++ });
  heard.keydown(key(false));
  heard.keydown(key(true));
  heard.keydown(key(true));
  heard.keyup(key(false));
  assert.deepEqual(said, ["breaker", "back"]);
  assert.equal(stopped, 1);
});

test("a slow tap still chooses the setting, and a real hold does not", (t) => {
  t.mock.timers.enable({ apis: ["setTimeout"] });
  const chosen = (at) => {
    const { down, send } = open();
    down();
    t.mock.timers.tick(at);
    send("pointerup", { at });
    const click = send("click");
    t.mock.timers.tick(100);
    return click;
  };
  assert.deepEqual([120, 300, 450, 520, 900].map(chosen), [true, true, true, false, false]);
});
