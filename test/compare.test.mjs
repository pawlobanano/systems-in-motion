import assert from "node:assert/strict";
import { beforeEach, test } from "node:test";
import circuitBreaker from "../web/lessons/circuit-breaker.js";
import { box, find, go, key, media, run } from "./page.mjs";

const LINK = "#/circuit-breaker/lab?test=places&places=long&compare=short-breaker&at=service-late.4+0.2&view=45";

const LAB = "#/circuit-breaker/lab";
const [tests, ...settings] = circuitBreaker.lab.controls;
const setting = (of, id) => find("lab", (at) => at.title?.endsWith(settings.find((one) => one.id === of).options.find((one) => one.id === id).title.pl));
const button = () => find("lab", (at) => at.classes.has("versus"));
const words = (at) => [at.textContent, ...at.children.map((child) => child.textContent ?? child)].join("").replaceAll("\u00a0", " ").replaceAll("\u2060", "");
const lead = () => words(find("caption", (at) => at.classes.has("lead")));
const divider = () => box("stage").children.find((at) => at.classes.has("split"));
const open = () => document.documentElement.classes.has("comparing") && !divider().hidden;
const paused = () => box("pause").ariaLabel === "Wznów";

beforeEach(() => {
  media.calm = false;
  go("#/circuit-breaker/1");
  if (paused()) key(" ");
  go(LAB);
  find("lab", (at) => at.id === "reset").click();
  run(0.5);
});

test("only a lab with pairs of settings has the button, and in a lesson the key does nothing", () => {
  assert.ok(button());
  for (const place of ["#/load-balancing/lab", "#/circuit-breaker/2"]) {
    go(place);
    key("c");
    run(0.1);
    assert.equal(open(), false);
  }
  go("#/load-balancing/lab");
  assert.equal(button(), undefined);
});

test("the comparison opens in a pause where the totals differ, and the second press gives the lab back", () => {
  key("c");
  run(1.5);
  assert.deepEqual([open(), paused(), lead()], [true, true, "Po lewej: Timeout 5 s. Po prawej: 5 s i breaker."]);
  key("Escape");
  run(2);
  assert.deepEqual([open(), divider().hidden, lead()], [false, true, "Timeout 5 s, serwis bez breakera"]);
});

test("a setting goes to the marked side, and a new test brings its own pair", () => {
  key("c");
  run(1);
  setting("places", "short").click();
  assert.equal(lead(), "Po lewej: Timeout 5 s. Po prawej: Timeout 3 s.");
  setting("places", "long").click();
  setting("places", "short-breaker").click();
  assert.equal(lead(), "Po lewej: 3 s i breaker. Po prawej: Timeout 3 s.");
  find("lab", (at) => at.title === tests.options.find(({ id }) => id === "pause").title.pl).click();
  assert.equal(lead(), "Po lewej: Przerwa 2 s. Po prawej: Przerwa 12 s.");
});

test("the pressed wheel on the rod goes to the scene, and the other buttons stay with the rod", () => {
  const taken = [];
  let kept = 0;
  world.take = ({ type, button }) => taken.push([type, button]);
  key("c");
  run(1);
  for (const button of [0, 1, 2]) for (const type of ["pointerdown", "mousedown"]) divider().send(type, { button, stopPropagation() {}, preventDefault: () => kept++ });
  assert.deepEqual([taken, kept], [[["pointerdown", 1]], 1]);
});

test("an arrow key moves the rod and keeps the lab", () => {
  go(LAB);
  key("c");
  run(1);
  key("ArrowRight");
  run(2);
  assert.deepEqual([open(), divider().hidden], [true, false]);
  key("c");
  run(2);
});

test("a step, a link and the reset close the comparison", () => {
  for (const act of [() => go("#/thundering-herd/1"), () => key("l"), () => go(`${LAB}?at=breaker-opens&test=places&places=long-breaker`), () => find("lab", (at) => at.id === "reset").click()]) {
    go(LAB);
    key("c");
    run(1);
    assert.equal(open(), true);
    act();
    run(2);
    assert.deepEqual([open(), divider().hidden], [false, true]);
  }
});

const time = () => world.time();
const layers = () => history.state?.layers ?? 0;
const copied = () => {
  let url;
  Object.defineProperty(navigator, "clipboard", { value: { writeText: async (text) => (url = text) }, configurable: true });
  find("drawer", (at) => at.classes.has("copy")).children[0].click();
  return url.slice(url.indexOf("#"));
};

test("an address with a second setting opens the comparison in a pause at its moment", () => {
  for (const calm of [false, true]) {
    media.calm = calm;
    go("#/guard/1");
    go(LINK);
    const at = time();
    run(1.5);
    assert.deepEqual([open(), paused(), lead(), location.hash], [true, true, "Po lewej: Timeout 5 s. Po prawej: 3 s i breaker.", LINK]);
    assert.equal(time(), at);
    assert.equal(document.documentElement.classes.has("arrived"), true);
  }
});

