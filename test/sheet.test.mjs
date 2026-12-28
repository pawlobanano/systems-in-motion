import assert from "node:assert/strict";
import { test } from "node:test";
import { Sheet, heights } from "../web/sheet.js";
import { felt } from "./felt.mjs";

const STOPS = { "var(--peek)": 150, "var(--middle)": 400, "var(--full)": 700, "var(--room)": 700, "var(--least)": 0, "var(--lift)": 0 };

function page(t, tall = 150) {
  t.mock.method(performance, "now", () => 1100);
  const added = [];
  const listen = (node) => ({ addEventListener: (type, handler, options) => added.push({ node, type, handler, capture: options === true }) });
  const captured = new Set();
  const names = new Set();
  const moves = [];
  const root = { dataset: {}, classList: { add: (name) => names.add(name), remove: (...gone) => gone.forEach((name) => names.delete(name)), contains: (name) => names.has(name) }, style: { setProperty() {}, removeProperty() {} }, getAnimations: () => moves };
  const card = {
    style: {},
    ...listen("card"),
    querySelector: () => null,
    getBoundingClientRect: () => ({ height: card.style.height === "max-content" ? 700 : tall }),
    appendChild: (probe) => probe,
    setPointerCapture: (id) => captured.add(id),
    hasPointerCapture: (id) => captured.has(id),
    releasePointerCapture: (id) => captured.delete(id),
  };
  globalThis.window = listen("window");
  globalThis.addEventListener = window.addEventListener;
  globalThis.document = {
    documentElement: root,
    createElement: () => ({ style: {}, getBoundingClientRect() { return { height: STOPS[this.style.height] }; }, remove() {} }),
  };
  const sheet = new Sheet({ grip: listen("grip"), card, word: ".word", text: ".scroll", zones: "h1", active: () => true, moved() {}, settled() {} });
  const fire = (type, fields = {}, node = "window") => {
    const event = { type, isTrusted: true, isPrimary: true, button: 0, buttons: 0, pointerId: 1, clientX: 100, clientY: 600, target: node === "card" ? card : null, stopped: 0, ...fields };
    event.stopPropagation = () => event.stopped++;
    event.preventDefault = () => {};
    const run = (where, capture) => added.filter((entry) => entry.node === where && entry.type === type && entry.capture === capture).forEach((entry) => entry.handler(event));
    run("window", true);
    if (node !== "window") run(node, false);
    run("window", false);
    return event;
  };
  fire("pointerdown", { timeStamp: 1000 }, "grip");
  fire("pointermove", { buttons: 1, clientY: 560, timeStamp: 1050 });
  assert.equal(sheet.dragging, true);
  return { sheet, fire, names, moves };
}

const STOP = { set: (sheet) => sheet.set("peek"), fit: (sheet) => sheet.fit() };

test("a drag that set() or fit() stops arms the guard at the release of its pointer", (t) => {
  for (const [name, stop] of Object.entries(STOP)) {
    const { sheet, fire } = page(t);
    stop(sheet);
    fire("lostpointercapture", { timeStamp: 1110 }, "card");
    fire("pointerup", { timeStamp: 3000 });
    assert.equal(fire("click", { timeStamp: 3000 }).stopped, 1, name);
  }
});

test("a click between the stop and the release is dropped within the limit, and the release does not arm again", (t) => {
  const { sheet, fire } = page(t);
  sheet.set("peek");
  assert.equal(fire("click", { timeStamp: 1500 }).stopped, 1);
  fire("pointerup", { timeStamp: 3000 });
  assert.equal(fire("click", { timeStamp: 3000 }).stopped, 0);
});

test("a pointercancel ends the wait with no arm", (t) => {
  const { sheet, fire } = page(t);
  sheet.set("peek");
  fire("pointercancel", { timeStamp: 3000 });
  assert.equal(fire("click", { timeStamp: 3100 }).stopped, 0);
});

