import assert from "node:assert/strict";
import { registerHooks } from "node:module";
import { test } from "node:test";

registerHooks({
  load: (url, context, next) => (url.endsWith("/web/drawer.js") ? { format: "module", source: "export const drawer = (parts) => globalThis.control(parts);", shortCircuit: true } : next(url, context)),
});

let hand;
let words;
let seen;
let loop;
let built = 0;
globalThis.control = (parts) => {
  ({ hand, words } = parts);
  return (now, view) => {
    [loop, seen] = [now, view];
    if (!view) built++;
  };
};
const { box, find, go, key, media, replay, run } = await import("./page.mjs");
const { Look } = await import("../web/look.js");
const { Sheet } = await import("../web/sheet.js");
const { Traffic } = await import("../web/traffic.js");
const { draw } = Look.prototype;
let drawn;
Look.prototype.draw = function (pose) {
  drawn = pose;
  return draw.call(this, pose);
};
const at = () => seen;
const kind = () => seen.event.kind;
const near = (a, b, d = 0.02) => assert.ok(Math.abs(a - b) < d, `${a} is not ${b}`);
const stat = (name) => Number(find("hud", (node) => node.id === `stat-${name}`).textContent);
const paused = () => box("pause").ariaLabel !== "Pauza";
const toggle = (stands) => {
  if (paused() !== stands) box("pause").click();
};
const open = (step) => {
  go("#/load-balancing/1");
  go(`#/transactional-outbox/${step}`);
  run(3);
  if (media.calm) return;
  replay();
};
const frames = (count) => Array.from({ length: count }, () => [...world.tickers].map((tick) => tick(1 / 60)).some(Boolean));
const drag = (t) => {
  toggle(true);
  hand.grip();
  hand.slide(t);
};
const part = () => loop.track.at(at().time);

test("a hand has the time in a pause, the release leaves the story there, and play goes on from there", () => {
  open(1);
  run(1);
  drag(8);
  run(1);
  near(at().time, 8);
  assert.equal(kind(), "lost");
  assert.equal(stat("lost"), 1);
  hand.drop();
  run(1);
  near(at().time, 8);
  assert.equal(paused(), true);
  toggle(false);
  run(1);
  near(at().time, 8.8, 0.05);
});

test("a move back over the crash takes back the totals and the broken shape", () => {
  drag(6.8);
  run(1);
  assert.equal(stat("lost"), 0);
  assert.equal(stat("orders"), 2);
  assert.equal(kind(), "orders");
  hand.drop();
});

test("a release before the scene arrives still goes to the place", () => {
  open(1);
  run(1);
  drag(8);
  hand.drop();
  run(1.5);
  near(at().time, 8);
  near(drawn.orders[0].age, 8);
});

test("a step stands on the last picture before the next event, and play goes on from there", () => {
  open(1);
  run(8.5);
  hand.step(1);
  run(1.2);
  assert.equal(kind(), "down");
  near(at().time, 7.35);
  assert.equal(paused(), true);
  run(1);
  near(at().time, 7.35);
  hand.step(-1);
  run(1.2);
  near(at().time, 6.95);
  hand.step(1);
  hand.step(1);
  run(1.2);
  assert.equal(kind(), "lost");
  box("pause").click();
  run(1);
  near(at().time, 9, 0.05);
});

test("a press on pause while a tap still glides stops the story at the goal", () => {
  open(1);
  hand.tap(8);
  run(0.1);
  box("pause").click();
  assert.equal(paused(), true);
  run(2);
  near(at().time, 8.2);
  box("pause").click();
});

test("a stand by a step ends with the step of the lesson", () => {
  hand.step(1);
  assert.equal(paused(), true);
  go("#/transactional-outbox/2");
  assert.equal(paused(), false);
});

