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
let shift = 0;
let room = TALL;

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
    const top = Number(sunk) + shift + HIGH - TALL + ROW * (row?.parent.children.indexOf(row) ?? 0);
    const left = this.names.has("course-tile") ? TILE * this.parent.children.indexOf(this) : 0;
    return { top, bottom: top + (row ? ROW : room), left, width: TILE };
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
const { VERSION } = await import("../web/version.js");

let here = { lab: false, lesson: lessons[1], index: 1 };
const gone = [];
const offered = () => {
  const offer = { shown: null, heard: [], pressed: [], read: () => offer.shown, follow: (run) => offer.heard.push(run), press: (leave) => offer.pressed.push(leave) };
  return offer;
};
const offer = { version: offered(), invitation: offered() };
const tell = ({ heard }) => heard.forEach((run) => run());
const read = ({ id, steps }) => steps.map((_, i) => id === here.lesson.id && i === 0);
const sheet = course({ read: () => ({ lang: "pl", ui: UI.pl, here, read, tie: (text) => text }), go: (place) => gone.push(href(place)), allow: () => true, calm: () => false, changed() {}, offer });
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
  assert.ok(card.all().find(({ textContent }) => textContent === `wersja ${VERSION}`).href.endsWith(`/blob/main/CHANGELOG.md#v${VERSION.replaceAll(".", "")}`));
});

test("a new version stands in its own row above the foot, the installation in the foot, and each one goes away with its offer", () => {
  sheet.open();
  const [row] = dialog.all("offer-row");
  const [link] = dialog.all("offer-link");
  assert.equal(card.children.indexOf(row), card.children.length - 2);
  assert.ok(card.children.at(-1).contains(link));
  for (const [node, own] of [[row, offer.version], [link, offer.invitation]]) {
    const [, name, line] = node.children;
    const now = (shown) => {
      own.shown = shown;
      tell(own);
      return [node.hidden, name.textContent, line.textContent];
    };
    assert.equal(node.hidden, true);
    assert.deepEqual(now({ glyph: "install", name: "one", line: "two" }), [false, "one", "two"]);
    assert.deepEqual([row, link].map(({ hidden }) => hidden), [node !== row, node !== link]);
    node.focus();
    assert.equal(now(null)[0], true);
    assert.equal(document.activeElement, card);
  }
});

test("the hint opens the sheet at the link of the installation, and at the present step when the link is gone", () => {
  const [link] = dialog.all("offer-link");
  offer.invitation.shown = { glyph: "install", name: "one", line: "two" };
  sheet.open("install");
  assert.equal(document.activeElement, link);
  assert.ok(link.names.has("sought"));
  for (const { type, run } of link.inside) if (type === "blur") run();
  assert.ok(!link.names.has("sought"));
  sheet.close();
  offer.invitation.shown = null;
  sheet.open("install");
  assert.equal(document.activeElement.ariaCurrent, "step");
});

const grow = (tall, shown) => {
  card.offsetHeight = tall;
  offer.version.shown = shown;
  tell(offer.version);
};

test("the sheet takes its new height when the row comes or goes while it is open", () => {
  const shown = { glyph: "renew", name: "one", line: "two" };
  sheet.open();
  grow(TALL + 60, shown);
  settle();
  assert.match(card.style.transform, /, 0px,/);
  assert.equal(sheet.covers(), true);
  grow(TALL, null);
  assert.equal(sheet.covers(), true);
  assert.match(card.style.transform, /, 0px,/);
  dialog.children[0].inside[0].run();
  grow(TALL + 60, shown);
  settle();
  assert.equal(sheet.opened(), false);
  grow(TALL, null);
});

test("a finger that roams over the lessons keeps its place when the row comes", () => {
  sheet.pull({ pointerId: 1, clientX: 40, clientY: 780, timeStamp: now });
  move([40, 780], [40, 420], 20);
  move([40, 420], [150, 420]);
  settle();
  shift = -ROW;
  grow(TALL + 60, { glyph: "renew", name: "one", line: "two" });
  move([150, 420], [151, 420], 1);
  fire("pointerup", 151, 420);
  assert.deepEqual(gone, [`#/${lessons[2].id}/3`]);
  shift = 0;
  grow(TALL, null);
});

test("a press on the update row closes the sheet first, and then the new version loads", () => {
  sheet.open();
  settle();
  dialog.all("offer-row")[0].onclick();
  const log = [];
  offer.version.pressed.pop()(() => log.push(dialog.open));
  assert.deepEqual(log, []);
  settle();
  assert.deepEqual(log, [false]);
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
  sheet.open("astray");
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

test("the sheet opens with the present step in the middle of the list, and at the top when no step is the present one", () => {
  const opened = (own) => {
    const before = here;
    here = own;
    rows.scrollTop = 0;
    sheet.open();
    settle();
    sheet.close();
    here = before;
    return rows.scrollTop;
  };
  const middle = (i) => ROW * i + ROW / 2 - TALL / 2;
  assert.deepEqual([3, 4].map((i) => opened({ lab: false, lesson: lessons[i], index: 0 })), [middle(3), middle(4)]);
  assert.equal(opened({ ...here, front: "start" }), 0);
  rows.scrollTop = 0;
});

test("a pull down on the grip closes the sheet also when the list is scrolled, and on the list it does not", () => {
  const pull = (find) => {
    sheet.open();
    settle();
    Object.assign(rows, { scrollHeight: 600, clientHeight: 480, scrollTop: 60 });
    const event = { pointerId: 1, pointerType: "touch", isPrimary: true, button: 0, clientX: 200, clientY: 320, timeStamp: now, target: find() };
    for (const { type, run } of card.inside) if (type === "pointerdown") run(event);
    let kept = false;
    for (const { type, run } of card.inside) if (type === "touchmove") run({ cancelable: true, touches: [{ clientY: 330 }], preventDefault: () => (kept = true) });
    move([200, 320], [200, 760]);
    fire("pointerup", 200, 760);
    settle();
    Object.assign(rows, { scrollHeight: 0, clientHeight: 0, scrollTop: 0 });
    return [kept, sheet.opened()];
  };
  assert.deepEqual(pull(() => card), [true, false]);
  assert.deepEqual(pull(() => dialog.all("course-line")[0]), [false, true]);
});

test("a finger over the foot chooses no lesson that the foot hides", () => {
  const ends = () => {
    sheet.pull({ pointerId: 1, clientX: 40, clientY: 780, timeStamp: now });
    move([40, 780], [40, 420], 20);
    move([40, 420], [150, 420]);
    move([150, 420], [150, 700]);
    fire("pointerup", 150, 700);
    return gone.splice(0);
  };
  assert.deepEqual(ends(), [`#/${lessons[4].id}/3`]);
  sheet.close();
  settle();
  room = 4 * ROW;
  assert.deepEqual(ends(), []);
  room = TALL;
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

test("a screen reader hears what the press on the link in the foot did, and nothing else", () => {
  sheet.open();
  const heard = () => dialog.all("voice").map(({ textContent }) => textContent).filter(Boolean);
  const { invitation } = offer;
  invitation.shown = { glyph: "link", name: "one", line: "" };
  tell(invitation);
  assert.deepEqual(heard(), []);
  invitation.shown = { glyph: "check", name: "two", line: "", told: true };
  tell(invitation);
  assert.deepEqual(heard(), ["two"]);
  invitation.shown = null;
  tell(invitation);
});
