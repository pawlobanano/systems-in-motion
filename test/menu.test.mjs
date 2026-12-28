import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import { menu } from "../web/menu.js";
import { press } from "../web/pause.js";
import { tie } from "../web/tie.js";
import { UI } from "../web/words.js";

const pl = UI.pl;
const base = { view: "front", big: false, touch: false, strip: true, wide: true, names: true, numbers: false, press: press({}), tie: (text) => text };

function acts() {
  const calls = [];
  const act = {};
  for (const name of ["large", "strip", "names", "numbers", "replay", "pause"]) act[name] = () => calls.push([name]);
  act.view = (turn) => calls.push(["view", turn]);
  return { act, calls };
}

test("a wide layout gives 6 items clockwise from the top and the numbers item in the segment of the labels item", () => {
  const { items } = menu(pl, base, acts().act);
  assert.deepEqual(
    items.map((item) => item.icon),
    ["expand", "panel", "tag", "rotate", "replay", "pause"],
  );
  assert.deepEqual(
    items.map((item) => item.label),
    ["Duża scena", "Pasek sum", "Etykiety", "Widok 45°", "Od nowa", "Pauza"],
  );
  assert.deepEqual([items[2].segment.icon, items[2].segment.label], ["hash", "Liczby"]);
  assert.deepEqual(items.filter((item) => item.segment).length, 1);
  assert.deepEqual(
    menu(UI.en, base, acts().act).items.map((item) => item.label),
    ["Large scene", "Totals", "Labels", "View 45°", "Replay", "Pause"],
  );
  assert.equal(menu(UI.en, base, acts().act).items[2].segment.label, "Numbers");
});

test("a compact layout gives 6 items with the labels item and without the numbers item", () => {
  const { items } = menu(pl, { ...base, wide: false }, acts().act);
  assert.deepEqual(
    items.map((item) => item.icon),
    ["expand", "panel", "tag", "rotate", "replay", "pause"],
  );
  assert.equal(items[2].label, "Etykiety");
  assert.equal(items[2].segment, undefined);
});

test("the large item follows big", () => {
  const off = menu(pl, base, acts().act).items[0];
  assert.deepEqual([off.icon, off.on, off.state, off.detail], ["expand", false, "wył.", pl.wheel.largeDetail]);
  const on = menu(pl, { ...base, big: true }, acts().act).items[0];
  assert.deepEqual([on.icon, on.on, on.state], ["shrink", true, "wł."]);
});

test("the strip, labels and numbers items give their state words", () => {
  const items = menu(pl, { ...base, strip: false, names: false, numbers: true }, acts().act).items;
  assert.deepEqual([items[1].on, items[1].state], [false, "wył."]);
  assert.deepEqual([items[2].on, items[2].state, items[2].detail], [false, "wył.", "Nazwy nad elementami sceny"]);
  const shown = menu(pl, { ...base, numbers: true }, acts().act).items;
  assert.deepEqual([shown[2].on, shown[2].state], [true, "wł."]);
  assert.deepEqual([shown[2].segment.on, shown[2].segment.state, shown[2].segment.detail], [true, "wł.", "Liczby przy serwerach"]);
  const en = menu(UI.en, base, acts().act).items;
  assert.deepEqual([en[1].state, en[2].state, en[2].segment.state, en[2].detail], ["on", "on", "off", "Names over the shapes"]);
});

test("with hidden labels the numbers item shows the labels and turns the numbers on", () => {
  for (const [numbers, after] of [[false, [["names"], ["numbers"]]], [true, [["names"]]]]) {
    const { act, calls } = acts();
    const item = menu(pl, { ...base, names: false, numbers }, act).items[2].segment;
    assert.deepEqual([item.on, item.state, item.detail], [false, "wył.", "Pokaż etykiety z liczbami"]);
    item.run();
    assert.deepEqual(calls, after);
  }
  assert.equal(menu(UI.en, { ...base, names: false }, acts().act).items[2].segment.detail, "Show the labels with numbers");
});

test("the view item names the other view", () => {
  const front = menu(pl, base, acts().act).items[3];
  assert.deepEqual([front.label, front.detail, front.state, front.on], ["Widok 45°", pl.views.iso, undefined, undefined]);
  const iso = menu(pl, { ...base, view: "iso" }, acts().act).items[3];
  assert.deepEqual([iso.label, iso.detail], ["Widok 0°", pl.views.front]);
});

test("touch words change the hints and the large detail only", () => {
  const mouse = menu(pl, base, acts().act);
  assert.deepEqual(mouse.hint, pl.wheel.hint);
  const touch = menu(pl, { ...base, touch: true }, acts().act);
  assert.deepEqual(touch.hint, { hold: pl.touch.slide, click: pl.touch.pick });
  assert.equal(touch.items[0].detail, pl.touch.large);
  assert.deepEqual(
    touch.items.slice(1).map((item) => item.detail),
    mouse.items.slice(1).map((item) => item.detail),
  );
});

test("the last item says what the main button does: pause, play or play again", () => {
  const last = (state) => {
    const { icon, label, detail } = menu(pl, { ...base, press: press(state) }, acts().act).items.at(-1);
    return [icon, label, detail];
  };
  assert.deepEqual(last({ stands: false }), ["pause", "Pauza", "Pauza"]);
  assert.deepEqual(last({ stands: true }), ["play", "Wznów", "Wznów"]);
  assert.deepEqual(last({ stands: true, ends: true }), ["replay", "Obejrzyj jeszcze raz", "Obejrzyj jeszcze raz"]);
});

test("each item runs its act function", () => {
  const { act, calls } = acts();
  for (const item of menu(pl, base, act).items) [item, item.segment].forEach((each) => each?.run());
  assert.deepEqual(calls, [["large"], ["strip"], ["names"], ["numbers"], ["view", "iso"], ["replay"], ["pause"]]);
  const iso = acts();
  menu(pl, { ...base, view: "iso" }, iso.act).items[3].run();
  assert.deepEqual(iso.calls, [["view", "front"]]);
});

test("every text of the hub passes through tie", () => {
  for (const [touch, names] of [[false, true], [true, true], [false, false]]) {
    const { hint, items } = menu(pl, { ...base, touch, names, tie: (text) => `<${text}>` }, acts().act);
    const texts = [hint.hold, hint.click, ...items.flatMap((item) => [item, item.segment]).flatMap((item) => [item?.detail, item?.state])].filter(Boolean);
    for (const text of texts) assert.match(text, /^<.*>$/);
  }
});

test("the Polish hold hint keeps the one-letter word with the next word", () => {
  const { hint } = menu(pl, { ...base, tie: (text) => tie(text, "pl") }, acts().act);
  assert.equal(hint.hold, "Wskaż opcję i\u00a0puść");
});

test("menu.js imports nothing", () => {
  const source = readFileSync(new URL("../web/menu.js", import.meta.url), "utf8");
  assert.doesNotMatch(source, /^import /m);
  assert.doesNotMatch(source, /\b(window|document|location|matchMedia)\b/);
});

test("at the end one item plays the scene again", () => {
  const { act, calls } = acts();
  const { items } = menu(pl, { ...base, press: press({ stands: true, ends: true }) }, act);
  assert.deepEqual(items.map(({ icon }) => icon), ["expand", "panel", "tag", "rotate", "replay"]);
  assert.equal(items.at(-1).label, "Obejrzyj jeszcze raz");
  items.at(-1).run();
  assert.deepEqual(calls, [["pause"]]);
});
