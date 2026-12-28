import assert from "node:assert/strict";
import { test } from "node:test";
import { leaf } from "../web/leaf.js";

const WIDE = 400;
const [HERE, NEXT] = ["guard", "circuit-breaker"].map((id) => ({ lesson: { id }, step: { scene: {} } }));

function held(homes = () => false) {
  const heard = {};
  const frames = [];
  const hear = (type, run) => (heard[type] ??= []).push(run);
  const node = () => ({ dataset: {}, style: {}, children: [], clientWidth: WIDE, classList: { add() {}, remove() {}, toggle() {}, contains: () => false }, addEventListener: hear, setPointerCapture() {} });
  const root = { style: { setProperty() {}, removeProperty() {} } };
  Object.assign(globalThis, {
    document: { documentElement: root, getElementById: node },
    window: { addEventListener() {} },
    innerWidth: WIDE,
    addEventListener: hear,
    requestAnimationFrame: (run) => frames.push(run),
    cancelAnimationFrame() {},
  });
  const seen = { page: [], scene: [] };
  const scene = { passage: { set() {} }, open: (_, { frame }) => frame(), focus: ({ reset }) => (seen.reset = reset), close() {} };
  const next = node();
  const pages = leaf({
    box: node(),
    next,
    read: () => HERE,
    write: () => NEXT,
    rests: () => false,
    able: () => true,
    beside: () => NEXT,
    lands: () => 300,
    claim() {},
    turn() {},
    diorama: () => scene,
    widest() {},
    homes,
    colours: { page: ({ id }) => seen.page.push(id), scene: ({ id }) => seen.scene.push(id) },
    hud() {},
    space: { frame: () => true, hidden: () => false },
    sheet: () => ({ height: 300, size: 300, ahead: () => 300, lean() {}, stand() {} }),
    said: () => [[], []],
  });
  const fire = (type, clientX) => heard[type].forEach((run) => run({ pointerId: 1, pointerType: "touch", isPrimary: true, clientX, clientY: 0, timeStamp: 0, preventDefault() {} }));
  fire("pointerdown", 350);
  const drag = (x) => {
    fire("pointermove", x);
    while (frames.length) frames.shift()(0);
  };
  return { drag, seen, next, pages };
}

test("a swipe gives the colour of the next lesson to its text and to the scene at once, and to the page past the middle", () => {
  const { drag, seen, next } = held();
  drag(300);
  drag(280);
  assert.deepEqual([next.dataset.lesson, seen.scene, new Set(seen.page)], [NEXT.lesson.id, [NEXT.lesson.id], new Set([HERE.lesson.id])]);
  drag(100);
  assert.equal(seen.page.at(-1), NEXT.lesson.id);
  drag(300);
  assert.equal(seen.page.at(-1), HERE.lesson.id);
});

test("a swipe that ends with no turn gives the page its own colour back", () => {
  const { drag, seen, pages } = held();
  drag(300);
  drag(100);
  pages.end(false);
  assert.equal(seen.page.at(-1), HERE.lesson.id);
});

test("a swipe turns the camera home with the finger only when the next page asks for it", () => {
  for (const home of [true, false]) {
    const asked = [];
    const { drag, seen } = held((place) => (asked.push(place), home));
    drag(300);
    drag(280);
    assert.deepEqual([seen.reset, asked], [home, [NEXT]]);
  }
});
