import assert from "node:assert/strict";
import { test } from "node:test";

const { box, find, go, replay, run } = await import("./page.mjs");
const { drawer } = await import("../web/drawer.js");
const { element } = await import("../web/dom.js");
const { ruler } = await import("../web/ruler.js");

const ring = {};
box("pause").style.setProperty = (name, value) => (ring[name] = Number(value));
const button = () => find("drawer", ({ classes }) => classes.has("speed"));
const label = () => button().children[0].textContent;
const badge = () => find("pause", ({ classes }) => classes.has("pace"));
const press = () => {
  button().click();
  run(1 / 60);
};

test("the speed goes from 1 to a half, to one and a half, to two and back, and it stays for the next step", () => {
  go("#/transactional-outbox/1");
  run(3);
  replay();
  run(1);
  assert.equal(label(), "1×");
  press();
  assert.equal(label(), "0,5×");
  go("#/transactional-outbox/2");
  run(6);
  replay();
  run(10);
  assert.ok(Math.abs(ring["--played"] * 11.4 - 4) < 0.05, String(ring["--played"] * 11.4));
  press();
  assert.equal(label(), "1,5×");
  run(3);
  replay();
  run(5);
  assert.ok(Math.abs(ring["--played"] * 11.4 - 6) < 0.05, String(ring["--played"] * 11.4));
  press();
  assert.equal(label(), "2×");
  run(3);
  replay();
  run(5);
  assert.ok(Math.abs(ring["--played"] * 11.4 - 8) < 0.05, String(ring["--played"] * 11.4));
  press();
  assert.equal(label(), "1×");
});

test("a slow or a fast story shows its speed on the pause button, also after a pause and in the lab, and a story at 1× shows none", () => {
  run(1 / 60);
  assert.equal(badge().hidden, true);
  press();
  for (const change of [() => box("pause").click(), () => box("pause").click(), () => go("#/transactional-outbox/lab")]) {
    change();
    run(1);
    assert.deepEqual([badge().hidden, badge().textContent, badge().ariaHidden], [false, "0,5×", "true"]);
    assert.equal(find("pause", ({ classes }) => classes.has("pace")), box("pause").children.at(-1));
  }
  press();
  assert.deepEqual([badge().hidden, badge().textContent], [false, "1,5×"]);
  press();
  assert.deepEqual([badge().hidden, badge().textContent], [false, "2×"]);
  press();
  assert.equal(badge().hidden, true);
});

test("the speed button says its name and its value, and it is marked when the speed is not 1×", () => {
  assert.deepEqual([button().title, button().ariaLabel, button().classes.has("on")], ["Tempo: 1×", "Tempo: 1×", false]);
  press();
  assert.deepEqual([button().title, button().ariaLabel, button().classes.has("on")], ["Tempo: 0,5×", "Tempo: 0,5×", true]);
  press();
  assert.deepEqual([button().title, button().ariaLabel, button().classes.has("on")], ["Tempo: 1,5×", "Tempo: 1,5×", true]);
  press();
  assert.deepEqual([button().title, button().ariaLabel, button().classes.has("on")], ["Tempo: 2×", "Tempo: 2×", true]);
  press();
});

test("the buttons step the time, and at each end of the tape the button to it is pale", () => {
  const steps = [];
  const own = box("ends");
  const events = [0, 4, 8].map((t) => ({ t, seen: t, kind: "orders" }));
  const loop = { length: 12, events, track: ruler({ length: 12, events }) };
  const view = (t) => ({ time: t, place: t, event: events[Math.min(2, Math.floor(t / 4))], count: Math.min(3, Math.floor(t / 4) + 1), name: "", gripped: false, stands: true, ends: t === 12, speed: 1 });
  const draw = drawer({ box: own, link: element("div"), hand: { step: (way) => steps.push(way) }, words: () => ({ name: "Czas", back: "przed", next: "po", speed: "Tempo", speeds: { 1: "1×" }, count: () => "" }) });
  const [back, , next] = own.children;
  const pale = () => [back, next].map(({ ariaDisabled }) => ariaDisabled === "true");
  draw(loop, null);
  assert.deepEqual([back.title, next.title], ["przed", "po"]);
  for (const [t, wanted] of [[0, [true, false]], [3, [false, false]], [8, [false, false]], [11.99, [false, false]], [12, [false, true]]]) {
    draw(loop, view(t));
    assert.deepEqual(pale(), wanted, `${t}`);
  }
  back.click();
  next.click();
  next.click();
  assert.deepEqual(steps, [-1, 1, 1]);
});

test("a change of the language gives all parts their new names", () => {
  const own = box("tongue");
  const events = [{ t: 0, seen: 0, kind: "start" }];
  const loop = { length: 12, events, track: ruler({ length: 12, events }) };
  let tongue = "pl";
  const draw = drawer({ box: own, link: element("div"), hand: {}, words: () => ({ name: `name ${tongue}`, back: `back ${tongue}`, next: `next ${tongue}`, speed: `speed ${tongue}`, speeds: { 1: "1×" }, count: () => "" }) });
  const [back, tape, next, , speed] = own.children;
  for (tongue of ["pl", "en"]) {
    draw(loop, null);
    draw(loop, { time: 0, place: 0, event: loop.events[0], count: 1, name: "", gripped: false, stands: true, speed: 1 });
    assert.deepEqual([back.title, next.title, speed.title, tape.children.at(-1).ariaLabel], [`back ${tongue}`, `next ${tongue}`, `speed ${tongue}: 1×`, `name ${tongue}`]);
  }
});
