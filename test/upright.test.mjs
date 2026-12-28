import assert from "node:assert/strict";
import { afterEach, beforeEach, mock, test } from "node:test";
import { upright } from "../web/upright.js";

let turned;
let log;

beforeEach(() => {
  turned = false;
  log = [];
  globalThis.innerWidth = 412;
  globalThis.innerHeight = 919;
  globalThis.getComputedStyle = () => ({ getPropertyValue: (name) => (name === "--turned" && turned ? " 1" : "") });
  globalThis.document = { createElement: () => ({ className: "", innerHTML: "" }) };
  mock.timers.enable({ apis: ["setTimeout"] });
});

afterEach(() => mock.timers.reset());

function fake() {
  const handlers = {};
  const parts = { h2: { textContent: "" }, p: { textContent: "" } };
  const dialog = {
    open: false,
    parts,
    first: [],
    firstElementChild: { prepend: (node) => dialog.first.push(node) },
    querySelector: (selector) => parts[selector],
    getBoundingClientRect: () => ({}),
    addEventListener: (type, handler) => (handlers[type] = handler),
    fire: (type, event = {}) => handlers[type](event),
    showModal() {
      dialog.open = true;
      log.push("showModal");
    },
    close() {
      dialog.open = false;
      log.push("close");
    },
  };
  return dialog;
}

function make({ allow = () => true } = {}) {
  const dialog = fake();
  const reports = [];
  const turn = upright(dialog, {
    allow: () => {
      log.push("allow");
      return allow();
    },
    words: () => ({ title: "Turn your phone upright", text: "The scene needs the height." }),
    opened: () => log.push("opened"),
    ready: (done, moved) => {
      log.push(moved ? "ready moved" : "ready");
      reports.push(done);
    },
    closed: () => log.push("closed"),
  });
  return { dialog, turn, reports };
}

function sideways(turn) {
  turned = true;
  [globalThis.innerWidth, globalThis.innerHeight] = [919, 412];
  turn.check();
}

function upAgain(turn, height = 919) {
  turned = false;
  [globalThis.innerWidth, globalThis.innerHeight] = [412, height];
  return turn.check();
}

test("the card starts with the turn icon", () => {
  const { dialog } = make();
  assert.equal(dialog.first.length, 1);
  assert.equal(dialog.first[0].className, "icon");
  assert.match(dialog.first[0].innerHTML, /class="turn"/);
});

test("upright, check does nothing and returns false", () => {
  const { dialog, turn } = make();
  assert.equal(turn.check(), false);
  assert.equal(dialog.open, false);
  assert.deepEqual(log, []);
});

test("turned, check asks the stack, fills the words, opens the modal, then reports it", () => {
  const { dialog, turn } = make();
  turned = true;
  assert.equal(turn.check(), true);
  assert.deepEqual(log, ["allow", "showModal", "opened"]);
  assert.equal(dialog.parts.h2.textContent, "Turn your phone upright");
  assert.equal(dialog.parts.p.textContent, "The scene needs the height.");
  assert.equal(turn.opened(), true);
  assert.equal(turn.covers(), true);
});

test("turned, a second check keeps the open message", () => {
  const { turn } = make();
  turned = true;
  turn.check();
  log.length = 0;
  assert.equal(turn.check(), true);
  assert.deepEqual(log, []);
});

test("a refusal of the stack keeps the message closed", () => {
  const { turn } = make({ allow: () => false });
  turned = true;
  assert.equal(turn.check(), true);
  assert.deepEqual(log, ["allow"]);
  assert.equal(turn.opened(), false);
});

test("upright again, the message stays open and stops covering until the page is ready", () => {
  const { dialog, turn } = make();
  sideways(turn);
  log.length = 0;
  assert.equal(upAgain(turn), true);
  assert.equal(turn.opened(), true);
  assert.equal(turn.covers(), false);
  mock.timers.tick(249);
  assert.deepEqual(log, []);
  assert.equal(dialog.open, true);
});

