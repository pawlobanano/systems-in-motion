import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { beforeEach, test } from "node:test";
import { watch } from "../web/back.js";
import { follow } from "../web/focus.js";
import { modal } from "../web/modal.js";

function target() {
  const added = [];
  return {
    added,
    addEventListener: (type, handler, capture) => added.push({ type, handler, capture }),
    fire(type, event = {}) {
      for (const entry of added) if (entry.type === type) entry.handler(event);
      return event;
    },
  };
}

function fake() {
  const dialog = Object.assign(target(), { open: false, dataset: { fit: "screen" }, style: {} });
  dialog.showModal = () => (dialog.open = true);
  dialog.close = () => {
    dialog.open = false;
    dialog.fire("close");
  };
  return dialog;
}

function event(fields = {}) {
  const e = { prevented: 0, stopped: 0, ...fields };
  e.preventDefault = () => e.prevented++;
  e.stopPropagation = () => e.stopped++;
  return e;
}

let log;

beforeEach(() => {
  log = [];
  globalThis.window = target();
  globalThis.document = { activeElement: control("opener"), querySelector: () => null };
});

const page = {};
follow({ addEventListener: (type, listener) => (page[type] = listener) });

function control(name, { isConnected = true } = {}) {
  return { isConnected, matches: () => true, focus: () => log.push(`focus ${name}`), blur: () => log.push("blur") };
}

function reach(node) {
  document.activeElement = node;
  page.focusin({ target: node });
}

function make({ box = null, ...options } = {}) {
  const dialog = fake();
  const at = { box };
  const frame = modal(dialog, { closed: () => log.push("closed"), ...options });
  frame.open(() => at.box);
  return { dialog, frame, at };
}

const BOX = { left: 16, top: 72, width: 360, height: 500 };

test("listeners: the dialog first, then resize and hashchange on window", () => {
  const { dialog } = make();
  assert.deepEqual(
    dialog.added.map(({ type, capture }) => [type, capture]),
    [
      ["keydown", undefined],
      ["mousedown", undefined],
      ["mouseup", undefined],
      ["click", undefined],
      ["contextmenu", undefined],
      ["close", undefined],
    ],
  );
  assert.deepEqual(
    window.added.map(({ type, capture }) => [type, capture]),
    [
      ["resize", undefined],
      ["hashchange", undefined],
    ],
  );
});

test("open(place) sets the inline box, removes data-fit and shows the dialog", () => {
  const { dialog } = make({ box: BOX });
  assert.equal("fit" in dialog.dataset, false);
  assert.deepEqual(dialog.style, { left: "16px", top: "72px", width: "360px", maxHeight: "500px" });
  assert.equal(dialog.open, true);
});

test("a place with no box sets the screen form and clears the box", () => {
  const { dialog, at } = make({ box: BOX });
  at.box = null;
  window.fire("resize");
  assert.equal(dialog.dataset.fit, "screen");
  assert.deepEqual(dialog.style, { left: "", top: "", width: "", maxHeight: "" });
});

test("a resize fits the open dialog again and keeps it open", () => {
  const { dialog, at } = make({ box: BOX });
  at.box = { ...BOX, height: 420 };
  window.fire("resize");
  assert.deepEqual([dialog.open, dialog.style.maxHeight], [true, "420px"]);
});

test("a resize leaves a closed dialog alone", () => {
  const { dialog, frame, at } = make({ box: BOX });
  frame.close();
  at.box = null;
  window.fire("resize");
  assert.equal(dialog.style.maxHeight, "500px");
});

test("hashchange closes", () => {
  const { dialog } = make();
  window.fire("hashchange");
  assert.equal(dialog.open, false);
});

test("Escape closes, prevents the default and stops propagation", () => {
  const { dialog } = make();
  const e = dialog.fire("keydown", event({ key: "Escape" }));
  assert.deepEqual([e.prevented, e.stopped, dialog.open], [1, 1, false]);
});

test("another key does nothing", () => {
  const { dialog } = make();
  const e = dialog.fire("keydown", event({ key: "Enter" }));
  assert.deepEqual([e.prevented, e.stopped, dialog.open], [0, 0, true]);
});

