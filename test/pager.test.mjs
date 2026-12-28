import assert from "node:assert/strict";
import { test } from "node:test";
import { pager } from "../web/pager.js";
import { felt } from "./felt.mjs";

const WIDE = 400;
let now = 0;

function open({ places = { 1: "next", "-1": "past" }, able = () => true } = {}) {
  const heard = [];
  const frames = [];
  const listen = (node) => (type, run) => heard.push({ node, type, run });
  const page = () => ({ style: { transform: "" } });
  const names = new Set();
  const box = { children: [page()], clientWidth: WIDE, classList: { add: (name) => names.add(name), remove: (name) => names.delete(name) }, addEventListener: listen("box"), setPointerCapture() {} };
  const next = { children: [page()], hidden: true };
  Object.assign(globalThis, { window: { addEventListener() {} }, innerWidth: WIDE, addEventListener: listen("window"), requestAnimationFrame: (run) => frames.push(run), performance: { now: () => now } });
  const log = [];
  const pages = pager({
    box,
    next,
    able,
    beside: (way) => places[way] ?? null,
    claim: () => log.push("claim"),
    open: (place, nods) => log.push(nods ? `nod ${place}` : `open ${place}`),
    share: (part) => log.push(part),
    shut: (done) => log.push(done ? "done" : "undone"),
    turn: (place) => log.push(`turn ${place}`),
  });
  const fire = (node, type, x = 0, y = 0, more = {}) => {
    const event = { pointerId: 1, pointerType: "touch", isPrimary: true, clientX: x, clientY: y, timeStamp: now, preventDefault() {}, ...more };
    for (const each of heard.filter((one) => one.node === node && one.type === type)) each.run(event);
  };
  const drag = (from, to, { ms = 200, y = 0, lifts = true } = {}) => {
    fire("box", "pointerdown", from);
    for (let i = 1; i <= 10; i++) {
      now += ms / 10;
      fire("window", "pointermove", from + ((to - from) * i) / 10, (y * i) / 10);
    }
    if (lifts) fire("window", "pointerup", to, y);
  };
  const run = (most = Infinity) => {
    for (let i = 0; i < most && frames.length; i++) {
      now += 16;
      frames.shift()(now);
    }
  };
  return { pages, log, box, next, names, fire, drag, run, wait: (ms) => (now += ms), shown: () => [box, next].map(({ children }) => Number(children[0].style.transform.match(/-?[\d.]+/g)?.[1] ?? 0)), words: () => log.filter((each) => typeof each === "string") };
}

test("the page follows the finger 1:1, and the next one stands beside it", () => {
  const { drag, shown, log, next, names } = open();
  drag(300, 200, { lifts: false });
  assert.deepEqual(shown(), [-90, 310]);
  assert.equal(log.at(-1), 90 / WIDE);
  assert.deepEqual([next.hidden, names.has("turning")], [false, true]);
});

test("a long push turns the page once, and the landing ends it", () => {
  const { drag, run, words, pages, next } = open();
  drag(350, 80);
  run();
  assert.deepEqual(words(), ["claim", "open next", "turn next"]);
  assert.equal(pages.place(), "next");
  pages.end(true);
  assert.deepEqual([words().at(-1), pages.place(), next.hidden], ["done", undefined, true]);
});

test("a short slow push goes back and gives the scene back", () => {
  const { drag, run, words, shown, wait, fire } = open();
  drag(300, 220, { ms: 400, lifts: false });
  wait(200);
  fire("window", "pointerup", 220);
  run();
  assert.deepEqual(words(), ["claim", "open next", "undone"]);
  assert.deepEqual(shown(), [0, 0]);
});

test("a finger that crosses its start changes the way, and the first scene goes back first", () => {
  const { drag, words, fire } = open();
  drag(200, 150, { lifts: false });
  fire("window", "pointermove", 260);
  assert.deepEqual(words(), ["claim", "open next", "undone", "open past"]);
});

