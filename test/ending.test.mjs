import assert from "node:assert/strict";
import { test } from "node:test";
import { box } from "./page.mjs";

const { ending } = await import("../web/ending.js");

function start(t) {
  const waits = globalThis.setTimeout;
  t.after(() => (globalThis.setTimeout = waits));
  const own = { act: null, names: { replay: "Replay", again: "Play again" } };
  globalThis.setTimeout = (act, wait) => ((own.act = act), wait);
  own.show = ending(() => own.names);
  own.face = () => box("pause").children.findLast(({ classes }) => classes.has("ending"));
  return own;
}

test("the main button says at once what it does at the end, and grows after a moment", (t) => {
  const own = start(t);
  Object.assign(box("pause"), { children: [], offsetLeft: 90 });
  box("replay").offsetLeft = 46;
  let reach = "";
  document.documentElement.style.setProperty = (name, value) => (reach = [name, value]);
  own.show(true);
  assert.equal(box("pause").ariaLabel, "Replay: Play again");
  assert.deepEqual([own.face().ariaHidden, own.face().children[1].textContent, own.face().classes.has("on")], ["true", "Replay", false]);
  assert.deepEqual(reach, ["--reach", "44px"]);
  own.act();
  assert.ok(own.face().classes.has("on"));
});

test("a new language changes the words of the wide button and does not grow it again, and a move of the time makes it small", (t) => {
  const own = start(t);
  own.show(true);
  own.act();
  own.act = null;
  own.names = { replay: "Od nowa", again: "Obejrzyj jeszcze raz" };
  own.show(true);
  assert.deepEqual([own.act, own.face().children[1].textContent, own.face().classes.has("on")], [null, "Od nowa", true]);
  own.show(false);
  assert.equal(own.face().classes.has("on"), false);
});

test("a bar that changes its form at the end gives the wide button a new width, and the button does not grow again", (t) => {
  const own = start(t);
  const reach = [];
  document.documentElement.style.setProperty = (name, value) => reach.push(value);
  for (const [from, to] of [[46, 90], [40, 74]]) {
    box("replay").offsetLeft = from;
    box("pause").offsetLeft = to;
    own.show(true);
    own.act?.();
    own.act = null;
  }
  assert.deepEqual(reach, ["44px", "34px"]);
  own.show(true);
  assert.deepEqual([own.act, own.face().classes.has("on")], [null, true]);
});
