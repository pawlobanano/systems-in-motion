import assert from "node:assert/strict";
import { test } from "node:test";
import { box, go, key, media, replay, run } from "./page.mjs";
import { FRAME, LEFT, WIDE, at, clock, counter, film, frames, having, kept, loopOf, now, pause, played, preview, said, send, spot, tap, time, zone } from "./hand.mjs";

const LONG = loopOf("transactional-outbox", 4);
const { events, length } = LONG;
const xOf = (t) => LEFT + LONG.track.at(t) * WIDE;
const middle = (i) => LEFT + ((LONG.track.parts[i - 1].from + LONG.track.parts[i - 1].to) / 2) * WIDE;
const near = (a, b, d = 0.02) => assert.ok(Math.abs(a - b) < d, `${a} is not ${b}`);
const scene = () => played() * length;
const seen = (i) => events[i - 1].seen;

test("a press beside the handle has the time under the finger at once, and the scene arrives in a sixth of a second", () => {
  pause(4);
  const x = xOf(9);
  send("pointerdown", x);
  run(FRAME);
  near(spot(), x);
  near(time(), 9);
  assert.equal(zone.dataset.held, "touch");
  const way = film(0.3, scene);
  assert.ok(way[0] < 5 && way[10] > 8.8, String(way));
  assert.ok(way.every((place, i) => !i || place >= way[i - 1] - 1e-9));
  send("pointerup", x, { after: 900 });
  assert.equal(zone.dataset.held, undefined);
  run(1);
  near(time(), 9);
  assert.equal(box("pause").ariaLabel, "Wznów");
});

test("a tap on each part shows the picture of its event", () => {
  pause(4);
  for (const i of [9, 2, 17, ...events.map((_, i) => i + 1)]) {
    tap(middle(i));
    run(1);
    assert.deepEqual([now(), having("now")], [i, [i]]);
    assert.ok(time() >= seen(i) - 1e-3, `${i}: ${time()}`);
  }
});

test("a press on the handle moves nothing, and a pull goes px for px after the first 10 px, or 3 px of a mouse", () => {
  for (const [pointerType, off, slop] of [["touch", 12, 10], ["touch", -15, 10], ["mouse", 5, 3]]) {
    pause(4, 6);
    const from = spot();
    const x = from + off;
    send("pointerdown", x, { pointerType });
    assert.ok(frames(30).every((moving) => !moving));
    for (const far of [slop - 1, 1 - slop]) send("pointermove", x + far, { pointerType });
    run(FRAME);
    near(spot(), from);
    for (const far of [slop + 20, slop + 90, slop + 31, slop]) {
      send("pointermove", x + far, { pointerType });
      run(FRAME);
      near(spot(), from + far - slop);
    }
    send("pointerup", x + slop, { pointerType, after: 900 });
    run(1);
    near(spot(), from);
  }
});

test("a tap on the part beside the handle goes to its event", () => {
  pause(4);
  const i = LONG.track.parts.findIndex(({ from, to }) => (to - from) * WIDE < 14) + 1;
  assert.ok(i > 1 && i < events.length);
  tap(middle(i));
  run(1);
  const x = middle(i + 1);
  assert.ok(Math.abs(x - spot()) < 16);
  tap(x);
  run(1);
  assert.equal(now(), i + 1);
});

test("a pull stops at both ends, stands there with no frame, and comes back at the same place", () => {
  pause(4, 6);
  const x = middle(8);
  send("pointerdown", x);
  for (const [far, end, count] of [[900, length, 17], [-500, 0, 1]]) {
    send("pointermove", far, { y: -300 });
    run(0.5);
    assert.deepEqual([at(), now()], [end / length, count]);
    near(time(), end, 1e-3);
    assert.ok(frames(60).every((moving) => !moving));
    send("pointermove", xOf(9) + 10, { y: 700 });
    run(FRAME);
    near(time(), 9, 0.05);
  }
  send("pointerup", xOf(9) + 10);
  run(1);
  near(time(), 9, 0.05);
});

