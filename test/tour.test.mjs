import assert from "node:assert/strict";
import { test } from "node:test";
import { watch } from "../web/back.js";
import { keyboard } from "../web/keys.js";
import { tour } from "../web/tour.js";
import { UI } from "../web/words.js";

const idle = () => {};

function node() {
  const heard = {};
  const self = { children: [], style: {}, dataset: {}, classList: { add: idle, remove: idle }, setAttribute: idle };
  return Object.assign(self, {
    append: (...kids) => self.children.push(...kids),
    replaceChildren: (...kids) => (self.children = kids),
    addEventListener: (type, hear) => (heard[type] ??= []).push(hear),
    removeEventListener: idle,
    remove: idle,
    getBoundingClientRect: () => ({}),
    querySelector: () => self,
    cloneNode: () => self,
    matches: () => true,
    blur: () => (document.activeElement = null),
    focus: () => (document.activeElement = self),
    showModal: () => (self.open = true),
    close() {
      self.open = false;
      queueMicrotask(() => heard.close.forEach((hear) => hear()));
    },
  });
}

function page(t) {
  const names = ["window", "document", "history", "innerWidth", "innerHeight", "addEventListener", "localStorage"];
  t.after(() => names.forEach((name) => delete globalThis[name]));
  const visits = [null, null];
  let hear;
  Object.assign(globalThis, {
    window: node(),
    document: { body: node(), activeElement: null, createElement: node, createElementNS: node, querySelector: () => null },
    innerWidth: 1440,
    innerHeight: 900,
    localStorage: { getItem: () => null },
    addEventListener: (type, handler) => type === "popstate" && (hear = handler),
    history: {
      get state() {
        return visits.at(-1);
      },
      pushState: (state) => visits.push(state),
      replaceState: (state) => (visits[visits.length - 1] = state),
      back: () => (visits.pop(), hear()),
    },
  });
  watch();
  return visits;
}

function card() {
  tour({ text: {}, lines: [], spot: node, open: idle, hold: idle });
  return document.activeElement;
}

test("Back closes the gesture card and keeps the step, and its button takes the entry away", (t) => {
  const visits = page(t);
  const main = node();
  document.body.append(main);
  card();
  assert.deepEqual([main.inert, visits.length], [true, 3]);
  history.back();
  assert.deepEqual([main.inert, visits.length], [false, 2]);
  card().onclick();
  assert.deepEqual([main.inert, visits.length], [false, 2]);
});

test("the gesture card keeps the focus when the card of keys opens it", async (t) => {
  page(t);
  const { open } = keyboard(() => ({ text: UI.en.keys, tie: (text) => text }), { closed: idle, show: card });
  open();
  document.body.children[0].children.at(-1).children[0].onclick();
  await null;
  assert.equal(document.activeElement.className, "tour-ok");
});