test("the shapes of both sides stand in their last places before the rod looks for its own", () => {
  go("#/guard/1");
  go(LINK);
  run(0.02);
  const [left, right] = world.split.roots.map((root) => root.children.map(({ position }) => position.toArray()).filter(([x, , z]) => x || z));
  assert.deepEqual([left.length, right.length], [2, 3]);
  assert.ok([...left, ...right].every(([, y]) => y === 0));
});

test("an address of another lab closes the comparison with no trouble", () => {
  key("c");
  run(1);
  go("#/thundering-herd/lab?at=db-equal.3+0.4");
  run(1);
  assert.deepEqual([open(), paused()], [false, true]);
});

test("the comparison of an address stays at its moment, also when both totals are equal there", () => {
  go("#/guard/1");
  go(LINK.replace("service-late.4+0.2", "start+3"));
  const at = time();
  run(1.5);
  assert.deepEqual([open(), paused(), time()], [true, true, at]);
  assert.ok(at < 4);
});

test("an address with no moment, or with a moment that is gone, opens the comparison as the button does", () => {
  for (const more of ["", "&at=nobody-knows"]) {
    go("#/guard/1");
    go(`#/circuit-breaker/lab?test=places&places=long&compare=long-breaker${more}`);
    run(1.5);
    assert.deepEqual([open(), paused(), location.hash], [true, true, LAB]);
    assert.ok(time() > 1);
  }
});

test("an unknown, an equal and an impossible second setting open the first one alone", () => {
  for (const part of ["nothing", "long", "twelve"]) {
    go(LINK.replace("short-breaker", part));
    run(1);
    assert.deepEqual([open(), paused(), lead()], [false, true, "Timeout 5 s, serwis bez breakera"], part);
  }
});

test("the link of a moment names the second setting while the comparison is open", () => {
  go(LINK);
  run(1.5);
  assert.equal(copied(), LINK);
  setting("places", "short").click();
  run(0.5);
  assert.deepEqual([copied(), location.hash], [LINK.replace("short-breaker", "short"), LAB]);
  key("c");
  run(2);
  assert.equal(copied(), LINK.replace("&compare=short-breaker", ""));
});

test("a mark of a side keeps the address, and each change of the picture takes it away", () => {
  const press = (name) => divider().all().find((at) => at.classes.has("split-name") && at.classes.has(name)).click();
  go(LINK);
  run(1.5);
  press("a");
  assert.equal(location.hash, LINK);
  for (const act of [() => setting("places", "short").click(), () => key("."), () => key(" "), () => key("c"), () => key("Escape")]) {
    go("#/guard/1");
    go(LINK);
    run(1.5);
    assert.deepEqual([open(), location.hash], [true, LINK]);
    act();
    run(1.5);
    assert.equal(location.hash, LAB);
  }
});

test("another language keeps the comparison of an address and makes the address plain", (t) => {
  const speak = () => box("front").querySelector("header").all().find((at) => at.classes.has("front-lang")).click();
  t.after(speak);
  go("#/guard/1");
  go(LINK);
  run(1.5);
  speak();
  run(1.5);
  assert.deepEqual([document.documentElement.lang, open(), location.hash], ["en", true, LAB]);
});

test("Back closes the comparison of an address and leaves the plain address of the lab", () => {
  for (const act of [() => {}, () => key(".")]) {
    go("#/guard/1");
    go(LINK);
    run(1.5);
    act();
    run(1);
    assert.deepEqual([open(), layers()], [true, 1]);
    history.back();
    window.dispatchEvent({ type: "hashchange" });
    run(1.5);
    assert.deepEqual([open(), layers(), location.hash, lead()], [false, 0, LAB, "Timeout 5 s, serwis bez breakera"]);
    history.back();
    window.dispatchEvent({ type: "hashchange" });
    assert.equal(location.hash, "#/guard/1");
  }
});

test("a push of the text closes the comparison of an address and takes it out of the bar", () => {
  go(LINK);
  run(1.5);
  const finger = { pointerId: 1, pointerType: "touch", isPrimary: true, clientY: 300, timeStamp: 1, target: { closest: () => null } };
  const text = box("caption");
  text.setPointerCapture = () => {};
  text.send("pointerdown", { ...finger, clientX: 700 });
  assert.equal(open(), true);
  window.dispatchEvent({ ...finger, type: "pointermove", clientX: 600 });
  assert.deepEqual([open(), layers(), location.hash], [false, 0, LAB]);
});

test("equal totals at the result of the left side open the comparison at the later result", () => {
  const LATE = "#/thundering-herd/lab?test=cache&cache=places&compare=step";
  go(LATE);
  run(1.5);
  assert.deepEqual([open(), world.time().toFixed(2)], [true, "8.85"]);
});

test("a new address over the comparison of an address opens its own moment", () => {
  go(LINK);
  run(1.5);
  const next = "#/circuit-breaker/lab?test=pause&pause=twelve&at=start+2";
  go(next);
  run(1.5);
  assert.deepEqual([open(), location.hash, document.documentElement.classes.has("arrived")], [false, next, true]);
});
