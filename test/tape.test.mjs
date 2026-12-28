import assert from "node:assert/strict";
import { test } from "node:test";
import { box, find, go, key, media, run } from "./page.mjs";
import { FRAME, LEFT, WIDE, at, clock, counter, film, frames, handle, having, loopOf, now, parts, pause, played, range, row, said, spot, tap, time, track, zone } from "./hand.mjs";

const near = (a, b, d = 0.02) => assert.ok(Math.abs(a - b) < d, `${a} is not ${b}`);
const place = ({ style }) => Object.fromEntries([...style.matchAll(/(left|width): ([\d.]+)%/g)].map(([, name, value]) => [name, Number(value) / 100]));
const states = () => row.children.filter(({ classes }) => !classes.has("part")).map((node) => ({ name: [...node.classes].join(" "), ...place(node) }));
const xOf = (loop, t) => LEFT + loop.track.at(t) * WIDE;

test("the track is one story: a part for each event with its place, and a line while a shape is down", () => {
  pause(1, 2);
  const loop = loopOf("transactional-outbox", 1);
  assert.equal(parts().length, 8);
  parts().forEach((node, i) => {
    const { from, to } = loop.track.parts[i];
    near(place(node).left, from, 1e-4);
    near(place(node).width, to - from, 1e-4);
  });
  assert.deepEqual(having("harm"), loop.events.flatMap(({ harm }, i) => (harm ? [i + 1] : [])));
  const [down, ...more] = states();
  assert.deepEqual([down.name, more.length], ["down", 0]);
  near(down.left, loop.track.at(7), 1e-4);
  near(down.left + down.width, loop.track.at(10.5), 1e-3);
  assert.equal(row.children.at(-1), parts().at(-1));
});

test("the line is grey, and not red, while the carrier is slow", () => {
  go("#/circuit-breaker/lab");
  run(3);
  find("lab", ({ title }) => title?.startsWith("Zwłoka przewoźnika")).click();
  run(3);
  if (box("pause").ariaLabel !== "Wznów") box("pause").click();
  run(FRAME);
  assert.deepEqual([...new Set(states().map(({ name }) => name))], ["slow"]);
});

test("the handle stands at the time, the parts behind it are past, and at the end all of them are", () => {
  pause(1, 2);
  const loop = loopOf("transactional-outbox", 1);
  for (const t of [3, 8.4, 10]) {
    tap(xOf(loop, t));
    run(1.5);
    near(at(), loop.track.at(time()), 1e-4);
    assert.deepEqual([having("now"), having("past")], [[now()], Array.from({ length: now() - 1 }, (_, i) => i + 1)]);
  }
  tap(LEFT + WIDE);
  run(1.5);
  assert.deepEqual([at(), now(), having("now"), having("past").length], [1, 8, [], 8]);
  assert.equal(box("pause").ariaLabel, "Od nowa: Obejrzyj jeszcze raz");
});

test("on a long way back the parts follow the handle and not its goal, and the link is out of sight", () => {
  pause(1, 2);
  const loop = loopOf("transactional-outbox", 1);
  tap(LEFT + WIDE);
  run(1.5);
  const hides = () => counter.classes.has("busy");
  assert.equal(hides(), false);
  box("pause").click();
  const lit = film(0.4, () => {
    assert.deepEqual([said(), now(), hides()], ["początek", 1, true]);
    assert.deepEqual([having("now"), having("past").length], [[loop.track.under(at()).i + 1], loop.track.under(at()).i]);
    return having("now")[0];
  });
  assert.deepEqual([lit[0], lit.at(-1)], [8, 1]);
  assert.ok(new Set(lit).size > 4);
  run(1);
  box("pause").click();
  run(FRAME);
  assert.equal(hides(), false);
});

test("while the story runs only the ring moves", () => {
  pause(1, 2);
  const old = [said(), at()];
  const t = time();
  box("pause").click();
  run(4);
  assert.deepEqual([said(), at()], old);
  near(played(), (t + 3.2) / 11.4);
});

test("the ring goes with the picture and not ahead to the goal", () => {
  pause(1, 1);
  const from = played();
  tap(xOf(loopOf("transactional-outbox", 1), 6));
  run(FRAME);
  near(played(), from);
  run(1.5);
  near(played(), time() / 11.4, 0.002);
});

test("a pause before the story starts shows its start", () => {
  pause(1, 2);
  box("pause").click();
  go("#/transactional-outbox/2");
  run(0.2);
  box("pause").click();
  run(FRAME);
  assert.equal(said(), "początek");
});

test("the pause button takes the focus of the slider when the story runs", () => {
  pause(1, 2);
  let focused = 0;
  box("pause").focus = () => focused++;
  document.activeElement = range;
  run(FRAME);
  assert.equal(focused, 0);
  key(" ");
  run(FRAME);
  assert.equal(focused, 1);
  document.activeElement = null;
});