test("a pointerdown or keydown between the stop and the release clears the flag", (t) => {
  for (const [type, fields] of [
    ["pointerdown", { pointerId: 2 }],
    ["keydown", {}],
  ]) {
    const { sheet, fire } = page(t);
    sheet.set("peek");
    fire(type, { timeStamp: 2000, ...fields });
    fire("pointerup", { timeStamp: 3000 });
    assert.equal(fire("click", { timeStamp: 3000 }).stopped, 0, type);
  }
});

test("a drag that ends with its pointerup arms the guard at the pointerup time", (t) => {
  const { fire } = page(t);
  fire("pointerup", { timeStamp: 3000 });
  assert.equal(fire("click", { timeStamp: 3599 }).stopped, 1);
});

test("a pointerup of another pointer does not end the wait of the held pointer", (t) => {
  const { sheet, fire } = page(t);
  sheet.set("peek");
  fire("pointerup", { pointerId: 2, timeStamp: 1500 });
  fire("pointerup", { timeStamp: 3000 });
  assert.equal(fire("click", { timeStamp: 3000 }).stopped, 1);
});

test("two drags that set() stops each arm the guard at the release of their own pointer", (t) => {
  const { sheet, fire } = page(t);
  sheet.set("peek");
  fire("pointerdown", { pointerId: 2, timeStamp: 1200 }, "grip");
  fire("pointermove", { pointerId: 2, buttons: 1, clientY: 560, timeStamp: 1250 });
  assert.equal(sheet.dragging, true);
  sheet.set("peek");
  fire("pointerup", { timeStamp: 3000 });
  assert.equal(fire("click", { timeStamp: 3000 }).stopped, 1);
});

test("the root keeps the class of a drag until it has the class of the glide", (t) => {
  const { fire, names } = page(t);
  const measure = document.createElement;
  const seen = [];
  document.createElement = (tag) => (seen.push([...names]), measure(tag));
  fire("pointerup", { timeStamp: 3000 });
  assert.deepEqual(seen, [["dragging"]]);
  assert.deepEqual([...names], ["moving"]);
});

test("fit() ends the class of a drag, also when the panel is not in use", (t) => {
  for (const used of [true, false]) {
    const { sheet, names } = page(t);
    sheet.active = () => used;
    sheet.fit();
    assert.equal(names.has("dragging"), false, `${used}`);
  }
});

test("the glide ends after the panel and the chip have both stopped", async (t) => {
  const { sheet, names, moves } = page(t);
  const stop = {};
  for (const transitionProperty of ["--sheet", "--corner"]) moves.push({ transitionProperty, finished: new Promise((done) => (stop[transitionProperty] = done)) });
  sheet.set("half");
  stop["--sheet"]();
  await new Promise(setImmediate);
  assert.equal(names.has("moving"), true);
  stop["--corner"]();
  await new Promise(setImmediate);
  assert.equal(names.has("moving"), false);
});

test("heights: with no least the full stop is the room", () => {
  assert.deepEqual(heights({ peek: 180, middle: 351, room: 585, least: 0, content: 600 }), { sizes: { peek: 180, half: 351, full: 585 }, kept: { peek: "peek", half: "half", full: "full" } });
});

test("heights: with a least the full stop is the content, at most the room less the least", () => {
  const all = { peek: "peek", half: "half", full: "full" };
  assert.deepEqual(heights({ peek: 180, middle: 499, room: 832, least: 120, content: 600 }), { sizes: { peek: 180, half: 499, full: 600 }, kept: all });
  assert.deepEqual(heights({ peek: 180, middle: 499, room: 832, least: 120, content: 900 }), { sizes: { peek: 180, half: 499, full: 712 }, kept: all });
});

test("heights: the half stop goes up to a text that is longer by at most the snap distance", () => {
  const all = { peek: "peek", half: "half", full: "full" };
  assert.deepEqual(heights({ peek: 180, middle: 439, room: 732, least: 234, content: 454 }), { sizes: { peek: 180, half: 454, full: 454 }, kept: { ...all, full: "half" } });
  assert.deepEqual(heights({ peek: 180, middle: 429, room: 715, least: 0, content: 442 }), { sizes: { peek: 180, half: 442, full: 715 }, kept: all });
  assert.deepEqual(heights({ peek: 180, middle: 429, room: 715, least: 0, content: 454 }), { sizes: { peek: 180, half: 429, full: 715 }, kept: all });
});