test("after a rest at the size from before the turn, ready runs once, and its report closes the message", () => {
  const { dialog, turn, reports } = make();
  sideways(turn);
  log.length = 0;
  upAgain(turn);
  mock.timers.tick(250);
  assert.deepEqual(log, ["ready"]);
  reports[0]();
  assert.deepEqual(log, ["ready", "close"]);
  dialog.fire("close");
  assert.deepEqual(log, ["ready", "close", "closed"]);
  assert.equal(turn.opened(), false);
});

test("a resize during the rest starts the rest again", () => {
  const { turn } = make();
  sideways(turn);
  log.length = 0;
  upAgain(turn);
  mock.timers.tick(100);
  upAgain(turn);
  mock.timers.tick(249);
  assert.deepEqual(log, []);
  mock.timers.tick(1);
  assert.deepEqual(log, ["ready"]);
});

test("a size other than the one from before the turn waits for the next resize", () => {
  const { turn } = make();
  sideways(turn);
  log.length = 0;
  upAgain(turn, 863);
  mock.timers.tick(300);
  assert.deepEqual(log, []);
  upAgain(turn, 919);
  mock.timers.tick(99);
  assert.deepEqual(log, []);
});

test("the limit prepares the page and closes the message when no rest comes", () => {
  const { dialog, turn } = make();
  sideways(turn);
  log.length = 0;
  upAgain(turn, 863);
  mock.timers.tick(400);
  assert.deepEqual(log, ["ready moved", "close"]);
  assert.equal(dialog.open, false);
});

test("the limit closes the message when ready never reports", () => {
  const { turn } = make();
  sideways(turn);
  log.length = 0;
  upAgain(turn);
  mock.timers.tick(400);
  assert.deepEqual(log, ["ready", "close"]);
  assert.equal(turn.opened(), false);
});

test("a report after the limit closes nothing more", () => {
  const { turn, reports } = make();
  sideways(turn);
  upAgain(turn);
  mock.timers.tick(400);
  log.length = 0;
  reports[0]();
  assert.deepEqual(log, []);
});

test("a turn during the return keeps the message open, covers again and ends the return", () => {
  const { dialog, turn, reports } = make();
  sideways(turn);
  upAgain(turn);
  mock.timers.tick(250);
  log.length = 0;
  sideways(turn);
  assert.deepEqual(log, ["opened"]);
  assert.equal(turn.covers(), true);
  reports[0]();
  mock.timers.tick(1000);
  assert.deepEqual(log, ["opened"]);
  assert.equal(dialog.open, true);
});

test("a report of an older preparation does not close the message", () => {
  const { dialog, turn, reports } = make();
  sideways(turn);
  upAgain(turn);
  mock.timers.tick(250);
  sideways(turn);
  upAgain(turn);
  mock.timers.tick(250);
  log.length = 0;
  reports[0]();
  assert.equal(dialog.open, true);
  reports[1]();
  assert.deepEqual(log, ["close"]);
});

test("a page loaded in landscape reports a moved size on the first return", () => {
  turned = true;
  [globalThis.innerWidth, globalThis.innerHeight] = [919, 412];
  const { turn } = make();
  turn.check();
  log.length = 0;
  upAgain(turn);
  mock.timers.tick(400);
  assert.deepEqual(log, ["ready moved", "close"]);
});

test("Escape does not close the message", () => {
  const { dialog } = make();
  let prevented = 0;
  dialog.fire("cancel", { preventDefault: () => prevented++ });
  assert.equal(prevented, 1);
});

test("a close by the browser while turned opens the message again and reports nothing", () => {
  const { dialog, turn } = make();
  turned = true;
  turn.check();
  log.length = 0;
  dialog.open = false;
  dialog.fire("close");
  assert.deepEqual(log, ["showModal"]);
  assert.equal(turn.opened(), true);
});

test("a close by the browser during the return ends it and reports closed", () => {
  const { dialog, turn } = make();
  sideways(turn);
  upAgain(turn);
  log.length = 0;
  dialog.open = false;
  dialog.fire("close");
  mock.timers.tick(1000);
  assert.deepEqual(log, ["closed"]);
});
