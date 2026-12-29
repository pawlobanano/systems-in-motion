import assert from "node:assert/strict";
import { test } from "node:test";

const kept = { "sim:theme": "system", "sim:names": "gone" };
const light = { matches: true, addEventListener: () => {} };
const root = { dataset: {}, lang: "pl" };
Object.assign(globalThis, {
  document: { documentElement: root },
  localStorage: { getItem: (key) => kept[key] ?? null, setItem: (key, value) => (kept[key] = value) },
  matchMedia: () => light,
});
const { settings } = await import("../web/settings.js");
const { UI } = await import("../web/words.js");

test("the settings start from what the browser kept, and the view from the kind of the pointer", () => {
  const { view, theme, readout } = settings(true);
  assert.deepEqual([view, theme, readout, root.dataset], ["front", "system", "both", { readout: "both", names: "shown" }]);
  assert.equal(settings(false).view, "iso");
});

test("a change is kept and shows on the page, and the words follow the language", () => {
  const prefs = settings(false);
  prefs.flip("strip");
  prefs.set("names", "hidden");
  assert.deepEqual([kept["sim:readout"], prefs.shows("strip"), prefs.named(), root.dataset], ["labels", false, false, { readout: "labels", names: "hidden" }]);
  assert.equal(prefs.ui, UI.pl);
  prefs.set("lang", prefs.other().lang);
  assert.deepEqual([prefs.ui, prefs.tie("a tie"), kept["sim:lang"]], [UI.en, "a tie", "en"]);
});

test("the graphics are full until the reader asks for the simple ones, and the browser keeps that choice", () => {
  assert.equal(settings(false).simple(), false);
  settings(false).set("graphics", "simple");
  assert.deepEqual([kept["sim:graphics"], settings(false).simple()], ["simple", true]);
  kept["sim:graphics"] = "low";
  assert.equal(settings(false).graphics, "full");
});

test("a view that a link lends is not kept", () => {
  const prefs = settings(true);
  prefs.view = "iso";
  assert.equal(kept["sim:view"], undefined);
});

test("the theme of the system decides only while the reader follows it", () => {
  const prefs = settings(true);
  assert.equal(prefs.scheme(), "light");
  prefs.set("theme", "dark");
  assert.equal(prefs.scheme(), "dark");
});