test("the steps stop at both ends of the tape", () => {
  open(1);
  drag(8);
  hand.drop();
  for (const [way, end] of [[1, 11.4], [-1, 0]]) {
    for (let i = 0; i < 12; i++) hand.step(way);
    run(1.5);
    near(at().time, end);
    hand.step(way);
    assert.deepEqual(frames(3), [false, false, false]);
    near(at().time, end);
  }
});

test("a tap after an event goes to its picture, a tap before it stays before it, and a tap far from all goes to its place", () => {
  open(1);
  hand.step(1);
  const tap = (t) => {
    hand.tap(t);
    run(1.2);
    return at().time;
  };
  near(tap(7.1), 7.35);
  near(tap(6.95), 6.95);
  assert.equal(kind(), "orders");
  near(tap(9), 9);
});

test("each move of a resting hand draws the scene again", () => {
  open(1);
  box("pause").click();
  let asked = false;
  world.ask = () => (asked = true);
  hand.grip();
  for (const place of [6, 9]) {
    hand.slide(place);
    assert.equal(asked, true);
    run(1);
    near(at().time, place);
    asked = false;
  }
  hand.drop();
  world.ask = () => {};
  box("pause").click();
});

test("the keys of the page work on a range, but its arrows do not change the step", () => {
  open(1);
  const target = { matches: (query) => query.startsWith("input") && !query.includes(":not") };
  const press = (name) => window.document.send("keydown", { key: name, target });
  press(".");
  assert.equal(paused(), true);
  press("ArrowRight");
  assert.equal(location.hash, "#/transactional-outbox/1");
  press(" ");
  assert.equal(paused(), false);
});

test("a choice in the lab after a step opens its still picture", () => {
  open("lab");
  hand.step(1);
  run(1.2);
  find("lab", (node) => node.onclick && node.id !== "reset" && !node.disabled && node.title.startsWith("Jeden commit")).click();
  run(0.2);
  near(at().time, 8.6);
  assert.equal(paused(), true);
});

test("a new step of the lesson lets the hand go, and the old hand cannot move the new story", () => {
  open(1);
  hand.step(1);
  hand.grip();
  hand.slide(8);
  go("#/transactional-outbox/2");
  hand.slide(9);
  run(0.1);
  assert.equal(at().gripped, false);
  assert.ok(at().time < 0.2);
  hand.drop();
  run(3);
  assert.ok(at().time > 0.5 && at().time < 3);
});

test("a replay glides back to the start and then the story runs, in the middle of a move and in a pause too", () => {
  open(1);
  for (const held of [true, false]) {
    drag(8);
    run(0.5);
    if (!held) hand.drop();
    box("replay").click();
    const places = Array.from({ length: 90 }, () => (run(1 / 60), at().place));
    assert.ok(places[5] > 1 && places[5] < 8, String(places[5]));
    const start = places.findIndex((place) => place < 0.05);
    assert.ok(start > 0 && places.slice(0, start).every((place, i) => !i || place < places[i - 1]));
    assert.ok(places.at(-1) > 0 && places.at(-1) < 0.8, String(places.at(-1)));
    assert.deepEqual([paused(), at().gripped], [false, false]);
  }
});

test("a paused move draws until it arrives and then no more", () => {
  open(1);
  box("pause").click();
  run(3);
  hand.tap(9);
  const moves = Array.from({ length: 90 }, () => [...world.tickers].map((tick) => tick(1 / 60)).some(Boolean));
  assert.ok(moves[5] && !moves.at(-1));
  assert.ok(moves.lastIndexOf(true) < 60);
  near(at().time, 9);
  near(drawn.orders[0].age, 9);
  box("pause").click();
});

test("with reduced motion a step opens at its still picture, and play from there starts at zero", () => {
  media.calm = true;
  open(2);
  near(at().time, 8);
  assert.equal(at().stands, true);
  hand.grip();
  hand.drop();
  run(0.1);
  near(at().time, 8);
  box("pause").click();
  run(1);
  near(at().time, 0.8, 0.05);
});