test("a finger beside the end of the track takes the handle that stands there", () => {
  pause(4);
  for (const [end, x, way] of [[1, LEFT + WIDE + 30, -1], [0, LEFT - 30, 1]]) {
    send("pointerdown", LEFT + end * WIDE);
    send("pointerup", LEFT + end * WIDE, { after: 900 });
    run(1);
    assert.equal(at(), end);
    send("pointerdown", x);
    send("pointermove", x + way * 60);
    run(FRAME);
    near(spot(), LEFT + end * WIDE + way * 50);
    send("pointerup", x + way * 60, { after: 900 });
  }
});

test("a rest of more than 0.4 s is no tap, and a pull after it stays where the finger leaves it", () => {
  pause(4, 6);
  const from = time();
  send("pointerdown", spot() + 12);
  run(1);
  send("pointerup", spot() + 12, { after: 500 });
  run(1);
  near(time(), from, 1e-3);
  send("pointerdown", xOf(3));
  send("pointermove", xOf(3) + 44, { after: 900 });
  send("pointerup", xOf(3) + 44);
  const places = film(1, at);
  assert.equal(new Set(places).size, 1);
  near(spot(), xOf(3) + 34);
});

test("a tap that glides stops under a finger that takes the handle", () => {
  pause(4);
  const [wide] = LONG.track.parts.toSorted((a, b) => b.to - b.from - a.to + a.from);
  tap(LEFT + wide.from * WIDE + 1);
  run(0.1);
  const caught = spot();
  send("pointerdown", caught + 4);
  run(1);
  near(spot(), caught);
  send("pointerup", caught + 4, { after: 900 });
});

test("the track takes each tap, so no near button gets it, and keeps each touch, so Safari opens no loupe", () => {
  assert.ok(zone.heard.click);
  let stopped = 0;
  zone.send("touchstart", { preventDefault: () => stopped++ });
  assert.equal(stopped, 1);
  pause(4);
  tap(middle(4), { id: 7 });
  assert.equal(kept.at(-1), 7);
});

test("a quick swipe up or down gives the old place back, a slow way up and a pull in an arc do not", () => {
  for (const y of [30, 110]) {
    pause(4, 6);
    const old = time();
    send("pointerdown", middle(14));
    send("pointermove", middle(14) + 2, { y });
    send("pointerup", middle(14) + 2, { y });
    run(1.5);
    near(time(), old, 1e-3);
    send("pointerdown", middle(14));
    send("pointermove", middle(14), { y });
    send("pointermove", middle(2) - 10, { y });
    send("pointerup", middle(2) - 10, { y });
    run(1);
    assert.equal(now(), 2);
  }
  send("pointerdown", middle(14));
  send("pointermove", middle(14), { y: 10, after: 400 });
  send("pointerup", middle(14), { y: 0 });
  run(1);
  assert.equal(now(), 14);
});

test("a pull that the browser stops gives the old place back, and its finger does nothing more", () => {
  for (const wait of [0, 0.5]) {
    pause(4, 6);
    const old = [time(), said()];
    send("pointerdown", middle(14));
    send("pointermove", middle(16));
    run(wait);
    send("pointercancel", 0);
    run(1.5);
    near(time(), old[0], 1e-3);
    send("pointermove", middle(3));
    run(FRAME);
    assert.equal(said(), old[1]);
  }
});

test("a second swipe up and a second stop by the browser on the way back give the first place back", () => {
  const stops = {
    swipe: () => (send("pointerdown", middle(14)), run(0.1), send("pointerup", middle(14), { y: 20 })),
    stop: () => (send("pointerdown", middle(14)), run(0.1), send("pointercancel", 0)),
  };
  for (const second of Object.values(stops))
    for (const seconds of [0, 0.1, 0.3]) {
      pause(4, 6);
      const old = time();
      stops.swipe();
      run(seconds);
      second();
      run(1.5);
      near(time(), old, 1e-3);
      preview(4);
      const still = scene();
      assert.ok(still > 5);
      stops.swipe();
      run(seconds);
      second();
      run(1.5);
      near(scene(), still, 1e-2);
      box("pause").click();
      run(1);
      near(scene(), 0.8, 0.05);
    }
});

