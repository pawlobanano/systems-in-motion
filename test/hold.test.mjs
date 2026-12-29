import assert from "node:assert/strict";
import { test } from "node:test";
import { hold } from "../web/hold.js";
import { rings } from "../web/rings.js";

const WIDE = 25;
const page = {};
const idle = () => {};

class Node {
  constructor(tag) {
    const styles = {};
    Object.assign(this, { tag, dataset: {}, children: [], heard: {}, attributes: {}, names: new Set(), clientWidth: 400, clientHeight: 400, offsetWidth: 100, offsetHeight: 30 });
    this.style = { setProperty: (name, value) => (styles[name] = value), styles };
    this.classList = { toggle: (name, on) => (on ? this.names.add(name) : this.names.delete(name)), remove: (name) => this.names.delete(name) };
  }
  append(...more) {
    this.children.push(...more);
  }
  replaceChildren(...more) {
    this.children = more;
  }
  contains(node) {
    return node === this || this.children.some((child) => child.contains?.(node));
  }
  setAttribute(name, value) {
    this.attributes[name] = String(value);
  }
  getAttribute(name) {
    return this.attributes[name] ?? null;
  }
  addEventListener(type, hear) {
    this.heard[type] = hear;
  }
  querySelectorAll() {
    return [];
  }
  getBoundingClientRect() {
    return { left: 0, top: 0, right: 0, bottom: 0 };
  }
  setPointerCapture() {}
  removeAttribute() {}
}

Object.assign(globalThis, {
  document: { createElement: (tag) => new Node(tag), createElementNS: (ns, tag) => new Node(tag), getElementById: () => new Node("div"), activeElement: null },
  addEventListener: (type, hear) => (page[type] = [...(page[type] ?? []), hear]),
  requestAnimationFrame: () => 1,
});

const DRAWS = 40;
const x = (t) => 6 * Math.min(1, Math.max(0, (t - 1) / 2));
const parcel = { length: 5, number: (count) => count, at: (t) => [{ n: 1, count: 1, kind: "message", form: "parcel", size: 0.5, moves: true, key: "mail", at: [x(t), 0, 0] }] };

function start({ things = parcel, calm = true } = {}) {
  for (const type of Object.keys(page)) delete page[type];
  const own = { time: 2, ready: true, hushed: false, run: 1, said: [], taken: [] };
  own.room = { left: 0, top: 0, right: 400, bottom: 400 };
  own.ring = rings(idle);
  own.stage = new Node("main");
  own.hold = hold({
    stage: own.stage,
    world: () => ({ spot: ([x, y]) => [50 + 50 * x, 200 + 50 * y], span: () => WIDE, take: (event) => own.taken.push([event.type, event.pointerId, event.clientX, event.clientY]), zoom: idle }),
    scene: () => ({ things: () => things, settled: () => (own.ready ? String(own.run) : ""), now: () => ({ t: own.time }), shadows: () => [] }),
    room: () => own.room,
    ready: () => own.ready,
    hushed: () => own.hushed,
    calm: () => calm,
    words: () => ({ use: { message: "Pull it", parcel: "Pull" }, names: { message: (n) => `Message ${n}` } }),
    ring: () => own.ring,
    over: () => own.said.push("over"),
    learnt: () => own.said.push("learnt"),
    leave: () => own.said.push("leave"),
  });
  own.hold.by({
    grip: () => own.said.push("grip"),
    pull: (t) => (own.time = t),
    drop: () => own.said.push("drop"),
    back: () => own.said.push("back"),
  });
  own.look = () => {
    own.hold.tell({ time: own.time, name: "Sent" });
    for (let i = 0; i < DRAWS; i++) own.hold.draw();
    return own.thing;
  };
  Object.defineProperty(own, "thing", { get: () => own.stage.children[1].children.find(({ role }) => role === "slider") });
  Object.defineProperty(own, "note", { get: () => own.stage.children[1].children[1] });
  own.send = (type, clientX, clientY, { target = own.thing, pointerId = 1, ...more } = {}) => {
    const event = { type, target, pointerId, pointerType: "touch", isPrimary: pointerId === 1, clientX, clientY, button: 0, timeStamp: performance.now(), stopPropagation: idle, preventDefault: idle, ...more };
    for (const hear of page[type] ?? []) hear(event);
    target.heard[type]?.(event);
  };
  own.drag = (from, to) => {
    for (let at = from; at !== to; at += Math.sign(to - from) * 5) own.send("pointermove", at, 200);
    own.look();
  };
  own.look();
  return own;
}

test("the time follows the finger along the route, and the release lets it roll on", () => {
  const own = start();
  assert.equal(own.thing.style.transform, "translate(200.0px, 200.0px)");
  own.send("pointerdown", 200, 200);
  assert.ok(own.hold.held());
  own.drag(205, 305);
  assert.ok(Math.abs(own.time - 2.65) < 0.07, String(own.time));
  own.send("pointerup", 300, 200);
  assert.deepEqual([own.said, own.hold.held()], [["grip", "over", "learnt", "drop"], false]);
});

test("a thing goes out of the scene with the finger, and leaves when the finger lets it go", () => {
  const own = start();
  own.room.right = 260;
  own.look();
  own.send("pointerdown", 200, 200);
  own.drag(205, 305);
  assert.deepEqual([own.hold.held(), own.thing.hidden], [true, false]);
  own.send("pointerup", 300, 200);
  own.look();
  assert.equal(own.thing.hidden, true);
});