test("heights: a half stop that goes up to the text leaves the least of the scene free", () => {
  assert.deepEqual(heights({ peek: 180, middle: 499, room: 832, least: 320, content: 520 }), { sizes: { peek: 180, half: 512, full: 512 }, kept: { peek: "peek", half: "half", full: "half" } });
});

test("heights: a half stop that leaves less scene than the least goes to full, which is the content up to the room", () => {
  const kept = { peek: "peek", half: "full", full: "full" };
  assert.deepEqual(heights({ peek: 135, middle: 200, room: 282, least: 120, content: 250 }), { sizes: { peek: 135, half: 250, full: 250 }, kept });
  assert.deepEqual(heights({ peek: 135, middle: 200, room: 282, least: 120, content: 400 }), { sizes: { peek: 135, half: 282, full: 282 }, kept });
});

test("heights: the half stop is not taller than the content, in every form", () => {
  const all = { peek: "peek", half: "half", full: "full" };
  assert.deepEqual(heights({ peek: 180, middle: 420, room: 700, least: 0, content: 399 }), { sizes: { peek: 180, half: 399, full: 700 }, kept: all });
  assert.deepEqual(heights({ peek: 180, middle: 499, room: 832, least: 260, content: 419 }), { sizes: { peek: 180, half: 419, full: 419 }, kept: { ...all, full: "half" } });
});

test("heights: the stops stay in order and the half stop keeps the snap distance above peek", () => {
  for (const least of [0, 120]) {
    for (let content = 100; content < 900; content += 7) {
      const { peek, half, full } = heights({ peek: 180, middle: 499, room: 832, least, content }).sizes;
      assert.ok(half - peek >= 24, `${content}`);
      assert.ok(full === half || full - half > 24, `${content}`);
    }
  }
});

test("fit() ends a move at once, keeps the new half stop and glide() starts from the old size", (t) => {
  const calls = [];
  const names = new Set();
  const moves = [];
  const props = {};
  const listen = () => ({ addEventListener() {} });
  const root = {
    dataset: {},
    classList: { add: (...list) => list.forEach((name) => names.add(name)), remove: (...list) => list.forEach((name) => names.delete(name)), contains: (name) => names.has(name) },
    style: { setProperty: (name, value) => calls.push([name, (props[name] = value)]), removeProperty: (name) => (calls.push([name]), delete props[name]) },
    getAnimations: () => [],
  };
  const sizes = { "var(--peek)": 180, "var(--middle)": 499, "var(--room)": 832, "var(--least)": 260 };
  const card = { ...listen(), style: {}, querySelector: () => null, getBoundingClientRect: () => ({ height: 419 }), appendChild: (probe) => probe };
  globalThis.window = listen();
  globalThis.addEventListener = () => {};
  globalThis.document = { documentElement: root, createElement: () => ({ style: {}, getBoundingClientRect() { return { height: sizes[this.style.height] ?? 0 }; }, remove() {} }) };
  const settled = [];
  const sheet = new Sheet({ grip: listen(), card, word: ".word", text: ".scroll", zones: "h1", active: () => true, moved() {}, settled: (height) => settled.push(height) });
  sheet.set("half");
  assert.deepEqual([...names], ["moving"]);
  sheet.fit();
  assert.deepEqual([...names], []);
  assert.deepEqual(settled, ["half"]);
  assert.equal(props["--half"], "419px");
  calls.length = 0;
  sheet.glide(454);
  assert.deepEqual(calls, [["--sheet", "454px"], ["--sheet"]]);
  assert.deepEqual([...names], ["moving", "gliding"]);
});