test("play from a chosen time goes on from there, also after a swipe up", () => {
  preview(4);
  send("pointerdown", middle(9));
  send("pointerup", middle(9), { after: 400 });
  run(1);
  const old = scene();
  send("pointerdown", middle(14));
  send("pointerup", middle(14), { y: 20 });
  run(1.5);
  box("pause").click();
  run(1);
  near(scene(), old + 0.8, 0.05);
});

test("a finger that comes up in a lesson with no drawer does nothing", () => {
  for (const type of ["pointerup", "pointercancel"]) {
    pause(4);
    send("pointerdown", middle(9));
    run(FRAME);
    go("#/load-balancing/2");
    run(FRAME);
    send(type, middle(9));
    run(FRAME);
    pause(4);
    send("pointerdown", middle(5));
    go("#/load-balancing/2");
    send(type, middle(5));
    pause(4);
    tap(middle(3));
    run(1);
    assert.equal(now(), 3);
  }
});

test("a second finger does nothing", () => {
  pause(4);
  send("pointerdown", middle(5));
  send("pointerdown", middle(12), { id: 2 });
  send("pointermove", middle(14), { id: 2 });
  send("pointerup", middle(14), { id: 2 });
  run(1);
  assert.equal(now(), 5);
  send("pointermove", middle(9) + 10);
  send("pointerup", middle(9) + 10, { after: 900 });
  run(1);
  assert.equal(now(), 9);
});

test("play ends a pull, and its finger does nothing until its next press", () => {
  pause(4);
  send("pointerdown", middle(3));
  send("pointermove", middle(6));
  run(0.5);
  const old = scene();
  box("pause").click();
  run(1);
  near(scene(), old + 0.8, 0.05);
  assert.equal(zone.dataset.held, undefined);
  send("pointermove", middle(16));
  send("pointerup", middle(16));
  run(1);
  near(scene(), old + 1.6, 0.05);
});

test("a step button and a key in a pull win until the finger moves again", () => {
  pause(4);
  send("pointerdown", middle(5));
  run(0.5);
  box("drawer").children[2].click();
  run(1);
  assert.equal(now(), 6);
  key(".");
  run(1);
  assert.equal(now(), 7);
  send("pointermove", middle(9) + 10);
  run(FRAME);
  assert.equal(now(), 9);
  send("pointerup", middle(9) + 10, { after: 900 });
  run(1);
  assert.equal(now(), 9);
});

test("a new step, a replay and a choice in the lab take the time out of the hand", () => {
  for (const change of [() => go("#/transactional-outbox/3"), replay, () => go("#/transactional-outbox/lab")]) {
    pause(4);
    send("pointerdown", middle(5));
    send("pointermove", middle(9));
    run(0.5);
    change();
    run(0.5);
    const old = [now(), at()];
    send("pointermove", middle(1));
    send("pointermove", middle(17));
    run(FRAME);
    assert.equal(zone.dataset.held, undefined);
    assert.deepEqual([now(), at()], old);
    send("pointerup", middle(17));
    run(1);
    assert.deepEqual([now(), at()], old);
  }
});

test("a new drawing of the same step keeps the pull", () => {
  pause(4);
  send("pointerdown", middle(5));
  run(0.5);
  go(location.hash);
  run(FRAME);
  assert.deepEqual([now(), having("now"), zone.dataset.held], [5, [5], "touch"]);
  send("pointermove", middle(8) + 10);
  run(FRAME);
  assert.deepEqual([now(), having("now")], [8, [8]]);
  send("pointerup", middle(8) + 10);
  run(1);
});

test("a finger that rests draws no frame, and after the release none is left", () => {
  pause(4);
  send("pointerdown", middle(12));
  assert.ok(frames(3).every(Boolean));
  assert.ok(frames(60).slice(-30).every((moving) => !moving));
  send("pointermove", middle(12) + 40);
  assert.ok(frames(3).every(Boolean));
  send("pointerup", middle(12) + 40, { after: 900 });
  assert.ok(frames(60).slice(-30).every((moving) => !moving));
});

