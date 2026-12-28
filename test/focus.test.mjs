import assert from "node:assert/strict";
import { beforeEach, test } from "node:test";
import { follow, goOn, steady, takesSpace } from "../web/focus.js";

globalThis.document = { activeElement: null };
const page = {};
follow({ addEventListener: (type, listener) => (page[type] = listener) });

const control = (name = "button") => {
  const node = {
    ring: false,
    matches: (selector) => (selector === ":focus-visible" ? node.ring : selector === name),
    contains: (other) => other === node,
    focus: () => reach(node, true),
  };
  return node;
};
const reach = (node, ring) => {
  node.ring = ring;
  document.activeElement = node;
  page.focusin({ target: node });
};

beforeEach(() => reach(control(), false));

test("Space belongs to a button that the keyboard reached", () => {
  const [button, link] = [control(), control("a")];
  reach(button, true);
  assert.equal(takesSpace(button), true);
  reach(link, true);
  assert.deepEqual([takesSpace(link), takesSpace(button), takesSpace({})], [false, false, false]);
});

test("a ring that comes only with the key press does not give Space to a clicked button", () => {
  const button = control();
  reach(button, false);
  button.ring = true;
  assert.equal(takesSpace(button), false);
});

test("a press of the pointer on the button gives Space back to the page", () => {
  const button = control();
  reach(button, true);
  page.pointerdown({ target: control() });
  assert.equal(takesSpace(button), true);
  page.pointerdown({ target: button });
  assert.equal(takesSpace(button), false);
});

const box = () => {
  const node = { controls: [], querySelectorAll: () => node.controls };
  const draw = () => (node.controls = [control(), control(), control()]);
  draw();
  return { node, draw };
};

test("a box that is drawn again keeps the focus on the control at the same place", () => {
  const { node, draw } = box();
  reach(node.controls[1], true);
  steady(node, draw);
  assert.deepEqual(node.controls.map(takesSpace), [false, true, false]);
});

test("a box that the keyboard did not reach gets no focus", () => {
  const { node, draw } = box();
  reach(node.controls[1], false);
  steady(node, draw);
  assert.deepEqual(node.controls.map((one) => one.ring), [false, false, false]);
});

test("a box that the keyboard left gets no focus", () => {
  const { node, draw } = box();
  reach(node.controls[1], true);
  document.activeElement = {};
  steady(node, draw);
  assert.deepEqual(node.controls.map((one) => one.ring), [false, false, false]);
});

test("the page goes on from a title with no focus left on it and no stop for the Tab key", () => {
  const log = [];
  const title = {
    focus: (how) => log.push(title.tabIndex, how),
    get offsetWidth() {
      return log.push(title.hidden);
    },
    removeAttribute: (name) => log.push(name, title.hidden),
  };
  goOn(title);
  assert.deepEqual(log, [-1, { preventScroll: true }, true, "tabindex", false]);
});
