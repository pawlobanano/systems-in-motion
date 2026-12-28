import assert from "node:assert/strict";
import { test } from "node:test";

const { box, go, media, run } = await import("./page.mjs");
const { events } = await import("../web/events.js");
const { ruler } = await import("../web/ruler.js");
const { fingers, swipe } = await import("../web/swipe.js");

const FRAME = 1 / 60;
const HAND = [3, 6, 8, 11, 12, 14, 24, 29, 41, 49, 55, 72, 54, 79, 58].map((x, i) => ({ t: i * 8, x, momentum: false }));
const INERTIA = Array.from({ length: 70 }, (_, i) => ({ t: 136 + i * 16.7, x: Math.max(1, Math.round(150 * 0.94 ** i)), momentum: true }));
const SWIPE = [...HAND, ...INERTIA];
const WIDE = 480;
const loop = (length) => {
  const own = { length, events: events(Array.from({ length: 15 }, (_, i) => ({ t: ((i + 1) * length) / 16, kind: "orders" })), length) };
  return { ...own, track: ruler(own) };
};
const near = (a, b, d = 0.02) => assert.ok(Math.abs(a - b) < d, `${a} is not ${b}`);

const heard = (list, over = {}) => {
  const calls = [];
  const hear = fingers({ step: (way) => calls.push(way), scroll: (by, dt, glides) => calls.push({ by, dt, glides }) }, () => WIDE);
  for (const { t, x = 0, y = 0, momentum } of list) hear({ deltaMode: 0, deltaX: x, deltaY: y, wheelDeltaX: -3 * x, wheelDeltaY: -3 * y, timeStamp: t, momentum, preventDefault() {}, ...over });
  return calls;
};

function roll(length, list, { from = 0, hz = 60 } = {}) {
  const drive = swipe(loop(length));
  const calls = list.map(({ x, momentum }, i) => ({ t: list[i].t, by: x / WIDE, dt: Math.max(0.008, Math.min(0.04, (list[i].t - (list[i - 1]?.t ?? -40)) / 1000)), momentum }));
  const path = [from];
  for (let t = 0; t < 4000 && (calls.length || drive.moves()); t += 1000 / hz) {
    while (calls[0]?.t <= t) {
      const { by, dt, momentum } = calls.shift();
      drive.push(by, dt, momentum);
    }
    path.push(drive.step(1 / hz, path.at(-1)));
  }
  return { path, end: path.at(-1), rests: !drive.moves() };
}

test("a usual swipe goes over a third to two thirds of a tape of any length and never jumps", () => {
  for (const length of [8.2, 12, 18.6, 40]) {
    const { path, end, rests } = roll(length, SWIPE);
    assert.ok(end > length / 3 && end < (length * 2) / 3 + 1, `${end} of ${length}`);
    assert.ok(Math.max(...path.slice(1).map((at, i) => at - path[i])) < (0.7 * length) / 55);
    assert.ok(rests);
  }
});

test("a swipe has no frame that stands or goes back, with 60 and 120 frames a second, and both end near the same place", () => {
  const ends = [60, 120].map((hz) => {
    const { path, end } = roll(12, SWIPE, { hz });
    const steps = path.slice(1).map((at, i) => at - path[i]);
    assert.ok(steps.slice(1, steps.findLastIndex((step) => step > 1e-3)).every((step) => step > 0));
    return end;
  });
  near(...ends, 0.3);
});

test("the inertia lands on the picture of an event, and a slow hand stays where it stops", () => {
  for (const length of [8.2, 12, 20]) {
    const { end, rests } = roll(length, SWIPE);
    assert.ok(loop(length).events.some(({ seen }) => Math.abs(seen - end) < 0.005), `${end} of ${length}`);
    assert.ok(rests);
  }
  const slow = Array.from({ length: 40 }, (_, i) => ({ t: i * 16, x: 2.2, momentum: false }));
  const { end: rest } = roll(12, slow);
  assert.ok(rest > 0.95 && rest < 1.82, `${rest}`);
  assert.ok(loop(12).events.every(({ seen }) => Math.abs(seen - rest) > 0.02));
});