test("with reduced motion a move is one frame, and play goes on from its place", () => {
  open(2);
  hand.tap(3);
  run(1 / 60);
  near(at().time, 3);
  near(drawn.orders[0].age, 3);
  assert.deepEqual([...world.tickers].map((tick) => tick(1 / 60)).some(Boolean), false);
  box("pause").click();
  run(1);
  near(at().time, 3.8, 0.05);
  media.calm = false;
});

test("a long tap shows the name of its goal at once, and a tap past the end goes to the end", () => {
  open(1);
  hand.tap(9);
  run(1 / 60);
  assert.equal(kind(), "lost");
  assert.equal(stat("lost"), 0);
  run(0.3);
  assert.equal(kind(), "lost");
  toggle(true);
  hand.tap(12 + 2.6);
  run(1.5);
  near(at().time, 11.4, 1e-6);
  assert.deepEqual([at().ends, kind()], [true, "back"]);
});

test("the totals do not roll while a hand or a glide moves the time, and they roll while the story runs", () => {
  const rolls = () => find("hud", (node) => node.id === "stat-orders").classes.has("tick");
  toggle(false);
  go("#/load-balancing/1");
  go("#/transactional-outbox/1");
  run(4);
  assert.deepEqual([stat("orders"), rolls()], [1, true]);
  hand.tap(8);
  run(1);
  assert.deepEqual([stat("orders"), rolls()], [2, false]);
});

test("a new drawing of the same step builds the tape again and keeps the place and the hand", () => {
  open(1);
  drag(8);
  run(1);
  const before = built;
  go(location.hash);
  assert.equal(built, before + 1);
  run(0.1);
  near(at().time, 8);
  assert.deepEqual([at().gripped, words().name], [true, "Czas na scenie"]);
  hand.drop();
});

test("a new step shows its place at once, before the next frame", () => {
  open(1);
  run(5);
  go("#/transactional-outbox/4");
  assert.deepEqual([at().time, kind()], [0, "start"]);
});

test("a slow run goes slower, a pause stays a pause, and the traffic keeps its speed", () => {
  open(1);
  box("pause").click();
  hand.speed(0.5);
  run(1 / 60);
  box("pause").click();
  const from = at().time;
  run(2);
  near(at().time - from, 0.8, 0.03);
  assert.equal(at().speed, 0.5);
  const { tick } = Traffic.prototype;
  let last = 0;
  Traffic.prototype.tick = function (dt) {
    last = dt;
    return tick.call(this, dt);
  };
  go("#/load-balancing/1");
  run(3);
  near(last, 1 / 60, 0.0005);
  Traffic.prototype.tick = tick;
  hand.speed(1);
});

test("the hand rests while the scene is lost", () => {
  open(1);
  const { domElement } = world.renderer;
  domElement.send("webglcontextlost");
  assert.equal(box("time").inert, true);
  world.renew = () => {};
  domElement.send("webglcontextrestored");
  assert.equal(box("time").inert, false);
});

test("the hand rests while the model note covers the scene or the text panel", (t) => {
  const { querySelector } = document;
  t.after(() => {
    delete box("frame").getBoundingClientRect;
    document.querySelector = querySelector;
  });
  const rect = (bottom, right = 404) => () => ({ left: 8, top: 60, right, bottom, width: right - 8, height: bottom - 60 });
  open(1);
  box("frame").getBoundingClientRect = rect(549);
  for (const [bottom, right, rests] of [[721, 404, true], [300, 404, false], [721, 300, true]]) {
    const card = { getBoundingClientRect: rect(bottom, right), classList: { contains: () => rests } };
    document.querySelector = (query) => (query.startsWith(".model.open") ? card : querySelector.call(document, query));
    find("model", (node) => node.classes.has("model-chip")).onclick();
    assert.equal(box("time").inert, rests);
  }
});

test("the text panel fits again when the time control comes and when it goes", (t) => {
  const seen = [];
  t.mock.method(Sheet.prototype, "fit", () => seen.push(box("time").hidden));
  go("#/load-balancing/1");
  assert.equal(seen.at(-1), true);
  go("#/transactional-outbox/1");
  assert.equal(seen.at(-1), false);
});

