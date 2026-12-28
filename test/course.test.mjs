import assert from "node:assert/strict";
import { beforeEach, test } from "node:test";
import { lessons } from "./lessons.mjs";
import { href } from "../web/place.js";
import { UI } from "../web/words.js";

const TALL = 500;
const HIGH = 800;
const ROW = 90;
const TILE = 60;

const heard = [];
const frames = [];
let now = 0;
let sized;

class Node {
  constructor() {
    Object.assign(this, { children: [], names: new Set(), dataset: {}, inside: [], textContent: "", offsetHeight: TALL, scrollHeight: 0, clientHeight: 0, scrollTop: 0 });
    this.style = { setProperty: (name, value) => (this.style[name] = value) };
    this.classList = { add: (name) => this.names.add(name), remove: (name) => this.names.delete(name), toggle: (name, on) => (on ? this.names.add(name) : this.names.delete(name)) };
  }

  set className(names) {
    this.names = new Set(names.split(" "));
  }

  append(...more) {
    this.children.push(...more);
    for (const child of more) if (child instanceof Node) child.parent = this;
  }

  replaceChildren(...more) {
    this.children = [];
    this.append(...more);
  }

  addEventListener(type, run) {
    this.inside.push({ type, run });
  }

  setPointerCapture() {}

  setAttribute(name, value) {
    this[name] = value;
  }

  focus() {
    document.activeElement = this;
  }

  blur() {
    document.activeElement = null;
  }

  matches() {
    return false;
  }

  all(name) {
    return this.children.filter((child) => child instanceof Node).flatMap((child) => [...(!name || child.names.has(name) ? [child] : []), ...child.all(name)]);
  }

  contains(other) {
    return other === this || this.all().includes(other);
  }

  closest(name) {
    return this.names.has(name.slice(1)) ? this : (this.parent?.closest(name) ?? null);
  }

  querySelector() {
    return this.all().find((node) => node.ariaCurrent === "step");
  }

  getBoundingClientRect() {
    const row = this.closest(".course-row");
    const [, sunk = 0] = card.style.transform?.match(/, (.*?)px/) ?? [];
    const top = Number(sunk) + HIGH - TALL + ROW * (row?.parent.children.indexOf(row) ?? 0);
    const left = this.names.has("course-tile") ? TILE * this.parent.children.indexOf(this) : 0;
    return { top, bottom: top + ROW, left, width: TILE };
  }

  showModal() {
    this.open = true;
  }

  close() {
    this.open = false;
    for (const { type, run } of this.inside) if (type === "close") run({});
  }
}

Object.assign(globalThis, {
  window: globalThis,
  innerHeight: HIGH,
  document: { body: new Node(), createElement: () => new Node(), activeElement: null },
  addEventListener: (type, run) => heard.push({ type, run }),
  matchMedia: () => ({ matches: false }),
  getComputedStyle: () => ({ paddingTop: "0px", paddingBottom: "10px" }),
  ResizeObserver: class {
    constructor(run) {
      sized = run;
    }

    observe() {}
  },
  requestAnimationFrame: (run) => frames.push(run),
  performance: { now: () => now },
});

const { course } = await import("../web/course.js");

let here = { lab: false, lesson: lessons[1], index: 1 };
const gone = [];
const read = ({ id, steps }) => steps.map((_, i) => id === here.lesson.id && i === 0);
const sheet = course({ read: () => ({ lang: "pl", ui: UI.pl, here, read, tie: (text) => text }), go: (place) => gone.push(href(place)), allow: () => true, calm: () => false, changed() {} });
const dialog = document.body.children[0];
const [, card] = dialog.children;
const [, astray, rows] = card.children;
const tiles = () => dialog.all("course-tile");
const lines = () => dialog.all("course-line").map(({ textContent }) => textContent);

function fire(type, x, y, target) {
  now += 16;
  const event = { type, pointerId: 1, pointerType: "touch", isPrimary: true, button: 0, clientX: x, clientY: y, timeStamp: now, target, preventDefault() {}, stopImmediatePropagation() {} };
  for (const each of target ? target.inside : heard) if (each.type === type) each.run(event);
}

const move = (from, to, steps = 10) => {
  for (let i = 1; i <= steps; i++) fire("pointermove", from[0] + ((to[0] - from[0]) * i) / steps, from[1] + ((to[1] - from[1]) * i) / steps);
};

const settle = () => {
  while (frames.length) {
    now += 16;
    frames.shift()(now);
  }
};

beforeEach(() => {
  sheet.close();
  settle();
  gone.length = 0;
});

test("the sheet has each step and each lab, the present step, the read steps and the author", () => {
  sheet.open();
  assert.equal(tiles().length, lessons.reduce((sum, { steps }) => sum + steps.length + 1, 0));
  assert.deepEqual(tiles().filter(({ ariaCurrent }) => ariaCurrent === "step"), [document.activeElement]);
  const marked = tiles().filter(({ names }) => names.has("read"));
  assert.equal(marked.length, 1);
  assert.match(marked[0].ariaLabel, /przeczytany$/);
  assert.deepEqual(dialog.all("course-row").map(({ dataset }) => dataset.lesson), lessons.map(({ id }) => id));
  assert.equal(card.all().find(({ textContent }) => textContent === "Paweł Banach").href, "https://pawlobanano.github.io");
});