test("the keys and a screen reader go from event to event on the range", () => {
  pause(1, 2.5);
  const press = (key) => {
    let stopped = false;
    range.send("keydown", { key, preventDefault: () => (stopped = true) });
    run(1.5);
    return [stopped, said()];
  };
  assert.deepEqual(press("ArrowRight"), [true, "wiadomość 1 w brokerze"]);
  assert.deepEqual(press("ArrowLeft"), [true, "zamówienie 1 w bazie"]);
  assert.deepEqual(press("ArrowUp"), [true, "wiadomość 1 w brokerze"]);
  assert.deepEqual(press("ArrowDown"), [true, "zamówienie 1 w bazie"]);
  assert.deepEqual(press("End"), [true, "serwis zamówień znów działa"]);
  assert.deepEqual(press("Home"), [true, "początek"]);
  assert.deepEqual(press("Tab"), [false, "początek"]);
  assert.deepEqual([range.ariaLabel, range.ariaValueText, Number(range.value)], ["Czas na scenie", "początek, 1 z 8", 0]);
  range.value = "1";
  range.send("input");
  run(1.5);
  assert.equal(said(), "zamówienie 1 w bazie");
  range.value = "0.5";
  range.send("input");
  run(1.5);
  assert.equal(said(), "początek");
});

test("the picture of the track, the number and the name are hidden from a screen reader, and the link is not", () => {
  pause(4);
  const [number, name, link] = counter.children;
  assert.deepEqual([row, handle, number, name].map(({ ariaHidden }) => ariaHidden), ["true", "true", "true", "true"]);
  assert.deepEqual([counter, link, track, zone].map(({ ariaHidden }) => ariaHidden), [undefined, undefined, undefined, undefined]);
  assert.ok([zone, track, ...row.children].every(({ tabIndex }) => tabIndex === undefined));
  tap(LEFT + WIDE / 2);
  run(1);
  assert.equal(range.ariaValueText.replaceAll("\u00a0", " "), `${said()}, ${now()} z 17`);
});

test("the button to an end is pale while the time stands at that end", () => {
  const [back, , next] = box("drawer").children;
  const pale = () => [back, next].map(({ ariaDisabled }) => ariaDisabled === "true");
  pause(3, 4);
  assert.deepEqual(pale(), [false, false]);
  for (const [x, sides] of [[LEFT + WIDE, [false, true]], [LEFT, [true, false]]]) {
    tap(x);
    run(1.5);
    assert.deepEqual(pale(), sides);
  }
});

const wheel = (deltaX, deltaY = 0, more = {}) => {
  let stopped = false;
  box("drawer").send("wheel", { deltaMode: 0, deltaX, deltaY, wheelDeltaX: -3 * deltaX, wheelDeltaY: -3 * deltaY, momentum: false, timeStamp: (clock.t += 16), ...more, preventDefault: () => (stopped = true) });
  run(FRAME);
  return stopped;
};

test("the handle goes with two fingers, stops at the ends and comes back from them at once", () => {
  pause(1, 6);
  const from = spot();
  for (let i = 0; i < 20; i++) wheel(-1, 0);
  run(0.3);
  assert.ok(spot() > from + 14 && spot() <= from + 20, `${spot() - from}`);
  for (const [x, end] of [[-120, 1], [120, 0]]) {
    for (let i = 0; i < 120; i++) wheel(x);
    run(1);
    near(at(), end, 1e-4);
    wheel(-x);
    assert.ok(Math.abs(at() - end) > 0.005);
  }
  assert.equal(box("pause").ariaLabel, "Wznów");
});

test("two fingers up or down and a pinch move nothing, and the pinch stays with the browser", () => {
  pause(1, 6);
  const old = at();
  clock.t += 200;
  wheel(3, 40);
  wheel(0, -40);
  assert.equal(wheel(40, 0, { ctrlKey: true }), false);
  run(0.5);
  assert.equal(at(), old);
});

test("two fingers do nothing while a finger holds the track, and a press stops their move", () => {
  pause(1, 6);
  const loop = loopOf("transactional-outbox", 1);
  zone.send("pointerdown", { pointerId: 1, pointerType: "touch", clientX: xOf(loop, 3), clientY: 70, button: 0, timeStamp: (clock.t += 16) });
  run(0.5);
  for (let i = 0; i < 20; i++) wheel(-30);
  near(time(), 3);
  zone.send("pointerup", { pointerId: 1, pointerType: "touch", clientX: xOf(loop, 3), clientY: 70, timeStamp: (clock.t += 900) });
  run(1);
  near(time(), 3);
});

test("with reduced motion two fingers are as smooth as without it, and the buttons cut", (t) => {
  t.after(() => (media.calm = false));
  const [full, calm] = [false, true].map((on) => {
    media.calm = false;
    pause(4, 2);
    media.calm = on;
    clock.t += 500;
    return [40, 20, 10, 5].map((x) => (wheel(-x), at()));
  });
  assert.equal(new Set(calm).size, 4);
  calm.forEach((place, i) => near(place, full[i], 1e-4));
  key(",");
  run(FRAME);
  const cut = at();
  assert.ok(film(1, at).every((place) => place === cut));
});

test("in a fast move the slider says nothing, the name changes at most three times a second, and both end right", () => {
  pause(5, 1);
  const names = [];
  const values = new Set();
  for (let i = 0; i < 60; i++) {
    wheel(-60);
    names.push(said());
    if (i > 5 && i < 40) values.add(range.ariaValueText);
  }
  const changes = names.flatMap((name, i) => (i && name !== names[i - 1] ? [i] : []));
  assert.ok(changes.length > 1);
  assert.ok(changes.length <= 6, String(changes));
  assert.equal(values.size, 1);
  run(2);
  assert.ok(range.ariaValueText.replaceAll("\u00a0", " ").startsWith(`${said()}, `));
  assert.ok(frames(60).every((moving) => !moving));
});
