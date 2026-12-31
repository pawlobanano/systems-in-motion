import assert from "node:assert/strict";
import { beforeEach, test } from "node:test";
import { box, find, go, key, run } from "./page.mjs";

const { layer } = await import("../web/back.js");
const { visits } = await import("../web/visits.js");

const name = () => find("drawer", ({ classes }) => classes.has("event")).textContent.replaceAll("\u00a0", " ");
const arrived = () => document.documentElement.classes.has("arrived");
const pressed = (text) => find("lab", (at) => at.textContent === text)?.ariaPressed;

beforeEach(() => {
  if (box("pause").ariaLabel === "Wznów") key(" ");
  go("#/load-balancing/1");
});

test("a link opens its step in a pause at its event, and play goes on and cleans the address", () => {
  go("#/circuit-breaker/2?at=breaker-opens");
  run(0.1);
  assert.deepEqual([box("pause").ariaLabel, name(), arrived()], ["Wznów", "breaker: open", true]);
  assert.equal(location.hash, "#/circuit-breaker/2?at=breaker-opens");
  key(" ");
  run(0.1);
  assert.deepEqual([box("pause").ariaLabel, arrived(), location.hash], ["Pauza", false, "#/circuit-breaker/2"]);
});

test("a step of the time ends the visit too", () => {
  go("#/circuit-breaker/2?at=breaker-opens");
  run(0.1);
  key(".");
  run(1);
  assert.deepEqual([box("pause").ariaLabel, name(), arrived(), location.hash], ["Wznów", "breaker: odmowa", false, "#/circuit-breaker/2"]);
});

test("a link to a lab puts its settings on, and a part of the address that the page does not know does nothing", () => {
  go("#/transactional-outbox/lab?test=service&service=send&crash=before&at=stray-1");
  run(0.1);
  assert.deepEqual([pressed("Najpierw\nwysłanie"), pressed("Awaria przed\ncommitem"), name()], ["true", "true", "paczka 1 bez zamówienia"]);
  go("#/transactional-outbox/1?at=lost-2&loop=2");
  run(0.1);
  assert.equal(name(), "wiadomość 2 przepada");
});

test("a link to an event that is gone opens and plays the step and leaves a plain address", () => {
  go("#/circuit-breaker/1?at=breaker-opens");
  run(0.1);
  assert.deepEqual([arrived(), location.hash, box("pause").ariaLabel], [false, "#/circuit-breaker/1", "Pauza"]);
});

test("the remembered place has no moment in it", () => {
  go("#/circuit-breaker/2?at=breaker-opens&loop=2");
  run(0.1);
  assert.equal(localStorage.getItem("sim:place"), "#/circuit-breaker/2");
});

test("a second link opens its own moment, and Back opens the first one again", () => {
  go("#/circuit-breaker/2?at=breaker-opens");
  run(0.1);
  go("#/transactional-outbox/1?at=lost-2");
  run(0.1);
  assert.deepEqual([arrived(), location.hash], [true, "#/transactional-outbox/1?at=lost-2"]);
  history.back();
  window.dispatchEvent({ type: "hashchange" });
  run(0.1);
  assert.deepEqual([arrived(), name()], [true, "breaker: open"]);
});

test("a choice in the lab ends the visit, so the address never names an old setting", () => {
  go("#/transactional-outbox/lab?test=service&service=send&crash=before&at=start+0");
  run(0.1);
  assert.equal(arrived(), true);
  find("lab", (at) => at.textContent === "Awaria po\ncommicie").click();
  assert.deepEqual([arrived(), location.hash], [false, "#/transactional-outbox/lab"]);
});

test("the address keeps the layers of the history when the visit ends", () => {
  go("#/circuit-breaker/2?at=breaker-opens");
  run(0.1);
  history.replaceState({ layers: 1 }, "", location.hash);
  key(" ");
  run(0.1);
  assert.deepEqual([location.hash, history.state], ["#/circuit-breaker/2", { layers: 1 }]);
  history.replaceState(null, "", location.hash);
});

test("a layer that closes over a visit that ended does not open the link again, and the same link opens again later", () => {
  const link = "#/circuit-breaker/2?at=breaker-opens";
  go(link);
  run(0.1);
  const close = layer(() => {});
  assert.deepEqual([location.hash, history.state], [link, { layers: 1 }]);
  key(" ");
  run(0.1);
  assert.equal(location.hash, "#/circuit-breaker/2");
  close();
  window.dispatchEvent({ type: "hashchange" });
  run(0.1);
  assert.deepEqual([arrived(), location.hash, history.state], [false, "#/circuit-breaker/2", { layers: 0 }]);
  go(link);
  run(0.1);
  assert.deepEqual([arrived(), location.hash], [true, link]);
});

test("a layer that closes over a visit keeps the visit", () => {
  const link = "#/circuit-breaker/2?at=breaker-opens";
  go(link);
  run(0.1);
  layer(() => {})();
  run(0.1);
  assert.deepEqual([arrived(), location.hash], [true, link]);
});

test("a second setting waits for the scene, opens one time, and does not outlive its address", () => {
  const lab = { controls: [] };
  const here = () => ({ lab, lesson: { id: "guard", lab }, index: 0 });
  const begun = [];
  const visit = visits({ here, run: { loop: () => null }, ring() {}, ringAt() {}, look: () => ({}) });
  const begin = (id, holds) => begun.push([id, holds]);
  visit.wants("one");
  visit.compare(begin);
  visit.compare(begin);
  assert.deepEqual(begun, [["one", false]]);
  for (const act of [visit.leave, visit.read]) {
    visit.wants("two");
    act();
    visit.compare(begin);
  }
  assert.equal(begun.length, 1);
});

test("the link to a moment sends the name of its step in the text, because a chat shows only the course", () => {
  const here = () => ({ lesson: { id: "guard" }, index: 2 });
  const visit = visits({ here, run: { loop: () => ({ events: [{ kind: "start", t: 0, seen: 0 }], length: 9 }) }, place: () => 2, ring() {}, ringAt() {}, look: () => ({ view: "iso" }), named: ({ index }) => `step ${index}` });
  const { title, text, url } = visit.link();
  assert.deepEqual([title, text, url.split("?")[1]], [document.title, `step ${here().index}`, "at=start+2&view=45"]);
  assert.deepEqual([visit.page().text, visit.page().url.includes("?")], [text, false]);
});
