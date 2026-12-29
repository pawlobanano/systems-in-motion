import assert from "node:assert/strict";
import { test } from "node:test";
import { UI } from "../web/words.js";

const { on, off } = UI.pl.wheel;
const { name, line, hint } = UI.pl.graphics;
const at = (id) => document.getElementById(id);
const listed = () => at("theme").all().find(({ role }) => role === "menuitemcheckbox");
const rows = () => [listed(), at("graphics")];
const look = (row) => {
  const [, label, value] = row.children;
  return { name: row.ariaLabel, title: row.title, checked: row.ariaChecked, words: [label.textContent, ...label.children.map(({ textContent }) => textContent)], value: value.textContent };
};
const both = (checked, value) => Array(2).fill({ name, title: hint, checked, words: [name, line], value });
const kept = () => localStorage.getItem("sim:graphics");

const early = {};
globalThis.early = () => {
  early.first = { looks: rows().map(look), kept: kept() };
  listed().click();
  early.pressed = { looks: rows().map(look), kept: kept() };
};

await import("./page.mjs");

function told() {
  const calls = [];
  world.setTheme = (theme) => calls.push([theme, world.simple()]);
  return calls;
}

test("the graphics are full at first, and both rows say so", () => {
  assert.deepEqual(early.first, { looks: both("false", off), kept: null });
});

test("the theme list of the bar ends with the switch, and the one in the menu has none", () => {
  const roles = (id) => at(id).children[1].children.map(({ role }) => role);
  const themes = Array(3).fill("menuitemradio");
  assert.deepEqual([roles("theme"), roles("folded")], [[...themes, "menuitemcheckbox"], themes]);
});

test("a press from before the scene is kept, and the scene takes it when it comes", () => {
  assert.deepEqual(early.pressed, { looks: both("true", on), kept: "simple" });
  assert.equal(world.simple(), true);
});

test("a press on each of the two rows reaches the scene once and turns both rows", () => {
  const calls = told();
  at("graphics").click();
  assert.deepEqual([rows().map(look), kept(), calls], [both("false", off), "full", [["dark", false]]]);
  listed().click();
  assert.deepEqual([rows().map(look), kept(), calls], [both("true", on), "simple", [["dark", false], ["dark", true]]]);
});

test("a theme keeps the graphics that the reader chose", () => {
  const calls = told();
  at("theme").all().find(({ role }) => role === "menuitemradio").click();
  assert.deepEqual([kept(), calls, listed().ariaChecked], ["simple", [["light", true]], "true"]);
});