test("a swipe stops at both ends and stands there, and the way back starts at once", () => {
  for (const [way, from, end] of [[1, 9, 12], [-1, 3, 0]]) {
    const { path, rests } = roll(12, SWIPE.map((event) => ({ ...event, x: way * event.x })), { from });
    near(path.at(-1), end, 1e-9);
    assert.ok(path.every((at) => at >= 0 && at <= 12 + 1e-9));
    assert.ok(rests);
    const drive = swipe(loop(12));
    let at = end;
    for (let i = 0; i < 40; i++) {
      drive.push(way * 0.05, 0.016, false);
      at = drive.step(FRAME, at);
    }
    for (let i = 0; i < 30; i++) at = drive.step(FRAME, at);
    near(at, end, 1e-9);
    drive.push(way * -0.05, 0.016, false);
    assert.ok(Math.abs(drive.step(FRAME, at) - end) > 0.01);
  }
});

test("a slow hand moves the handle by nearly its own way, to the same side", () => {
  const { path } = roll(12, Array.from({ length: 60 }, (_, i) => ({ t: i * 16, x: 0.5, momentum: false })));
  const { track } = loop(12);
  const far = track.at(path.at(-1)) * WIDE;
  assert.ok(far > 27 && far < 30, `${far}`);
  const [{ by }] = heard([{ t: 0, x: -24, momentum: false }]);
  near(by, 24 / WIDE, 1e-9);
});

test("a gesture up or down does not move the tape, and a swipe that starts a little askew does", () => {
  assert.deepEqual(heard(SWIPE.map(({ t, x }) => ({ t, x: t < 100 ? -1 : 0, y: x, momentum: false }))), []);
  const askew = [{ t: 0, y: 1 }, { t: 8, y: 1 }, ...SWIPE.map((event) => ({ ...event, t: event.t + 16, y: 1 }))];
  assert.ok(heard(askew).length > SWIPE.length - 3);
});

test("one notch of a mouse wheel is one step, also with lines", () => {
  const notch = (t, way) => ({ t, y: way * 4.000244 });
  assert.deepEqual(heard([notch(0, 1), notch(300, 1)], { wheelDeltaY: -120 }), [1, 1]);
  assert.deepEqual(heard([notch(0, -1), notch(60, -1)], { deltaMode: 1 }), [-1, -1]);
});

test("a swipe whose first report is as large as a notch is a swipe", () => {
  assert.ok(heard([{ t: 0, x: 40 }, { t: 16, x: 120 }]).every(({ by }) => by < 0));
});

test("a browser with no flag of the inertia is read from sizes that only fall", () => {
  const calls = heard(SWIPE.map(({ t, x }) => ({ t, x })));
  assert.ok(calls.slice(0, HAND.length).every(({ glides }) => !glides));
  assert.ok(calls.slice(HAND.length + 6).every(({ glides }) => glides));
});

test("a pinch goes to the browser", () => {
  assert.deepEqual(heard([{ t: 0, x: 9 }], { ctrlKey: true, preventDefault: () => assert.fail() }), []);
});

let clock = 0;
const zone = box("drawer").children[1];
const [track] = zone.children;
const kept = {};
track.style.setProperty = (name, value) => (kept[name] = Number(value));
Object.assign(track, { clientWidth: 302, getBoundingClientRect: () => ({ left: 0, width: 302 }) });
zone.setPointerCapture = () => {};
const at = () => kept["--at"] * 11.4;
const wheel = (list) => {
  for (const { t, x, momentum } of list) box("drawer").send("wheel", { deltaMode: 0, deltaX: -x, deltaY: 0, wheelDeltaX: 3 * x, wheelDeltaY: 0, momentum, timeStamp: clock + t }), run(FRAME);
  clock += 5000;
};
const open = () => {
  go("#/load-balancing/1");
  go("#/transactional-outbox/1");
  run(3);
  if (box("pause").ariaLabel === "Pauza") box("pause").click();
  run(1);
};

for (const calm of [false, true]) {
  test(`two fingers roll the tape${calm ? " also with reduced motion" : ""}, and old inertia moves nothing after a step or a press`, () => {
    media.calm = calm;
    open();
    const from = at();
    wheel(HAND);
    assert.ok(at() > from + 0.5);
    box("drawer").children[2].click();
    run(1);
    const stepped = at();
    wheel(INERTIA);
    near(at(), stepped, 1e-6);
    box("drawer").children[0].click();
    box("drawer").children[0].click();
    run(1);
    wheel(HAND);
    zone.send("pointerdown", { pointerId: 1, clientX: 200, clientY: 9, button: 0, timeStamp: clock });
    run(1);
    const pressed = at();
    wheel(INERTIA.slice(0, 5));
    zone.send("pointerup", { pointerId: 1, clientX: 200, clientY: 9, button: 0, timeStamp: clock + 900 });
    wheel(INERTIA);
    near(at(), pressed, 1e-6);
    media.calm = false;
  });
}