const roll = (step = 3, speed = 23) => {
  open(step);
  run(1);
  if (!paused()) box("pause").click();
  drag(2);
  run(0.2);
  hand.drop(speed);
  run(0.2);
};
const seenOf = (seconds) => Array.from({ length: Math.round(seconds * 60) }, () => (run(1 / 60), at().time));

test("the scene goes with the tape in a step and behind it in a pull", () => {
  open(3);
  run(1);
  box("pause").click();
  drag(4);
  hand.drop();
  run(1);
  hand.step(1);
  for (let i = 0; i < 30; i++) {
    run(1 / 60);
    near(at().place, drawn.orders[0].age, 1e-6);
  }
  run(1);
  drag(at().time + 3);
  run(1 / 60);
  assert.ok(at().place > drawn.orders[0].age + 1);
  run(0.3);
  near(at().place, drawn.orders[0].age);
  hand.drop();
});

test("the first step of a roll leaves out the time that the finger has gone since the last frame", () => {
  const first = (fresh) => {
    open(3);
    run(1);
    if (!paused()) box("pause").click();
    drag(4);
    hand.drop(23, fresh);
    run(1 / 60);
    return at().time - 4;
  };
  near(first(0), 23 / 60);
  near(first(8), (23 * 8.67) / 1000);
  near(first(30), 0);
});

test("play in the middle of a roll starts from the place in sight and ends the roll", () => {
  roll();
  const t = drawn.orders[0].age;
  box("pause").click();
  run(1);
  near(at().time, t + 0.8, 0.1);
  assert.equal(at().fast, false);
});

test("play ends a pull and a rest, the story goes on from the picture in sight, and the finger does nothing until its next press", () => {
  for (const pulls of [true, false]) {
    open(3);
    run(6);
    toggle(true);
    run(1 / 60);
    if (pulls) drag(4);
    else hand.grip();
    run(1);
    const { time } = at();
    toggle(false);
    run(1);
    assert.equal(at().gripped, false);
    near(at().time, time + 0.8, 0.05);
    hand.slide(9);
    run(1);
    near(at().time, time + 1.6, 0.05);
    hand.drop();
    toggle(true);
    assert.equal(hand.grip(), true);
    hand.drop();
  }
});

test("a step in the middle of a roll goes to the event beside the needle", () => {
  roll();
  const { time } = at();
  hand.step(1);
  run(1.5);
  assert.ok(at().time > time && at().time < time + 4);
  const stop = at().time;
  roll();
  hand.step(-1);
  run(1.5);
  assert.ok(at().time < stop);
});

test("a new step, a replay and a choice in the lab end a roll", () => {
  roll();
  go("#/transactional-outbox/2");
  const fresh = seenOf(1);
  assert.equal(fresh[0], fresh.at(-1));
  roll();
  box("replay").click();
  assert.ok(seenOf(1.4).every((time) => time < 0.8));
  roll("lab");
  find("lab", (node) => node.onclick && node.id !== "reset" && !node.disabled && node.title.startsWith("Jeden commit")).click();
  const after = seenOf(1);
  assert.equal(after[0], after.at(-1));
  box("pause").click();
});

test("a new drawing of the same step keeps the roll", () => {
  roll();
  go(location.hash);
  const places = seenOf(2);
  assert.ok(places.every((place, i) => !i || place >= places[i - 1]));
  assert.ok(places.at(-1) > 6);
  box("pause").click();
});

test("a roll draws until it ends and then no more, the scene ends at the needle, and a hand that rests draws nothing", () => {
  roll();
  assert.ok(frames(10).every(Boolean));
  run(2);
  assert.ok(frames(60).every((moving) => !moving));
  near(drawn.orders[0].age, at().time);
  hand.grip();
  assert.ok(frames(60).every((moving) => !moving));
  hand.drop();
  assert.ok(frames(60).every((moving) => !moving));
  box("pause").click();
});

