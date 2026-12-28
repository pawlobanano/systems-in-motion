import assert from "node:assert/strict";
import { test } from "node:test";
import { legendChanged, tally } from "../web/live.js";
import { NUMBERS } from "../web/words.js";

function keys(t, count) {
  const nodes = Array.from({ length: count }, () => {
    const names = new Set();
    return { classList: { contains: (name) => names.has(name), toggle: (name, on) => (on ? names.add(name) : names.delete(name)) } };
  });
  globalThis.document = { querySelectorAll: (selector) => (selector === ".key.rejected" ? nodes : []) };
  t.after(() => delete globalThis.document);
  return nodes;
}

const dropped = (warn) => [{ name: "served", value: 4 }, { name: "dropped", value: warn ? 2 : 0, warn }, { name: "failed", value: 1, warn: true }];

test("the rejected keys show from the first dropped request, and a new run hides them", (t) => {
  const nodes = keys(t, 2);
  const on = () => nodes.map(({ classList }) => classList.contains("on"));
  assert.equal(legendChanged(dropped(false)), false);
  assert.equal(legendChanged(dropped(true)), true);
  assert.deepEqual(on(), [true, true]);
  assert.equal(legendChanged(dropped(true)), false);
  assert.equal(legendChanged(dropped(false)), true);
  assert.deepEqual(on(), [false, false]);
});

test("a legend with no rejected key never changes", (t) => {
  keys(t, 0);
  assert.equal(legendChanged([{ name: "orders", value: 2 }, { name: "lost", value: 1, warn: true }]), false);
});

test("a count stays a bare number, and a time has one decimal place and its unit in both languages", (t) => {
  const bare = () => ({ textContent: "0", parentElement: { classList: { toggle() {} } }, classList: { add() {}, remove() {} } });
  const nodes = { hud: {}, "stat-asked": bare(), "stat-renewed": bare() };
  globalThis.document = { getElementById: (id) => nodes[id] };
  t.after(() => delete globalThis.document);
  const written = (value, lang) => {
    tally([{ name: "asked", value: 4 }, { name: "renewed", unit: "s", value }], true, NUMBERS[lang]);
    return [nodes["stat-asked"].textContent, nodes["stat-renewed"].textContent];
  };
  assert.deepEqual([written(null, "pl"), written(12.8, "pl"), written(12.8, "en")], [["4", "–"], ["4", "12,8\u00a0s"], ["4", "12.8\u00a0s"]]);
});

test("a zero is pale until its number has something to say, and a warning is never pale", (t) => {
  const pale = {};
  const cell = (name) => ({ textContent: "0", parentElement: { classList: { toggle: (key, on) => key === "nil" && (pale[name] = on) } }, classList: { add() {}, remove() {} } });
  const nodes = { hud: {}, "stat-asked": cell("asked"), "stat-lost": cell("lost") };
  globalThis.document = { getElementById: (id) => nodes[id] };
  t.after(() => delete globalThis.document);
  const drawn = (asked, warn) => {
    tally([{ name: "asked", value: asked }, { name: "lost", value: 0, warn }], false, NUMBERS.pl);
    return [pale.asked, pale.lost];
  };
  assert.deepEqual([drawn(0, false), drawn(2, true), drawn(null, false)], [[true, true], [false, false], [false, true]]);
});

test("a number that changes fast stands still, so it can be read", (t) => {
  let ticks = 0;
  let now = 0;
  const node = { textContent: "0", parentElement: { classList: { toggle() {} } }, classList: { add: () => (ticks += 1), remove() {} } };
  globalThis.document = { getElementById: (id) => (id === "hud" ? {} : node) };
  t.mock.method(performance, "now", () => now);
  t.after(() => delete globalThis.document);
  for (const [at, value, want] of [[0, 1, 1], [300, 2, 1], [600, 3, 1], [1500, 4, 2]]) {
    now = at;
    tally([{ name: "served", value }], true, NUMBERS.pl);
    assert.equal(ticks, want, `at ${at}`);
  }
});
