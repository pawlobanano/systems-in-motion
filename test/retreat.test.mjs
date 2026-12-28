import assert from "node:assert/strict";
import { test } from "node:test";
import { follow } from "../web/focus.js";
import { retreat } from "../web/retreat.js";

function page() {
  const names = new Set();
  const heard = {};
  const state = { busy: null };
  const bars = { ".top": { bottom: 70 }, ".dock": { top: 820 } };
  globalThis.document = { querySelector: (name) => (bars[name] ? { getBoundingClientRect: () => bars[name] } : state.busy) };
  globalThis.addEventListener = (type, run) => (heard[type] = run);
  const classList = { add: (name) => names.add(name), remove: (name) => names.delete(name) };
  const move = (clientY) => heard.pointermove({ clientY, screenX: 5, screenY: clientY });
  return { names, state, move, press: (pointerType) => heard.pointerdown({ pointerType }), focus: (bar) => heard.focusin({ target: { closest: () => bar } }), large: retreat({ classList }) };
}

test("the bars step back two seconds after the last use in the large scene", (t) => {
  t.mock.timers.enable({ apis: ["setTimeout"] });
  const { names, move, large } = page();
  t.mock.timers.tick(5000);
  assert.equal(names.has("bare"), false);
  large(true);
  t.mock.timers.tick(1500);
  move(40);
  t.mock.timers.tick(1999);
  assert.equal(names.has("bare"), false);
  t.mock.timers.tick(1);
  assert.equal(names.has("bare"), true);
});

test("a hand on the scene leaves the bars away, and a pointer at the edge, a finger or the focus brings them back", (t) => {
  t.mock.timers.enable({ apis: ["setTimeout"] });
  const { names, move, press, focus, large } = page();
  large(true);
  t.mock.timers.tick(2000);
  for (const [act, value, away] of [[move, 400, true], [press, "mouse", true], [focus, null, true], [move, 60, false], [move, 60, true], [move, 830, false], [press, "touch", false], [focus, {}, false]]) {
    act(value);
    assert.equal(names.has("bare"), away, `${act.name} ${value}`);
    t.mock.timers.tick(2000);
    assert.equal(names.has("bare"), true);
  }
});

test("a bar in use stays, and the bars show again outside the large scene", (t) => {
  t.mock.timers.enable({ apis: ["setTimeout"] });
  const { names, state, large } = page();
  large(true);
  state.busy = {};
  t.mock.timers.tick(6000);
  assert.equal(names.has("bare"), false);
  state.busy = null;
  t.mock.timers.tick(2000);
  assert.equal(names.has("bare"), true);
  large(false);
  assert.equal(names.has("bare"), false);
  t.mock.timers.tick(9000);
  assert.equal(names.has("bare"), false);
});

test("a control of a bar keeps the bars only when the keyboard reached it", (t) => {
  t.mock.timers.enable({ apis: ["setTimeout"] });
  const heard = {};
  follow({ addEventListener: (type, run) => (heard[type] = run) });
  for (const keyed of [false, true]) {
    const { names, large } = page();
    const control = { matches: () => keyed, closest: () => ({}) };
    document.activeElement = control;
    heard.focusin({ target: control });
    large(true);
    t.mock.timers.tick(6000);
    assert.equal(names.has("bare"), !keyed);
    large(false);
  }
});