test("at the end of the course the text is a rubber and nothing turns", () => {
  const { drag, run, words, shown } = open({ places: {} });
  drag(60, 330, { lifts: false });
  assert.ok(shown()[0] > 0 && shown()[0] < WIDE / 3);
  run();
  assert.deepEqual(words(), ["claim"]);
});

test("a finger that goes along the text, a mouse, the edge of the screen and a busy panel turn nothing", () => {
  let free = true;
  const { drag, fire, log } = open({ able: () => free });
  drag(200, 210, { y: 120 });
  fire("box", "pointerdown", 200, 0, { pointerType: "mouse" });
  fire("window", "pointermove", 60, 0);
  drag(10, 200);
  free = false;
  drag(300, 100);
  assert.deepEqual(log, []);
});

test("an end from outside stops a push in the hand", () => {
  const { drag, fire, run, pages, words, shown } = open();
  drag(300, 100, { lifts: false });
  pages.end(false);
  fire("window", "pointermove", 50);
  fire("window", "pointerup", 50);
  run();
  assert.deepEqual([words().at(-1), ...shown()], ["undone", 0, 0]);
});

test("two fingers on a trackpad push the same pages", () => {
  const { fire, wait, run, words, log } = open();
  for (const deltaX of [8, 30, 40, 50, 50, 50, 40, 30, 20, 12, 8, 5, 3, 2, 1]) {
    fire("box", "wheel", 0, 0, { deltaX, deltaY: 0, deltaMode: 0 });
    wait(16);
  }
  assert.ok(log.some((part) => part > 0.3));
  run();
  assert.deepEqual(words(), ["claim", "open next", "turn next"]);
});

test("the text nods one time, opens no scene and claims nothing", () => {
  const { pages, run, words, next } = open();
  pages.nod();
  run();
  pages.nod();
  assert.deepEqual([words(), next.hidden], [["nod next"], true]);
});

test("a second quick flick lands the first page at once and turns the next one", () => {
  const { drag, run, words, pages, fire } = open();
  drag(330, 200, { ms: 70 });
  drag(330, 200, { ms: 70 });
  assert.deepEqual(words(), ["claim", "open next", "claim", "turn next"]);
  pages.end(true);
  run();
  assert.deepEqual(words().slice(4), ["done", "open next", "turn next"]);
  fire("window", "pointermove", 100);
});

test("a finger that still pulls when the first page lands holds the next one", () => {
  const { drag, run, words, pages, shown, fire } = open();
  drag(330, 200, { ms: 70 });
  drag(330, 200, { ms: 70, lifts: false });
  pages.end(true);
  run();
  fire("window", "pointermove", 150);
  assert.deepEqual(shown(), [-50, 350]);
  assert.equal(words().at(-1), "open next");
});

test("a finger that goes against a landing page takes it back", () => {
  const { drag, run, words } = open();
  drag(330, 200, { ms: 70 });
  drag(200, 330, { ms: 70 });
  run();
  assert.equal(words().at(-1), "undone");
});

test("a finger feels the line where a release turns the page, once, and not where no page is", (t) => {
  t.after(() => (felt.length = 0));
  const { fire, wait } = open({ places: { 1: "next" } });
  const at = (x) => {
    felt.length = 0;
    wait(400);
    fire("window", "pointermove", x);
    return felt.length;
  };
  fire("box", "pointerdown", 300);
  assert.deepEqual([280, 130, 112, 118, 112, 130, 105].map(at), [0, 0, 1, 0, 0, 0, 1]);
  assert.deepEqual([330, 390].map(at), [0, 0]);
});

test("a finger that holds the second of two quick pushes feels its line, however far the first page came", (t) => {
  t.after(() => (felt.length = 0));
  for (const frames of [0, 5]) {
    const { drag, run, pages, fire, wait } = open();
    drag(330, 200, { ms: 70 });
    run(frames);
    drag(330, 200, { ms: 70, lifts: false });
    pages.end(true);
    run();
    felt.length = 0;
    wait(400);
    fire("window", "pointermove", 20);
    assert.deepEqual(felt, [12], `${frames} frames`);
  }
});