test("a press with no move changes no time", () => {
  const own = start();
  own.send("pointerdown", 200, 200);
  own.send("pointerup", 202, 200);
  assert.deepEqual([own.time, own.said], [2, ["grip", "over", "drop"]]);
});

test("the press that takes the circle of the end away shows no route, and a pull from that press does", () => {
  const own = start();
  const chosen = () => {
    let on = false;
    own.send("keydown", 0, 0, { key: "Escape", stopPropagation: () => (on = true) });
    return on;
  };
  const press = (hushed, to = 200) => {
    own.hushed = hushed;
    own.send("pointerdown", 200, 200);
    if (to > 200) own.drag(205, to);
    own.send("pointerup", to, 200);
    return chosen();
  };
  assert.deepEqual([press(true), press(false), press(true, 255)], [false, true, true]);
});

test("a second finger on the scene ends the pull and gives both fingers to the scene", () => {
  const own = start();
  own.send("pointerdown", 200, 200);
  own.drag(205, 255);
  own.send("pointerdown", 300, 300, { target: own.stage, pointerId: 2 });
  assert.deepEqual([own.taken, own.hold.held(), own.said.at(-1)], [[["pointerdown", 1, 250, 200]], false, "drop"]);
});

test("a second finger beside the scene leaves the pull alone", () => {
  const own = start();
  own.send("pointerdown", 200, 200);
  own.send("pointerdown", 300, 700, { target: new Node("p"), pointerId: 2 });
  assert.deepEqual([own.taken, own.hold.held()], [[], true]);
});

test("a finger that comes to the thing after another one turns or zooms the scene", () => {
  const own = start();
  own.send("pointerdown", 100, 300, { target: own.stage, pointerId: 1 });
  own.send("pointerdown", 200, 200, { pointerId: 2 });
  assert.deepEqual([own.taken, own.said], [[["pointerdown", 2, 200, 200]], []]);
  for (const pointerId of [1, 2]) own.send("pointerup", 0, 0, { target: own.stage, pointerId });
  own.send("pointerdown", 200, 200);
  assert.ok(own.hold.held());
});

test("a mouse with Shift on the thing goes to the scene, and a finger pulls the thing with Shift too", () => {
  const own = start();
  own.send("pointerdown", 200, 200, { pointerType: "mouse", button: 0, shiftKey: true });
  assert.deepEqual([own.taken, own.hold.held(), own.time], [[["pointerdown", 1, 200, 200]], false, 2]);
  own.send("pointerdown", 200, 200, { pointerType: "touch", button: 0, shiftKey: true });
  assert.deepEqual([own.taken.length, own.hold.held()], [1, true]);
});

test("the pressed wheel on the thing goes to the scene, and the right button does nothing", () => {
  const own = start();
  own.send("pointerdown", 200, 200, { pointerType: "mouse", button: 2 });
  assert.deepEqual(own.taken, []);
  own.send("pointerdown", 200, 200, { pointerType: "mouse", button: 1 });
  assert.deepEqual([own.taken, own.hold.held(), own.time], [[["pointerdown", 1, 200, 200]], false, 2]);
});

test("a play in the middle of a pull lets the thing go, and the ring leaves", () => {
  const own = start();
  own.send("pointerdown", 200, 200);
  own.ready = false;
  own.look();
  assert.deepEqual([own.hold.held(), own.thing.hidden, own.said.at(-1), own.ring.wins("thing")], [false, true, "drop", false]);
});

test("the ring of the thing waits while a line, a link or a card holds a ring", () => {
  const own = start();
  assert.ok(!own.stage.names.has("ringed"));
  own.ring("held", "broker");
  own.look();
  assert.ok(own.stage.names.has("ringed"));
  own.ring("held");
  own.look();
  assert.ok(!own.stage.names.has("ringed"));
});

test("the hint comes when the ring stood for a second, and never beside another ring or under a finger", (t) => {
  let now = 0;
  t.mock.method(performance, "now", () => now);
  const own = start();
  assert.equal(own.hold.tip.ready(), false);
  now = 1100;
  assert.equal(own.hold.tip.ready(), true);
  own.ring("held", "broker");
  assert.equal(own.hold.tip.ready(), false);
  own.ring("held");
  own.hold.tip.show(true);
  assert.deepEqual([own.note.hidden, own.note.textContent], [false, "Pull"]);
  own.send("pointerdown", 200, 200);
  own.look();
  assert.equal(own.note.hidden, true);
});

test("the keys pull the thing too, and it says where it is", () => {
  const own = start();
  const { thing } = own;
  const key = (name) => thing.heard.keydown({ key: name, preventDefault: idle, stopPropagation: idle });
  assert.deepEqual([thing.ariaLabel, thing.ariaValueText, thing.ariaValueNow], ["Message 1. Pull", "Sent", 50]);
  key("ArrowRight");
  assert.ok(own.time > 2 && own.time < 2.2);
  own.look();
  key("End");
  assert.ok(own.time > 3);
  own.look();
  key("Home");
  assert.equal(own.time, 0);
  assert.ok(own.said.includes("learnt"));
});

test("a scene with no things has no ring", () => {
  const own = start({ things: null });
  assert.deepEqual([own.thing, own.hold.tip.ready(), own.ring.wins("thing")], [undefined, false, false]);
});
