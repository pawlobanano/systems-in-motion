import assert from "node:assert/strict";
import { test } from "node:test";

const { box, go, key, run } = await import("./page.mjs");
const { UI } = await import("../web/words.js");
const { LEFT, at, parts, send, spot, time } = await import("./hand.mjs");
const { lessons } = await import("./lessons.mjs");

const { classes } = document.documentElement;
const words = (node) => node.textContent.replaceAll("\u00a0", " ");
const line = () => words(box("front").children.at(-1).children.at(-1));
const ways = () => box("ways").children[0].children;
const { phases } = UI.pl.fronts.start;

test("a new visitor sees the story, which stops itself and opens the tape", () => {
  assert.ok(classes.has("fronted"));
  assert.equal(line(), phases.plays.line);
  run(9);
  assert.equal(line(), phases.stopped.line);
  assert.ok(classes.has("drawer-open"));
  assert.deepEqual([ways()[0], ...ways()[0].children].map(words), ["Przejrzyj 5 lekcji ", "53 min"]);
  assert.deepEqual([localStorage.getItem("sim:place"), localStorage.getItem("sim:tips")], [null, null]);
});

test("the opening fills its track from its own start, and a pull to the left goes back before the crash", () => {
  assert.ok(at() > 0.4 && at() < 0.6, `${at()}`);
  assert.equal(time(), 8.4);
  assert.equal(parts().length, 5);
  const x = spot();
  send("pointerdown", x);
  send("pointermove", x - 100);
  run(0.5);
  assert.ok(time() < 7 && time() > 5.2, `${time()}`);
  assert.equal(line(), phases.whole.line);
  send("pointermove", LEFT - 40);
  run(0.5);
  assert.equal(time(), 5.2);
  send("pointerup", LEFT - 40, { after: 900 });
});

test("the solution takes the place of the story in the history and plays from its start", () => {
  const { length } = ways();
  ways()[length - 1].click();
  assert.deepEqual([location.hash, classes.has("fronted"), classes.has("drawer-open")], ["#/transactional-outbox/2", false, false]);
  assert.deepEqual([box("pause").ariaLabel, localStorage.getItem("sim:place")], ["Pauza", "#/transactional-outbox/2"]);
});

test("Back to the bare address gives the story again, and Escape goes to the last place", () => {
  go("");
  assert.ok(classes.has("fronted"));
  key("Escape");
  assert.deepEqual([location.hash, classes.has("fronted")], ["#/transactional-outbox/2", false]);
});

const main = () => ways().find(({ classes }) => classes.has("main")).textContent;

test("the last page leads to the lessons until each one was opened", () => {
  go("#/end");
  assert.equal(main(), UI.pl.fronts.end.ways[0].name);
});

test("the arrow keys go from the last lab to each lesson that nobody opened, then to the last page and back", () => {
  for (const { id } of lessons.slice(0, -1)) {
    go("#/transactional-outbox/lab");
    key("ArrowRight");
    assert.equal(location.hash, `#/${id}/1`);
  }
  go("#/transactional-outbox/lab");
  key("ArrowRight");
  assert.equal(main(), UI.pl.fronts.end.ways[1].name);
  assert.equal(location.hash, "#/end");
  assert.equal(line(), UI.pl.fronts.end.line);
  key("ArrowRight");
  assert.equal(location.hash, "#/end");
  key("ArrowLeft");
  assert.deepEqual([location.hash, classes.has("fronted")], ["#/transactional-outbox/lab", false]);
});

test("the page tells what it is before the first script, in the same words", async () => {
  const { readFile } = await import("node:fs/promises");
  const { tie } = await import("../web/tie.js");
  const html = (await readFile(new URL("../web/index.html", import.meta.url), "utf8")).replaceAll("&nbsp;", "\u00a0");
  for (const lang of ["pl", "en"]) assert.ok(html.includes(`<span lang="${lang}">${tie(UI[lang].fronts.start.title, lang)}</span>`));
});

test("a press on the first handle goes through the name of the event over it", async () => {
  const { readFile } = await import("node:fs/promises");
  const css = await readFile(new URL("../web/first.css", import.meta.url), "utf8");
  assert.match(css.match(/^:root\.fronted \.count \{([^}]*)\}/m)[1], /pointer-events: none;/);
});

test("the opening gives the place of the focus to the title of the lesson, and only when the focus stood in it", () => {
  const moves = [];
  const title = box("caption").querySelector("h1");
  title.focus = () => moves.push("focus");
  const closes = (focus) => {
    moves.length = 0;
    go("#/start");
    document.activeElement = focus();
    ways()[ways().length - 1].click();
    document.activeElement = null;
    return [...moves];
  };
  assert.deepEqual([closes(() => ways()[0]), closes(() => null)], [["focus"], []]);
});
