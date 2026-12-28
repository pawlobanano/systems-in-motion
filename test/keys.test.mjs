import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import { keys, named, titled } from "../web/keys.js";
import { UI } from "../web/words.js";

const read = (name) => readFileSync(new URL(`../${name}`, import.meta.url), "utf8");

test("the name of a button stays short, and its title has the key", () => {
  const button = {};
  named(button, "Dalej", "→");
  assert.deepEqual(button, { ariaLabel: "Dalej", title: "Dalej (→)" });
});

test("while the letters are off, a title names no letter and keeps the other keys", (t) => {
  t.after(() => delete globalThis.localStorage);
  const titles = () => [titled("Replay", "R"), titled("Keys", "?"), titled("Next", "→"), titled("Pause", "Space")];
  assert.deepEqual(titles(), ["Replay (R)", "Keys (?)", "Next (→)", "Pause (Space)"]);
  globalThis.localStorage = { getItem: () => "off" };
  assert.deepEqual(titles(), ["Replay", "Keys", "Next (→)", "Pause (Space)"]);
});

test("the card of keys has two even columns with words for each key in both languages", () => {
  for (const { keys: words } of Object.values(UI)) {
    const columns = keys(words);
    assert.equal(columns[0].length, columns[1].length);
    for (const [key, text] of columns.flat()) assert.ok(key && text, key);
  }
});

test("the card names the same gestures of the mouse in both languages", () => {
  const [pl, en] = [UI.pl.keys.hand, UI.en.keys.hand];
  assert.equal(pl.lines.length, en.lines.length);
  for (const words of [...pl.lines, ...en.lines]) assert.ok(words.length === 2 && words.every(Boolean), words[0]);
});

test("each letter and sign on the card is a key of the page", () => {
  const page = read("web/hotkeys.js") + read("web/wheel.js");
  for (const [key] of keys(UI.en.keys).flat()) {
    for (const sign of key.split(" ").filter((name) => name.length === 1 && !"←→".includes(name))) assert.ok(page.includes(`"${sign.toLowerCase()}"`), sign);
  }
});
