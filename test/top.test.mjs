import assert from "node:assert/strict";
import { test } from "node:test";
import { squeeze, top } from "../web/top.js";
import { UI } from "../web/words.js";
import { lessons } from "./lessons.mjs";

const [loadBalancing] = lessons;
const transactionalOutbox = lessons.at(-1);

function stub(t, need, plain, iconed) {
  const classes = new Set(["crowded"]);
  const name = { getBoundingClientRect: () => ({ width: Math.min(need, classes.has("crowded") ? plain : iconed) }) };
  const bar = { classList: { remove: (c) => classes.delete(c), toggle: (c, on) => (on ? classes.add(c) : classes.delete(c)) } };
  globalThis.document = {
    querySelector: () => bar,
    getElementById: () => ({ querySelector: () => name }),
    createRange: () => ({ selectNodeContents: () => {}, getBoundingClientRect: () => ({ width: need }) }),
  };
  t.after(() => delete globalThis.document);
  return classes;
}

test("the icons of the two modes show when the lesson name keeps its full width beside them", (t) => {
  const classes = stub(t, 99.891, 142, 99.891);
  squeeze();
  assert.equal(classes.has("crowded"), false);
});

test("the icons go when they cut the lesson name, also by a part of a pixel", (t) => {
  const classes = stub(t, 99.891, 142, 99.641);
  squeeze();
  squeeze();
  assert.equal(classes.has("crowded"), true);
});

test("the lab button is off and says why in a lesson with no lab, and on in a lesson with one", (t) => {
  const nodes = new Map();
  const node = () => ({ dataset: {}, append() {}, replaceChildren() {}, setAttribute() {} });
  globalThis.document = {
    createElement: node,
    querySelectorAll: () => [],
    getElementById: (id) => nodes.get(id) ?? nodes.set(id, node()).get(id),
  };
  t.after(() => delete globalThis.document);
  const button = (lesson, lang) => {
    top(lesson, false, { ui: UI[lang], lang, touch: false });
    const { disabled, title } = nodes.get("mode-lab");
    return [disabled, title];
  };
  const { lab } = transactionalOutbox;
  transactionalOutbox.lab = undefined;
  t.after(() => (transactionalOutbox.lab = lab));
  assert.deepEqual(button(transactionalOutbox, "pl"), [true, "Ta lekcja nie ma laboratorium"]);
  assert.deepEqual(button(transactionalOutbox, "en"), [true, "This lesson has no lab"]);
  assert.deepEqual(button(loadBalancing, "pl"), [false, "Laboratorium (L)"]);
});