test("with reduced motion a press and a tap are cuts, and in a pull the scene stays with the finger", (t) => {
  t.after(() => (media.calm = false));
  pause(4);
  media.calm = true;
  send("pointerdown", middle(6));
  run(FRAME);
  near(scene(), time(), 1e-2);
  for (let i = 1; i <= 20; i++) {
    send("pointermove", middle(6) + 8 * i);
    run(FRAME);
    near(scene(), time(), 2e-2);
  }
  send("pointerup", middle(6) + 160);
  tap(middle(2));
  run(FRAME);
  const cut = [at(), scene()];
  assert.equal(now(), 2);
  run(1);
  assert.deepEqual([at(), scene()], cut);
});

test("a mouse pulls with its main button, and before the press it shows the name of the event under it", () => {
  pause(4);
  const mouse = (type, x, more) => send(type, x, { pointerType: "mouse", ...more });
  tap(middle(3));
  run(1);
  const third = said();
  tap(middle(8));
  run(1);
  const old = [now(), said(), at()];
  mouse("pointermove", middle(3));
  assert.deepEqual([now(), said(), having("near"), having("now"), at()], [3, third, [3], [8], old[2]]);
  assert.deepEqual(having("past"), [1, 2, 3, 4, 5, 6, 7]);
  assert.ok(counter.classes.has("hovered"));
  assert.ok(frames(10).every((moving) => !moving));
  mouse("pointerleave", 0);
  assert.deepEqual([now(), said(), having("near"), counter.classes.has("hovered")], [old[0], old[1], [], false]);
  mouse("pointermove", middle(3));
  mouse("pointerdown", middle(3), { button: 2 });
  run(FRAME);
  assert.equal(at(), old[2]);
  mouse("pointerdown", middle(3));
  assert.equal(counter.classes.has("hovered"), false);
  mouse("pointermove", middle(7) + 3);
  run(FRAME);
  assert.deepEqual([now(), having("near")], [7, []]);
  mouse("pointerup", middle(7) + 3);
  mouse("pointermove", middle(9));
  key(".");
  run(1);
  assert.deepEqual([now(), having("near")], [8, []]);
  send("pointermove", middle(2));
  assert.equal(now(), 8);
});

test("a press with Ctrl, which opens the menu of a Mac, moves nothing", () => {
  pause(4);
  const old = [now(), at()];
  send("pointerdown", middle(9), { pointerType: "mouse", ctrlKey: true });
  send("pointermove", middle(12), { pointerType: "mouse" });
  run(1);
  assert.deepEqual([at(), zone.dataset.held], [old[1], undefined]);
  send("pointerleave", 0);
  assert.equal(now(), old[0]);
  tap(middle(12));
  run(1);
  assert.equal(now(), 12);
});

test("a quick press of a mouse that moves down is no swipe", () => {
  pause(4);
  send("pointerdown", middle(9), { pointerType: "mouse" });
  send("pointerup", middle(9) + 1, { y: 84, pointerType: "mouse" });
  run(1);
  assert.equal(now(), 9);
});

test("the link is out of sight in a hand and in a glide of two fingers, and comes back after it", () => {
  pause(4);
  const busy = () => counter.classes.has("busy");
  assert.equal(busy(), false);
  send("pointerdown", middle(9));
  run(FRAME);
  assert.equal(busy(), true);
  send("pointerup", middle(9));
  run(FRAME);
  assert.equal(busy(), false);
  box("drawer").send("wheel", { deltaMode: 0, deltaX: -5, deltaY: 0, wheelDeltaX: 15, momentum: false, timeStamp: (clock.t += 500) });
  run(FRAME);
  assert.equal(busy(), true);
  run(1);
  assert.equal(busy(), false);
});

test("a finger feels the end of the track once, and again after a way back", async () => {
  const { felt } = await import("./felt.mjs");
  pause(4, 6);
  let t = 0;
  const old = performance.now;
  performance.now = () => (t += 400);
  const at = (x) => {
    felt.length = 0;
    send("pointermove", x);
    return felt.length;
  };
  send("pointerdown", middle(8));
  const found = [LEFT + 40, LEFT - 20, LEFT - 40, middle(8), LEFT - 20].map(at);
  send("pointerup", LEFT - 20);
  performance.now = old;
  run(2);
  assert.deepEqual(found, [0, 1, 0, 0, 1]);
});
