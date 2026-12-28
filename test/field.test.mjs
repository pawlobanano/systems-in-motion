import assert from "node:assert/strict";
import { test } from "node:test";
import { covers, field, grown } from "../web/field.js";

const rect = (left, top, right, bottom) => ({ left, top, right, bottom });
const view = rect(8, 112, 404, 549);

test("the field grows out of the chip", () => {
  assert.equal(grown(rect(16, 120, 52, 156), rect(8, 60, 404, 541)), "inset(60px 352px 385px 8px round 16px)");
});

test("the field covers the scene when no more than its margin shows", () => {
  assert.equal(covers(rect(8, 60, 404, 541), view), true);
  assert.equal(covers(rect(8, 60, 404, 540), view), false);
  assert.equal(covers(rect(8, 60, 528, 700), rect(8, 112, 892, 549)), false);
});

function sized(t, calm = false) {
  const classes = new Set();
  const moves = [];
  const text = { clientHeight: 400, scrollHeight: 400 };
  globalThis.matchMedia = () => ({ matches: calm });
  t.after(() => delete globalThis.matchMedia);
  const card = {
    classList: { remove: (name) => classes.delete(name), toggle: (name, on) => (on ? classes.add(name) : classes.delete(name)) },
    querySelector: () => text,
    get offsetHeight() {
      return classes.has("tall") ? 660 : 45 + text.scrollHeight;
    },
    animate(frames) {
      const move = { frames, playState: "running", cancel: () => (move.playState = "idle") };
      moves.push(move);
      return move;
    },
  };
  return { classes, moves, text, own: field(null, card) };
}

test("a note that does not fit above the text panel goes down to the bottom bar", (t) => {
  const { classes, text, own } = sized(t);
  for (const [height, tall] of [[400, false], [401, true], [400, false]]) {
    text.scrollHeight = height;
    own.fit();
    assert.equal(classes.has("tall"), tall);
  }
});

test("the field goes from height to height in one motion and keeps its form until the end", (t) => {
  const { classes, moves, text, own } = sized(t);
  own.turn(() => (text.scrollHeight = 900));
  assert.deepEqual(moves[0].frames, { height: ["445px", "660px"], maxHeight: ["445px", "660px"] });
  text.scrollHeight = 300;
  own.fit();
  assert.equal(classes.has("tall"), true);
  own.turn(() => {});
  assert.equal(moves[0].playState, "idle");
  assert.deepEqual(moves[1].frames.height, ["660px", "345px"]);
});

test("with reduced motion, or with the same height, the field does not move", (t) => {
  const { moves, text, own } = sized(t, true);
  own.turn(() => (text.scrollHeight = 900));
  assert.equal(moves.length, 0);
  globalThis.matchMedia = () => ({ matches: false });
  own.turn(() => (text.scrollHeight = 1000));
  assert.equal(moves.length, 0);
});

test("the back button of the phone closes the field, and a closed field gives the button back", (t) => {
  const watchers = [];
  globalThis.CloseWatcher = class {
    constructor() {
      watchers.push(this);
    }
    destroy() {
      this.gone = true;
    }
  };
  globalThis.document = { activeElement: null };
  globalThis.getComputedStyle = () => ({});
  t.after(() => {
    delete globalThis.CloseWatcher;
    delete globalThis.document;
    delete globalThis.getComputedStyle;
  });
  const at = { getBoundingClientRect: () => rect(0, 0, 1, 1), style: { setProperty() {} }, contains: () => false, classList: { remove() {}, toggle() {} }, querySelector: () => ({}) };
  let left = 0;
  const frame = field(at, at, () => (left += 1));
  frame.open();
  watchers[0].onclose();
  assert.equal(left, 1);
  frame.close();
  assert.equal(watchers[0].gone, true);
});