test("the measure of the text keeps its scroll place", () => {
  const listen = () => ({ addEventListener() {} });
  const text = { scrollTop: 0 };
  const style = {
    set height(value) {
      if (value === "max-content") text.scrollTop = 0;
    },
  };
  const card = { ...listen(), style, querySelector: () => text, getBoundingClientRect: () => ({ height: 419 }), appendChild: (probe) => probe };
  const root = { dataset: {}, classList: { remove() {}, contains: () => false }, style: { setProperty() {}, removeProperty() {} } };
  globalThis.window = listen();
  globalThis.addEventListener = () => {};
  globalThis.document = { documentElement: root, createElement: () => ({ style: {}, getBoundingClientRect: () => ({ height: 200 }), remove() {} }) };
  const sheet = new Sheet({ grip: listen(), card, word: ".word", text: ".scroll", zones: "h1", active: () => true, moved() {}, settled() {} });
  text.scrollTop = 166;
  sheet.fit();
  assert.equal(text.scrollTop, 166);
});

test("the grip and set() use only the kept stops", (t) => {
  t.mock.method(performance, "now", () => 0);
  const listen = () => {
    const handlers = {};
    return { handlers, addEventListener: (type, handler) => (handlers[type] = handler) };
  };
  const props = {};
  const root = { dataset: {}, classList: { add() {}, remove() {}, contains: () => false }, style: { setProperty: (name, value) => (props[name] = value), removeProperty: (name) => delete props[name] }, getAnimations: () => [] };
  let content = 250;
  const card = { ...listen(), style: {}, querySelector: () => null, getBoundingClientRect: () => ({ height: content }), appendChild: (probe) => probe };
  globalThis.window = listen();
  globalThis.addEventListener = () => {};
  let sizes = {};
  globalThis.document = {
    documentElement: root,
    createElement: () => ({ style: {}, getBoundingClientRect() { return { height: sizes[this.style.height] ?? 0 }; }, remove() {} }),
  };
  const grip = listen();
  const sheet = new Sheet({ grip, card, word: ".word", text: ".scroll", zones: "h1", active: () => true, moved() {}, settled() {} });
  const walk = () => [1, 2, 3].map(() => (grip.handlers.click(), root.dataset.sheet));
  sizes = { "var(--peek)": 135, "var(--middle)": 200, "var(--full)": 282, "var(--room)": 282, "var(--least)": 120 };
  assert.deepEqual(walk(), ["full", "peek", "full"]);
  assert.equal(props["--full"], "250px");
  sheet.set("peek");
  sheet.set("half");
  assert.equal(root.dataset.sheet, "full");
  sheet.set("peek");
  sizes = { "var(--peek)": 180, "var(--middle)": 499, "var(--full)": 510, "var(--room)": 832, "var(--least)": 120 };
  assert.deepEqual(walk(), ["half", "peek", "half"]);
  sheet.set("full");
  assert.equal(root.dataset.sheet, "half");
  content = 600;
  sheet.set("full");
  assert.equal(props["--full"], "600px");
  content = 510;
  sheet.fit();
  assert.equal(root.dataset.sheet, "half");
  sizes = { "var(--peek)": 135, "var(--middle)": 200, "var(--room)": 282, "var(--least)": 120 };
  content = 250;
  sheet.set("free", 250);
  sheet.fit();
  assert.equal(root.dataset.sheet, "full");
  sizes = { "var(--peek)": 180, "var(--middle)": 351, "var(--room)": 585 };
  sheet.set("peek");
  assert.equal("--full" in props, false);
  sizes = { "var(--peek)": 180, "var(--middle)": 429, "var(--room)": 715, "var(--lift)": 24 };
  content = 466;
  sheet.set("full");
  assert.equal(props["--half"], "442px");
});

let clock = 2000;

function pull(t, tall) {
  const { fire } = page(t, tall);
  return (y) => {
    felt.length = 0;
    t.mock.method(performance, "now", () => (clock += 400));
    fire("pointermove", { buttons: 1, clientY: y, timeStamp: clock, pointerType: "touch" });
    return felt.length;
  };
}