test("backdrop close needs press and release on the dialog", () => {
  const { dialog } = make();
  const inner = {};
  dialog.fire("mousedown", event({ target: inner }));
  dialog.fire("mouseup", event({ target: dialog }));
  dialog.fire("click", event({ target: dialog }));
  assert.equal(dialog.open, true);
  dialog.fire("mousedown", event({ target: dialog }));
  dialog.fire("mouseup", event({ target: inner }));
  dialog.fire("click", event({ target: dialog }));
  assert.equal(dialog.open, true);
  dialog.fire("mousedown", event({ target: dialog }));
  dialog.fire("mouseup", event({ target: dialog }));
  dialog.fire("click", event({ target: inner }));
  assert.equal(dialog.open, true);
  dialog.fire("click", event({ target: dialog }));
  assert.equal(dialog.open, false);
});

test("press gets the event of a press in the dialog", () => {
  const seen = [];
  const { dialog } = make({ press: (e) => seen.push(e.target) });
  dialog.fire("mousedown", event({ target: dialog }));
  assert.deepEqual(seen, [dialog]);
});

test("contextmenu is prevented only on the backdrop", () => {
  const { dialog } = make();
  assert.equal(dialog.fire("contextmenu", event({ target: {} })).prevented, 0);
  assert.equal(dialog.fire("contextmenu", event({ target: dialog })).prevented, 1);
});

test("close order: closing, blur, closed", () => {
  const { frame } = make({ closing: () => log.push("closing") });
  frame.close();
  assert.deepEqual(log, ["closing", "blur", "closed"]);
});

test("a control that the keyboard reached gets the focus back", () => {
  reach(control("pill"));
  make().frame.close();
  assert.deepEqual(log, ["focus pill", "closed"]);
});

test("when the control is gone, its spare gets the focus", () => {
  reach(control("pill", { isConnected: false }));
  make({ spare: () => control("chip") }).frame.close();
  make({ spare: () => null }).frame.close();
  make().frame.close();
  assert.deepEqual(log, ["focus chip", "closed", "closed", "closed"]);
});

test("close() on a closed dialog does nothing", () => {
  const { dialog, frame } = make();
  dialog.open = false;
  frame.close();
  assert.deepEqual(log, []);
});

test("opened and covers read the dialog", () => {
  const { dialog, frame, at } = make({ box: BOX });
  assert.deepEqual([frame.opened(), frame.covers()], [true, false]);
  at.box = null;
  window.fire("resize");
  assert.deepEqual([frame.opened(), frame.covers()], [true, true]);
  dialog.open = false;
  assert.deepEqual([frame.opened(), frame.covers()], [false, false]);
});

test("modal.js imports only the rules of back and of the focus", () => {
  const source = readFileSync(new URL("../web/modal.js", import.meta.url), "utf8");
  assert.deepEqual(source.match(/^\s*import\b.*$/gm), ['import { layer } from "./back.js";', 'import { wayBack } from "./focus.js";']);
});

test("the card and the grip can take the focus at the moment a dialog closes", () => {
  for (const [file, selector] of [["style.css", ".caption,\n.side"], ["compact.css", "#grip"]]) {
    const css = readFileSync(new URL(`../web/${file}`, import.meta.url), "utf8");
    assert.doesNotMatch(css.split(`\n${selector} {`)[1].split("}")[0], /visibility/);
  }
});

test("a close by the button takes the entry of the dialog out of the history, and back closes the dialog", (t) => {
  t.after(() => ["history", "addEventListener"].forEach((name) => delete globalThis[name]));
  const visits = [null];
  let hear;
  globalThis.addEventListener = (type, handler) => (hear = handler);
  globalThis.history = { get state() { return visits.at(-1); }, pushState: (state) => visits.push(state), replaceState: (state) => (visits[visits.length - 1] = state), back: () => (visits.pop(), hear()) };
  watch();
  const { dialog, frame } = make();
  assert.deepEqual([dialog.open, visits.length], [true, 2]);
  frame.close();
  assert.deepEqual([dialog.open, visits.length], [false, 1]);
  frame.open(() => null);
  history.back();
  assert.deepEqual([dialog.open, visits.length], [false, 1]);
});
