import assert from "node:assert/strict";
import { test } from "node:test";
import { knobs, steps } from "../web/dock.js";
import loadBalancing from "../web/lessons/load-balancing.js";
import { beside } from "../web/place.js";
import { UI } from "../web/words.js";

const alone = { ready: () => false, seat: () => null };

function bar(lab, values, lang = "en", versus = alone) {
  const node = (props = {}) => ({ style: {}, children: [], addEventListener() {}, append(...more) { this.children.push(...more); }, replaceChildren(...more) { this.children = more; }, querySelectorAll: () => [], ...props });
  const root = node({ id: "lab" });
  const all = (at) => [at, ...(at.children ?? []).flatMap(all)];
  globalThis.document = { createElement: () => node(), getElementById: () => root };
  const sets = [];
  const draw = () => knobs(lab, values, { ui: UI[lang], lang, set: (chosen) => sets.push(Object.assign(values, chosen) && chosen), reset: () => sets.push("reset"), versus });
  draw();
  return { root, sets, draw, find: (test) => all(root).find(test) };
}

function rateTexts(lang) {
  const { root, sets, find } = bar(loadBalancing.lab, { algorithm: "round robin", rate: 1, servers: 3 }, lang);
  const slider = find((at) => at.type === "range");
  const shown = () => root.children[3].children[2].textContent;
  const first = shown();
  const texts = Array.from({ length: 16 }, (_, i) => {
    slider.oninput({ target: { value: String(i + 1) } });
    assert.deepEqual(sets.at(-1), { rate: i + 1 });
    assert.equal(find((at) => at.id === "reset").disabled, i + 1 === 6);
    return shown();
  });
  return { first, texts };
}

test("the rate text has the perSecond word of each slider rate", () => {
  const pl = rateTexts("pl");
  assert.equal(pl.first, "1 żądanie/s");
  assert.deepEqual(pl.texts, ["1 żądanie/s", "2 żądania/s", "3 żądania/s", "4 żądania/s", ...Array.from({ length: 12 }, (_, i) => `${i + 5} żądań/s`)]);
  const en = rateTexts("en");
  assert.equal(en.first, "1 request/s");
  assert.deepEqual(en.texts, ["1 request/s", ...Array.from({ length: 15 }, (_, i) => `${i + 2} requests/s`)]);
});

test("the server stepper stops at one server and at the greatest count, and a press sets the next one", () => {
  const { max } = loadBalancing.lab.controls.find(({ id }) => id === "servers");
  for (let servers = 1; servers <= max; servers++) {
    const { find, sets, draw } = bar(loadBalancing.lab, { algorithm: "round robin", rate: 6, servers });
    const more = find((at) => at.title === "Add a server");
    assert.equal(more.disabled, servers === max, `+ with ${servers}`);
    assert.equal(find((at) => at.title === "Remove a server").disabled, servers === 1, `- with ${servers}`);
    if (servers === max) continue;
    more.onclick();
    assert.deepEqual(sets, [{ servers: servers + 1 }]);
    draw();
    assert.equal(find((at) => at.title === "Add a server").disabled, servers + 1 === max);
  }
});

test("each step button has its number and name as a title, and the current one holds the room of the longest name", () => {
  const nodes = new Map();
  const node = () => ({ children: [], setAttribute() {}, append(...more) { this.children.push(...more); }, replaceChildren(...more) { this.children = more; } });
  globalThis.document = { createElement: node, getElementById: (id) => nodes.get(id) ?? nodes.set(id, node()).get(id) };
  steps(loadBalancing, 1, false, { ui: UI.pl, lang: "pl", go() {} });
  const names = loadBalancing.steps.map(({ short }) => short.pl ?? short);
  const buttons = nodes.get("step-list").children;
  assert.deepEqual(buttons.map(({ title }) => title), names.map((name, i) => UI.pl.stepName(i + 1, name)));
  const slots = buttons.map(({ children }) => children[1].children[1]?.children.map(({ textContent }) => textContent));
  assert.deepEqual(slots, [undefined, names, undefined]);
  assert.equal(nodes.get("next").title, "Dalej (→)");
});

test("a lesson step has no lab bar", () => {
  assert.equal(bar(false, undefined).root.hidden, true);
});