test("on the first page of the course no lesson is the present one", () => {
  const own = here;
  here = { ...own, front: "start" };
  sheet.open();
  here = own;
  assert.equal(tiles().some(({ ariaCurrent }) => ariaCurrent), false);
  assert.ok(lines().every((line, i) => line === lessons[i].trouble.pl));
});

test("the sheet says that an address is not in the course, and only after such an address", () => {
  sheet.open(true);
  assert.equal(astray.textContent, UI.pl.outline.astray);
  assert.equal(dialog["aria-describedby"], astray.id);
  sheet.close();
  sheet.open();
  assert.equal(astray.textContent, "");
});

test("a pull of the bar brings the sheet with the finger, and a long pull leaves it open", () => {
  sheet.pull({ pointerId: 1, clientX: 200, clientY: 780, timeStamp: now });
  assert.equal(sheet.opened(), true);
  move([200, 780], [200, 500]);
  assert.match(card.style.transform, /, 200px,/);
  assert.equal(sheet.covers(), false);
  fire("pointerup", 200, 500);
  settle();
  assert.equal(sheet.covers(), true);
});

test("a short pull goes back down, and nothing is chosen", () => {
  sheet.pull({ pointerId: 1, clientX: 200, clientY: 780, timeStamp: now });
  move([200, 780], [200, 730], 6);
  now += 200;
  fire("pointerup", 200, 730);
  settle();
  assert.deepEqual([sheet.opened(), gone], [false, []]);
});

test("the finger that pulled the bar turns aside and chooses a step in one move", () => {
  sheet.pull({ pointerId: 1, clientX: 40, clientY: 780, timeStamp: now });
  move([40, 780], [40, 420], 20);
  move([40, 420], [150, 420]);
  settle();
  assert.equal(lines()[1], UI.pl.outline.step(3, lessons[1].steps[2].title.pl));
  fire("pointerup", 150, 420);
  assert.deepEqual(gone, [`#/${lessons[1].id}/3`]);
});

test("a finger that slides over the tiles of a lesson takes the last one", () => {
  sheet.open();
  settle();
  const [first] = tiles();
  fire("pointerdown", 20, 340, card);
  fire("pointerup", 20, 340);
  assert.deepEqual(gone, []);
  const event = { pointerId: 1, pointerType: "touch", isPrimary: true, button: 0, clientX: 20, clientY: 340, timeStamp: now, target: first };
  for (const { type, run } of card.inside) if (type === "pointerdown") run(event);
  move([20, 340], [210, 344]);
  fire("pointerup", 210, 344);
  assert.deepEqual(gone, [`#/${lessons[0].id}/lab`]);
});

test("the list shows at its lower edge that more lessons are below", () => {
  const more = () => rows.names.has("more-down");
  Object.assign(rows, { scrollHeight: 600, clientHeight: 480, scrollTop: 0 });
  sized();
  assert.equal(more(), true);
  rows.scrollTop = 110;
  for (const { type, run } of rows.inside) if (type === "scroll") run({});
  assert.equal(more(), false);
  Object.assign(rows, { scrollHeight: 480, scrollTop: 0 });
  sized();
  assert.equal(more(), false);
  Object.assign(rows, { scrollHeight: 0, clientHeight: 0 });
});

test("the title of a lesson opens the first step that nobody read", () => {
  for (const [i, step] of [[1, 2], [3, 1]]) {
    sheet.open();
    settle();
    dialog.all("course-head")[i].onclick();
    settle();
    assert.equal(gone.at(-1), `#/${lessons[i].id}/${step}`);
  }
});

test("the arrow keys move between the tiles, and Escape closes the sheet", () => {
  sheet.open();
  settle();
  const at = () => tiles().indexOf(document.activeElement);
  const press = (key) => {
    for (const { type, run } of dialog.inside) if (type === "keydown") run({ key, preventDefault() {}, stopPropagation() {}, stopImmediatePropagation() {} });
  };
  const from = at();
  press("ArrowRight");
  assert.equal(at(), from + 1);
  press("ArrowUp");
  assert.equal(document.activeElement.parent.parent, dialog.all("course-row")[0]);
  press("Escape");
  settle();
  assert.equal(sheet.opened(), false);
});

test("the summary of a lesson fits the two lines of the list in both languages", () => {
  for (const { id, summary } of lessons) for (const lang of ["pl", "en"]) assert.ok(summary[lang].length > 0 && summary[lang].length <= 110, `${id} ${lang}`);
});

test("the line on what breaks fits one row of a phone in both languages", () => {
  for (const { id, trouble } of lessons) for (const lang of ["pl", "en"]) assert.ok(trouble[lang].length > 0 && trouble[lang].length <= 44, `${id} ${lang}`);
});
