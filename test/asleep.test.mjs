import assert from "node:assert/strict";
import { test } from "node:test";
import { asleep, chip } from "../web/asleep.js";

function node(tag) {
  const names = new Set();
  return {
    tag,
    children: [],
    style: {},
    textContent: "",
    classList: { toggle: (name, on) => (on ? names.add(name) : names.delete(name)), contains: (name) => names.has(name) },
    append(...items) {
      this.children.push(...items);
    },
    replaceChildren(...items) {
      this.children = items;
    },
    getBoundingClientRect: () => ({ width: 240, height: 32 }),
  };
}

function scene() {
  const body = node("body");
  globalThis.document = { createElement: node, body };
  const stage = node("div");
  const sign = asleep(stage);
  return { sign, mark: body.children[0], veil: stage.children[0] };
}

test("the sign stands centred on the scene middle on whole pixels", () => {
  const { sign, mark } = scene();
  sign.show("Scena śpi", () => ({ x: 206.5, y: 360.25 }));
  assert.equal(mark.style.translate, "87px 344px");
});

test("words show the message and the veil together, and no words hide both", () => {
  const { sign, mark, veil } = scene();
  sign.show("Scena śpi", () => ({ x: 0, y: 0 }));
  assert.equal(veil.classList.contains("on"), true);
  assert.equal(mark.children[0].children[1].textContent, "Scena śpi");
  sign.show("", () => assert.fail("no place without words"));
  assert.equal(mark.children.length, 0);
  assert.equal(veil.classList.contains("on"), false);
});

test("the same words keep their node, and other words make a new one", () => {
  const { sign, mark } = scene();
  const middle = () => ({ x: 0, y: 0 });
  sign.show("Scena śpi", middle);
  const [first] = mark.children;
  sign.show("Scena śpi", middle);
  assert.equal(mark.children[0], first);
  const spinner = node("i");
  sign.show("Scena zaraz wróci", middle, (words) => chip(words, spinner));
  assert.deepEqual([mark.children.length, mark.children[0].children[0], mark.children[0].children[1].textContent], [1, spinner, "Scena zaraz wróci"]);
});

test("the message is a status for the screen reader", () => {
  const { mark } = scene();
  assert.equal(mark.role, "status");
});
