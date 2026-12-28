import assert from "node:assert/strict";
import { test } from "node:test";

const heard = {};
const style = { setProperty() {}, removeProperty() {} };
const stage = { style, addEventListener: (type, run) => (heard[type] = run) };
let card;
globalThis.innerWidth = 1440;
globalThis.innerHeight = 900;
globalThis.document = {
  createElement: () => (card = { style: {}, append() {}, replaceChildren() {}, getBoundingClientRect: () => ({ width: 200, height: 100 }) }),
  body: { append() {} },
};
const { hover } = await import("../web/hover.js");

let under = null;
const { hush, clear, aim } = hover(stage, () => under, (id) => ({ nodes: [id] }));
const move = (x, id = under, buttons = 0) => {
  under = id;
  heard.pointermove({ clientX: x, clientY: 0, buttons });
};
const press = () => {
  clear();
  move(100, "app-1");
  assert.equal(card.hidden, false);
  hush("app-1");
  assert.equal(card.hidden, true);
};
const start = (t) => {
  t.mock.timers.enable({ apis: ["setTimeout"] });
  press();
};

test("after a press the card stays away while the pointer stands or moves a little", (t) => {
  start(t);
  move(101, "app-1", 1);
  move(110);
  t.mock.timers.tick(5000);
  assert.equal(card.hidden, true);
});

test("the card comes back when the pointer has moved away and rested on the shape", (t) => {
  start(t);
  move(130);
  t.mock.timers.tick(399);
  move(140);
  t.mock.timers.tick(399);
  assert.equal(card.hidden, true);
  t.mock.timers.tick(1);
  assert.equal(card.hidden, false);
});

test("another shape, or the same shape after a way out, shows its card at once", (t) => {
  start(t);
  move(120, "app-2");
  assert.equal(card.hidden, false);
  press();
  move(120, null);
  move(100, "app-1");
  assert.equal(card.hidden, false);
});

test("the card goes away when the scene moves its shape from under a still pointer", () => {
  press();
  move(300, "app-2");
  aim();
  assert.equal(card.hidden, false);
  under = null;
  aim();
  assert.equal(card.hidden, true);
  under = "app-2";
  aim();
  assert.equal(card.hidden, true);
});
