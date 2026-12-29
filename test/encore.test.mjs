import assert from "node:assert/strict";
import { beforeEach, test } from "node:test";
import { encore } from "../web/encore.js";

class Node {
  constructor(tag) {
    const styles = {};
    const names = new Set();
    Object.assign(this, { tag, children: [], heard: [], styles, names });
    this.style = { setProperty: (name, value) => (styles[name] = value) };
    this.classList = { add: (name) => names.add(name), remove: (name) => names.delete(name), toggle: (name, on) => names[on ? "add" : "delete"](name) };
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
  addEventListener(type, act) {
    this.heard.push([type, act]);
  }
  send(type, event = {}) {
    for (const [name, act] of this.heard) if (name === type) act({ target: this, ...event });
  }
}

globalThis.document = { createElement: (tag) => new Node(tag), activeElement: null };
const FREE = { left: 8, top: 0, right: 404, bottom: 264 };

function start(t, { free = FREE, allows = true } = {}) {
  t.mock.timers.enable({ apis: ["setTimeout"] });
  const own = { stage: new Node("main"), free, allows, again: "Play again", asked: 0, played: 0, quits: 0, taken: [] };
  own.circle = encore({
    stage: own.stage,
    words: () => ({ again: own.again }),
    clearing: () => own.free,
    allow: () => (own.asked++, own.allows),
    act: () => own.played++,
    zoom: () => {},
    take: ({ type, clientX, clientY, button, shiftKey }) => own.taken.push([type, clientX, clientY, button, shiftKey]),
    watch: (act) => ((own.turn = act), () => own.quits++),
  });
  [own.layer] = own.stage.children;
  [own.button] = own.layer.children;
  own.floor = new Node("canvas");
  own.stage.append(own.floor);
  own.wait = (ms) => t.mock.timers.tick(ms);
  own.on = () => own.layer.names.has("on");
  own.come = () => {
    own.circle.soon();
    own.wait(1000);
  };
  return own;
}

beforeEach(() => (document.activeElement = null));

test("the picture stays sharp for a second, and then the circle comes to the middle of the free scene", (t) => {
  const own = start(t);
  assert.equal(own.layer.hidden, true);
  own.circle.soon();
  own.wait(999);
  assert.deepEqual([own.on(), own.asked], [false, 0]);
  own.wait(1);
  assert.deepEqual([own.on(), own.layer.hidden, own.circle.up()], [true, false, true]);
  assert.deepEqual(own.layer.styles, { "--x": "206px", "--y": "132px", "--wide": "198px", "--high": "132px" });
  assert.equal(own.button.children[1].textContent, "Play again");
});

test("in a low scene the circle is small, and in a high one it has its full size again", (t) => {
  const own = start(t);
  const small = (bottom) => {
    own.free = { ...FREE, bottom };
    own.come();
    const { names } = own.layer;
    own.circle.leave();
    return names.has("small");
  };
  assert.deepEqual([264, 199, 140, 200].map(small), [false, true, true, false]);
});

test("a screen reader gets no second button, and a press on the circle takes no focus", (t) => {
  const { layer, button } = start(t);
  assert.deepEqual([layer.ariaHidden, button.tabIndex], ["true", -1]);
  let kept = false;
  button.send("mousedown", { preventDefault: () => (kept = true) });
  assert.ok(kept);
});

test("a press beside the circle takes it away and is hushed, and the next press is not", (t) => {
  const own = start(t);
  own.come();
  own.stage.send("pointerdown", { target: own.floor });
  assert.deepEqual([own.on(), own.circle.up(), own.circle.hushed(), own.quits], [false, false, true, 1]);
  own.wait(299);
  assert.equal(own.layer.hidden, false);
  own.wait(1);
  assert.equal(own.layer.hidden, true);
  own.stage.send("pointerdown", { target: own.floor });
  assert.equal(own.circle.hushed(), false);
  own.wait(5000);
  assert.equal(own.on(), false);
});

test("the circle plays one time, and the scene under it gets no part of the press", (t) => {
  const own = start(t);
  own.come();
  own.stage.send("pointerdown", { target: own.button });
  assert.ok(own.on());
  own.button.onclick();
  own.circle.leave();
  own.button.onclick();
  assert.deepEqual([own.played, own.circle.hushed()], [1, false]);
  for (const type of ["pointerdown", "pointerup", "click", "dblclick"]) {
    let stopped = false;
    own.button.send(type, { stopPropagation: () => (stopped = true) });
    assert.ok(stopped, type);
  }
});

test("a drag that starts on the circle goes to the scene, and a press that stays in its place does not", (t) => {
  const own = start(t);
  own.come();
  const send = (type, clientX, hand) => own.button.send(type, { type, pointerId: 1, clientX, clientY: 50, button: 0, buttons: 1, shiftKey: false, ...hand, stopPropagation: () => {} });
  send("pointerdown", 100);
  send("pointermove", 106);
  send("pointerup", 106);
  send("pointermove", 180);
  assert.deepEqual(own.taken, []);
  const from = { plain: [{ button: 0 }, 112], finger: [{ button: 0, shiftKey: true, pointerType: "touch" }, 112], shift: [{ button: 0, shiftKey: true }, 100], wheel: [{ button: 1 }, 100] };
  for (const [name, [hand, x]] of Object.entries(from)) {
    send("pointerdown", 100, hand);
    for (const to of [108, 112, 130]) send("pointermove", to, { ...hand, button: -1 });
    assert.deepEqual(own.taken.splice(0).map(([type, at, , button]) => [type, at, button]), [["pointerdown", x, hand.button]], name);
  }
});

test("a press that ends beside the circle is over, so a pointer that comes back over it turns nothing", (t) => {
  const own = start(t);
  own.come();
  for (const pointerType of ["mouse", "pen"]) {
    const send = (type, clientX, buttons) => own.button.send(type, { type, pointerType, pointerId: 1, clientX, clientY: 50, button: 0, buttons, stopPropagation: () => {} });
    send("pointerdown", 100, 1);
    send("pointermove", 106, 1);
    send("pointermove", 130, 0);
    send("pointermove", 160, 1);
    assert.deepEqual(own.taken, [], pointerType);
  }
});

test("a zoom, a turn of the camera and a focus in the scene take the circle away", (t) => {
  const acts = { zoom: ({ stage }) => stage.send("wheel"), turn: ({ turn }) => turn(), focus: ({ stage }) => stage.send("focusin") };
  for (const [name, act] of Object.entries(acts)) {
    const own = start(t);
    own.come();
    assert.ok(own.on(), name);
    act(own);
    assert.equal(own.on(), false, name);
    t.mock.timers.reset();
  }
});

test("an act in the sharp second keeps the circle away", (t) => {
  for (const act of [({ circle }) => circle.leave(), ({ stage, floor }) => stage.send("pointerdown", { target: floor })]) {
    const own = start(t);
    own.circle.soon();
    own.wait(500);
    act(own);
    own.wait(5000);
    assert.deepEqual([own.asked, own.on(), own.circle.hushed()], [0, false, false]);
    t.mock.timers.reset();
  }
});

test("the circle needs the leave of the page, room for itself and no focus in the scene, and it does not come later", (t) => {
  for (const change of [(own) => (own.allows = false), (own) => (own.free = { ...FREE, bottom: 139 }), (own) => (document.activeElement = own.floor)]) {
    const own = start(t);
    change(own);
    own.come();
    Object.assign(own, { allows: true, free: FREE });
    document.activeElement = null;
    own.wait(5000);
    assert.deepEqual([own.on(), own.layer.hidden], [false, true]);
    t.mock.timers.reset();
  }
});

test("a circle that comes while the last one leaves stays, and a new language changes its words in place", (t) => {
  const own = start(t);
  own.come();
  own.circle.soon();
  own.wait(900);
  own.turn();
  own.circle.soon();
  own.wait(1000);
  own.wait(300);
  assert.deepEqual([own.on(), own.layer.hidden], [true, false]);
  own.again = "Obejrzyj jeszcze raz";
  own.circle.draw();
  assert.equal(own.button.children[1].textContent, own.again);
});