test("a finger feels where a release takes another height, and not the free heights between", (t) => {
  assert.deepEqual([500, 340, 330, 338, 240, 230].map(pull(t)), [0, 0, 1, 0, 1, 0]);
});

test("a panel that goes down from its full height is on its way back only when it goes up", (t) => {
  assert.deepEqual([760, 960, 1110, 960, 760, 560].map(pull(t, 700)), [1, 0, 1, 1, 0, 0]);
});

test("a control under the low panel raises it when the keyboard reaches it, and one in the seen key point does not", () => {
  const heard = {};
  const names = new Set();
  const listen = () => ({ addEventListener() {} });
  const root = { dataset: {}, classList: { add: (name) => names.add(name), remove: (...all) => all.forEach((name) => names.delete(name)), contains: (name) => names.has(name) }, style: { setProperty() {}, removeProperty() {} }, getAnimations: () => [] };
  const text = { scrollTop: 0, scrollTo() {} };
  const card = { addEventListener: (type, run) => (heard[type] = run), querySelector: () => text, getBoundingClientRect: () => ({ height: 600 }), appendChild: (probe) => probe, style: {} };
  const sizes = { "var(--peek)": 120, "var(--middle)": 400, "var(--room)": 700, "var(--least)": 0, "var(--lift)": 0 };
  globalThis.window = listen();
  globalThis.addEventListener = () => {};
  globalThis.document = { documentElement: root, createElement: () => ({ style: {}, getBoundingClientRect() { return { height: sizes[this.style.height] ?? 0 }; }, remove() {} }) };
  let active = true;
  const sheet = new Sheet({ grip: listen(), card, word: ".word", text: ".scroll", stays: ".point p", zones: "h1", active: () => active, moved() {}, settled() {} });
  const point = { scrollTop: 0, getBoundingClientRect: () => ({ bottom: 500 }) };
  const control = ({ keyed = true, bottom = 490, box = null } = {}) => ({ matches: () => keyed, closest: () => box, getBoundingClientRect: () => ({ bottom }) });
  const reach = (target) => {
    sheet.set("peek");
    heard.focusin({ target });
    return sheet.height;
  };
  assert.equal(reach(control()), "half");
  assert.equal(reach(control({ keyed: false })), "peek");
  assert.equal(reach(control({ box: point })), "peek");
  assert.equal(reach(control({ box: point, bottom: 520 })), "half");
  point.scrollTop = 24;
  assert.equal(reach(control({ box: point })), "half");
  active = false;
  assert.equal(reach(control()), "peek");
});

test("a wheel that turns down over the low panel raises it, and a turn that began in the open text does not", (t) => {
  const { sheet, fire } = page(t);
  let time = 5000;
  const spin = (fields, gap = 200) => {
    fire("wheel", { ctrlKey: false, deltaX: 0, deltaY: 100, timeStamp: (time += gap), ...fields }, "card");
    return sheet.height;
  };
  sheet.set("peek");
  for (const still of [{ deltaY: -100 }, { deltaX: 100, deltaY: 10 }, { ctrlKey: true }]) assert.equal(spin(still), "peek");
  assert.equal(spin(), "half");
  assert.equal(spin({ deltaY: -100 }), "half");
  sheet.set("peek");
  assert.equal(spin({}, 20), "peek");
  assert.equal(spin({}, 20), "peek");
  assert.equal(spin(), "half");
  sheet.set("peek");
  sheet.active = () => false;
  assert.equal(spin(), "peek");
});

test("a panel that goes down shows the start of its text, also after a scroll that was still on its way", async (t) => {
  const { sheet } = page(t);
  const text = { scrollTop: 90, scrollTo: ({ top }) => (text.scrollTop = top) };
  sheet.card.querySelector = () => text;
  sheet.set("half");
  await new Promise(setImmediate);
  assert.equal(text.scrollTop, 90);
  sheet.set("peek");
  assert.equal(text.scrollTop, 0);
  text.scrollTop = 40;
  await new Promise(setImmediate);
  assert.equal(text.scrollTop, 0);
});