test("the totals do not roll in a roll", () => {
  roll(1);
  run(2);
  assert.ok(stat("orders") > 1);
  assert.equal(find("hud", (node) => node.id === "stat-orders").classes.has("tick"), false);
  box("pause").click();
});

test("the traffic has no time control, and the keys do nothing there", () => {
  go("#/load-balancing/1");
  run(1);
  assert.equal(box("time").hidden, true);
  key(".");
  assert.equal(paused(), false);
  assert.equal(world.tickers.size, 3);
});

test("a pull stops at both ends and draws no more there, and the scene stands at the end too", () => {
  open(1);
  toggle(true);
  drag(5);
  for (const [to, end] of [[40, 11.4], [-40, 0]]) {
    hand.slide(to);
    run(0.5);
    near(at().time, end, 1e-6);
    near(drawn.orders[0]?.age ?? 0, end);
    assert.ok(frames(120).every((moving) => !moving));
  }
  hand.drop();
  run(1);
  assert.ok(frames(60).every((moving) => !moving));
  near(at().time, 0, 1e-6);
  assert.equal(paused(), true);
});

test("a step and a tap in a fast roll never take the scene the other way", () => {
  const moves = { step: (way) => hand.step(way), tap: (way) => (hand.grip(), hand.tap(at().time + way * 20), hand.drop()) };
  for (const move of Object.values(moves))
    for (const [way, from] of [[1, 3], [-1, 8]]) {
      open(1);
      run(from / 0.8);
      toggle(true);
      hand.grip();
      hand.drop(way * 38);
      run(0.1);
      move(way);
      const ages = Array.from({ length: 60 }, () => (run(1 / 60), drawn.orders[0]?.age ?? 0));
      assert.ok(ages.every((age, i) => !i || way * (age - ages[i - 1]) > -0.05), String(ages.map((age) => age.toFixed(2))));
    }
});

test("a tap in a quick slide keeps the handle inside the story, and the ring makes no jump", (t) => {
  const ring = [];
  t.mock.method(box("pause").style, "setProperty", (_, part) => ring.push(Number(part)));
  for (const [to, end] of [[0, 0], [11.4, 11.4]]) {
    open(1);
    run(7);
    toggle(true);
    hand.grip();
    hand.slide(to);
    run(1 / 60);
    hand.tap(end);
    ring.length = 0;
    const places = Array.from({ length: 60 }, () => (run(1 / 60), at().place));
    assert.ok(places.every((place) => place >= 0 && place <= 11.4), String(places));
    assert.ok(ring.every((part, j) => !j || Math.abs(part - ring[j - 1]) < 0.5), String(ring));
    hand.drop();
  }
});

test("each move stops at the ends of the story, and play goes on from the start only", () => {
  const moves = {
    pull: (way) => drag(at().time + way * 20),
    swipe: (way) => (hand.grip(), hand.drop(way * 38)),
    scroll: (way) => Array.from({ length: 60 }, () => hand.scroll(way * 0.5, 0.016, false)),
    tap: (way) => hand.tap(at().time + way * 20),
  };
  for (const [name, move] of Object.entries(moves))
    for (const [way, from, end] of [[1, 8, 11.4], [-1, 4, 0]]) {
      open(1);
      run(from);
      toggle(true);
      move(way);
      const places = Array.from({ length: 180 }, () => (run(1 / 60), at().time));
      near(places.at(-1), end, 1e-6);
      assert.ok(places.every((place) => place >= 0 && place <= 11.4), `${name} ${way}`);
      if (name === "pull") hand.drop();
      assert.equal(box("pause").ariaLabel, way > 0 ? "Od nowa: Obejrzyj jeszcze raz" : "Wznów");
      if (way > 0) continue;
      toggle(false);
      run(1);
      near(at().time, 0.8, 0.05);
    }
});

