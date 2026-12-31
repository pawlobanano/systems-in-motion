import assert from "node:assert/strict";
import { test } from "node:test";

globalThis.flat = true;
const { box, go, key } = await import("./page.mjs");
const { UI } = await import("../web/words.js");
const { lessons, local } = await import("./lessons.mjs");

const { classes } = document.documentElement;
const words = (node) => node.textContent.replaceAll("\u00a0", " ");
const { plain } = UI.pl.fronts.start.phases;
const rows = () => box("front").all().filter((node) => node.classes.has("catalog-row"));
const said = () => box("front").all().map(words);

test("a browser with no scene stays on the opening and shows the lessons with their summaries", () => {
  assert.deepEqual([location.hash, document.title, classes.has("fronted"), classes.has("plain")], ["", UI.pl.course, true, true]);
  assert.deepEqual(rows().map(({ href }) => href), lessons.map(({ id }) => `#/${id}/1`));
  for (const { title, summary } of lessons) for (const part of [title, summary]) assert.ok(said().includes(local(part, "pl")), local(part, "pl"));
});

test("no sentence of the story stands there, and the note says what the lessons give and how the scene comes back", () => {
  assert.ok(said().includes(plain.line));
  assert.ok(!said().includes(UI.pl.fronts.start.phases.plays.line));
  assert.deepEqual(box("ways").children[0].children, []);
  const { text } = UI.pl.trouble.blocked;
  assert.ok(said().includes(`${plain.note} ${text}`));
});

test("the note about the scene stays out of a search result", () => {
  assert.deepEqual(box("front").all().filter(({ dataset }) => "nosnippet" in dataset).map(({ classes }) => [...classes]), [["catalog-note"]]);
});

test("the arrow keys and Escape do nothing there, because no story runs", () => {
  for (const name of ["ArrowRight", "ArrowLeft", "Escape"]) {
    key(name);
    assert.deepEqual([location.hash, classes.has("fronted"), classes.has("plain")], ["", true, true], name);
  }
});

test("a lesson takes the list away, the opening brings it back, and the last page has none", () => {
  go(`#/${lessons[0].id}/1`);
  assert.deepEqual([classes.has("fronted"), classes.has("plain")], [false, false]);
  go("#/start");
  assert.deepEqual([classes.has("plain"), rows().length > 0], [true, true]);
  go("#/end");
  assert.deepEqual([classes.has("fronted"), classes.has("plain")], [true, false]);
});
