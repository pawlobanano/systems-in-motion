import assert from "node:assert/strict";
import { test } from "node:test";

const { box, go, replay, run } = await import("./page.mjs");
const { cue } = await import("../web/cue.js");

const { classes } = document.documentElement;
const open = () => ["cue", "drawer-open"].filter((name) => classes.has(name));
const start = (step) => {
  go("#/load-balancing/1");
  go(`#/transactional-outbox/${step}`);
  run(3);
  replay();
};

const alone = () => {
  const own = { low: false };
  own.tip = cue({ words: () => "Pause", low: () => own.low });
  own.at = (t, { stands = false, harm = true } = {}) => {
    own.tip.see({ events: [{ seen: 0 }, { seen: 3, harm }] }, { time: t, stands });
    return own.tip.ready();
  };
  return own;
};

test("the cue waits for a free drawer, comes after the crash and goes with its story", () => {
  const comes = () => {
    start(1);
    run(10);
    assert.deepEqual(open(), []);
    run(1.5);
    return open().includes("cue");
  };
  box("time").inert = true;
  assert.equal(comes(), false);
  box("time").inert = false;
  assert.equal(comes(), true);
  const note = box("time").children.find((at) => at.classes.has("cue-note"));
  assert.equal(note.textContent.replaceAll("\u00a0", " "), "Pauza pozwala cofnąć czas");
  go("#/load-balancing/1");
  run(0.3);
  assert.deepEqual(open(), []);
});

test("the cue has its moment for half a second after the red event, and stays for four", () => {
  const { at, tip } = alone();
  assert.deepEqual([3.9, 4.1, 4.6].map((t) => at(t)), [false, true, false]);
  tip.show(true);
  assert.deepEqual([4.1, 7.9, 8.1].map((t) => at(t)), [true, true, false]);
  tip.show(false);
  tip.see(null);
  assert.equal(tip.ready(), false);
});

test("a pause and a story with no red event have no moment for the cue", () => {
  const { at } = alone();
  assert.deepEqual([at(4.1, { stands: true }), at(4.1, { harm: false })], [false, false]);
});

test("the cue comes one time in a visit, and a pause ends it for good", () => {
  start(1);
  run(11.5);
  assert.deepEqual(open(), []);
  assert.doesNotMatch(localStorage.getItem("sim:tips") ?? "", /pause/);
  box("time").children.find((at) => at.classes.has("cue-note")).click();
  assert.equal(box("pause").ariaLabel, "Wznów");
  assert.match(localStorage.getItem("sim:tips"), /pause/);
  box("pause").click();
});

test("a pause opens the drawer and play closes it", () => {
  box("pause").click();
  run(0.1);
  assert.deepEqual(open(), ["drawer-open"]);
  box("pause").click();
  run(0.1);
  assert.deepEqual(open(), []);
});

test("a lesson with no story has no drawer", () => {
  box("pause").click();
  run(0.1);
  go("#/load-balancing/1");
  assert.deepEqual(open(), []);
  box("pause").click();
});

test("over a low text panel the cue stands in the hint line, and the text stays free", () => {
  const own = alone();
  own.low = true;
  own.tip.show(true);
  assert.deepEqual([open(), classes.has("cue-line"), box("hint").children.length], [[], true, 1]);
  own.tip.show(false);
  assert.deepEqual([classes.has("cue-line"), box("hint").children[0]], [false, undefined]);
});
