import assert from "node:assert/strict";
import { test } from "node:test";
import { UI } from "../web/words.js";
import { box, click, find, go, key, run } from "./page.mjs";

const hint = () => box("hint").children[0]?.children.at(-1).replaceAll("\u00a0", " ") ?? "";
const onward = (title) => UI.pl.tips.onward(title).replaceAll("\u00a0", " ");
const more = () => find("lab", (at) => at.title === "Dodaj serwer").click();
const BEAT = 0.2;
const seen = (seconds, text) => {
  let count = 0;
  for (let t = 0; t < seconds; t += BEAT) {
    run(0);
    if (hint() === text) count += BEAT;
  }
  return Math.round(count);
};

test("a lab tells the way on ten seconds after the last change of a setting or of a server, one time in a visit", () => {
  go("#/load-balancing/lab");
  assert.equal(seen(20, onward("Circuit breaker")), 0);
  more();
  assert.equal(seen(8, onward("Circuit breaker")), 0);
  click("app-1");
  assert.equal(seen(9, onward("Circuit breaker")), 0);
  assert.equal(seen(20, onward("Circuit breaker")), 10);
  assert.equal(seen(90, onward("Circuit breaker")), 0);
  assert.equal(localStorage.getItem("sim:tips"), null);
});

test("the way that the reader took from a lab is learnt", () => {
  key("ArrowRight");
  assert.equal(location.hash, "#/circuit-breaker/1");
  assert.deepEqual(localStorage.getItem("sim:tips").split(" ").sort(), ["onward", "push"]);
});