test("two fingers move the handle by a little less than their own way, stop at the ends and come back from them at once", () => {
  open(1);
  run(5);
  toggle(true);
  run(1 / 60);
  const from = part();
  for (let i = 0; i < 10; i++) hand.scroll(0.002, 0.04, false);
  run(0.3);
  assert.ok(part() > from + 0.018 && part() <= from + 0.02);
  for (const [way, end] of [[1, 11.4], [-1, 0]]) {
    for (let i = 0; i < 100; i++) hand.scroll(way * 0.2, 0.016, false);
    run(1);
    near(at().time, end, 1e-6);
    hand.scroll(-way * 0.1, 0.04, false);
    run(1 / 60);
    assert.ok((end - at().time) * way > 0.1);
    run(1);
  }
  assert.equal(paused(), true);
  assert.ok(frames(60).slice(-10).every((moving) => !moving));
});

test("two fingers after a step go on from the needle and not from the goal of the step", () => {
  open(4);
  run(3);
  toggle(true);
  hand.step(1);
  hand.step(1);
  hand.step(1);
  run(3 / 60);
  const { place } = at();
  hand.scroll(0.005, 0.016, false);
  run(1 / 60);
  assert.ok(at().place > place && at().place < place + 0.1, `${place} ${at().place}`);
});

test("a fast swipe with two fingers changes the name at most three times a second, but a red event comes at once", () => {
  open(4);
  toggle(true);
  hand.tap(0);
  run(1);
  const names = [];
  for (let i = 0; i < 60; i++) {
    hand.scroll(0.1, 0.016, false);
    run(1 / 60);
    if (at().event !== names.at(-1)) names.push(at().event);
  }
  assert.ok(names.filter(({ harm }) => !harm).length <= 4, String(names.length));
});

test("a fast roll names the crash at once and keeps its name", () => {
  open(1);
  run(5);
  toggle(true);
  hand.grip();
  hand.drop(18);
  const views = Array.from({ length: 60 }, () => (run(1 / 60), at()));
  const crash = views.findIndex(({ place }) => place >= 7);
  assert.ok(crash > 0 && views[crash - 1].event.kind !== "down");
  assert.ok(views.slice(crash, crash + 19).every(({ event }) => event.kind === "down"));
});

test("two fingers do nothing while a finger is on the tape, and they take the time from a roll", () => {
  open(3);
  toggle(true);
  drag(4);
  hand.scroll(0.3, 0.04, false);
  run(1);
  near(at().time, 4);
  hand.drop(23);
  run(0.1);
  const { time } = at();
  hand.scroll(-0.1, 0.04, false);
  run(1);
  assert.ok(at().time < time - 0.2 && at().time > time - 1);
});

test("with reduced motion a swipe and two fingers are smooth, and a tap and a step are cuts", (t) => {
  t.after(() => (media.calm = false));
  media.calm = true;
  const views = (move, count) => {
    open(3);
    hand.tap(2);
    run(0.5);
    move();
    return Array.from({ length: count }, () => (run(1 / 60), [at().place, drawn.orders[0].age]));
  };
  const rolled = views(() => (hand.grip(), hand.drop(23)), 40);
  rolled.forEach(([place, scene]) => near(place, scene, 1e-6));
  const steps = rolled.slice(1).map(([place], i) => place - rolled[i][0]);
  assert.ok(steps.every((step) => step > 0 && step < 0.4), String(steps));
  const [[from]] = views(() => {}, 1);
  for (let i = 1, last = from; i <= 10; i++, last = at().place) {
    hand.scroll(0.008, 0.016, false);
    run(1 / 60);
    assert.ok(at().place > last && at().place < last + 0.1);
    near(drawn.orders[0].age, at().place, 1e-6);
  }
  for (const move of [() => hand.tap(9), () => hand.step(1)]) {
    const places = views(move, 30).map(([place]) => place);
    assert.ok(places[0] > from + 0.5);
    assert.equal(new Set(places).size, 1);
  }
});