const choices = {
  controls: [
    { id: "who", kind: "segments", start: "b", name: "Who", title: "Who title", options: [{ id: "a", name: "A", title: "a title" }, { id: "b", name: { pl: "Be", en: "B" }, title: "b title" }] },
    { id: "a", kind: "segments", of: "who", start: "x", title: "A title", options: [{ id: "x", name: "X", title: "x title" }, { id: "y", name: "Y", title: "y title" }] },
    { id: "b", kind: "segments", of: "who", start: "z", title: "B title", options: [{ id: "z", name: "Z", title: "z title" }] },
    { id: "c", kind: "segments", of: "who", on: "b", start: "p", title: "C title", options: [{ id: "p", name: "P", title: "p title" }] },
  ],
};

test("groups of one choice share a place, two groups of one option stand side by side, and only those of the chosen option are reachable", () => {
  const { root, find, sets, draw } = bar(choices, { who: "b", a: "x", b: "z", c: "p" });
  const [, who, , place] = root.children;
  assert.equal(who.className, "control");
  assert.equal(place.className, "settings");
  assert.deepEqual(place.children.map(({ children, inert }) => [children.map(({ ariaLabel }) => ariaLabel), inert]), [[["A title"], true], [["B title", "C title"], false]]);
  assert.deepEqual(who.children[1].children.map(({ ariaPressed, textContent }) => [ariaPressed, textContent]), [["false", "A"], ["true", "B"]]);
  find((at) => at.title === "a title").onclick();
  assert.deepEqual(sets, [{ who: "a" }]);
  draw();
  assert.deepEqual(root.children[3].children.map(({ inert }) => inert), [false, true]);
});

test("while a comparison is open, the settings of both sides are pressed and say their side", () => {
  const versus = { on: true, ready: () => true, seat: (id, option) => (id === "a" ? { x: { at: "Left", className: "seat a" }, y: { at: "Right", className: "seat b aims" } }[option] : null) };
  const { find } = bar(choices, { who: "a", a: "x", b: "z", c: "p" }, "en", versus);
  const [x, y, z] = ["Left: x title", "Right: y title", "z title"].map((title) => find((at) => at.title === title));
  assert.deepEqual([x, y].map(({ className, ariaPressed }) => [className, ariaPressed]), [["seat a", "true"], ["seat b aims", "true"]]);
  assert.equal(z.className, "");
  assert.deepEqual([find((at) => at.className === "versus").ariaPressed, find((at) => at.className === "versus").title], ["true", "End the comparison (C)"]);
});

test("a press on the chosen option sets it again, and the reset button waits for a change", () => {
  const { find, sets, draw } = bar(choices, { who: "b", a: "x", b: "z", c: "p" });
  const reset = () => find((at) => at.id === "reset");
  assert.equal(reset().disabled, true);
  find((at) => at.title === "z title").onclick();
  assert.deepEqual(sets, [{ b: "z" }]);
  draw();
  assert.equal(reset().disabled, true);
  find((at) => at.title === "y title").onclick();
  draw();
  assert.equal(reset().disabled, false);
  reset().onclick();
  assert.equal(sets.at(-1), "reset");
});

test("the step row names each step, marks the present one, leads to the lab and keeps a dead arrow in reach", () => {
  const nodes = new Map();
  const node = () => ({ children: [], replaceChildren(...more) { this.children = more; }, append(...more) { this.children.push(...more); }, setAttribute() {}, querySelectorAll: () => [] });
  globalThis.document = { createElement: node, getElementById: (id) => nodes.get(id) ?? nodes.set(id, node()).get(id) };
  const last = loadBalancing.steps.length - 1;
  const seen = (index) => {
    const place = { lesson: loadBalancing, index };
    const [past, then] = [-1, 1].map((way) => beside(place, [loadBalancing], way));
    steps(loadBalancing, index, false, { ui: UI.en, lang: "en", go() {}, past, then });
    return ["back", "next"].map((id) => [nodes.get(id).ariaDisabled, Boolean(nodes.get(id).disabled), nodes.get(id).ariaLabel]);
  };
  assert.deepEqual(seen(0), [["true", false, "Back"], ["false", false, "Next"]]);
  assert.deepEqual(seen(last), [["false", false, "Back"], ["false", false, "Lab"]]);
  const row = nodes.get("step-list").children;
  assert.deepEqual(row.map(({ ariaLabel }) => ariaLabel), ["Step 1: One server", "Step 2: Round robin", "Step 3: Health check"]);
  assert.deepEqual(row.map(({ ariaCurrent }) => ariaCurrent), [null, null, "step"]);
});
