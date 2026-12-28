import assert from "node:assert/strict";
import { test } from "node:test";

const done = [];
const log = (name) => (...at) => void done.push([name, ...at].join(" "));
let hear;
globalThis.document = { addEventListener: (type, act) => (hear = act), getElementById: (id) => ({ click: log(id) }) };
const { hotkeys } = await import("../web/hotkeys.js");

const own = { slides: false, busy: false, lab: false, open: false };
const face = { on: false, key: log("front") };
hotkeys({ busy: () => own.busy, escape: () => own.open, browse: log("browse"), help: log("help"), face, lab: () => own.lab, step: log("step"), compare: log("compare"), slide: (key) => own.slides && !log("slide")(key), pull: log("pull"), seek: log("seek"), large: log("large"), leave: log("leave") });

function press(key, more = {}) {
  done.length = 0;
  hear({ key, target: {}, preventDefault: () => {}, ...more });
  return done.join();
}

const input = (type) => ({ matches: (rule) => rule === "input" || (rule.includes('[type="range"]') !== rule.includes(":not")) === (type === "range") });

test("each key does its one thing", () => {
  const seen = ["ArrowRight", "ArrowLeft", " ", "r", "l", "c", "e", ",", ".", "f", "/", "?", "Escape"].map((key) => press(key));
  assert.deepEqual(seen, ["step 1", "step -1", "pause", "replay", "mode-lab", "compare", "pull", "seek -1", "seek 1", "large", "browse", "help", "leave"]);
  own.lab = true;
  assert.equal(press("L"), "mode-lesson");
});

test("the arrows move the rod while two settings stand side by side", () => {
  own.slides = true;
  assert.deepEqual([press("ArrowRight"), press("ArrowLeft"), press("r")], ["slide ArrowRight", "slide ArrowLeft", "replay"]);
  own.slides = false;
});

test("an open dialog and a key with a modifier keep the page still, and Escape closes one layer first", () => {
  own.busy = true;
  assert.equal(press("r"), "");
  own.busy = false;
  assert.equal(press("r", { metaKey: true }), "");
  own.open = true;
  assert.equal(press("Escape"), "");
  own.open = false;
});

test("a held key does not pause, replay or leave again", () => {
  assert.deepEqual([" ", "r", "R", "Escape", "."].map((key) => press(key, { repeat: true })), ["", "", "", "", "seek 1"]);
});

test("the opening takes its own keys and leaves the time to the page", () => {
  face.on = true;
  assert.deepEqual([press("ArrowRight"), press("."), press("r")], ["front ArrowRight", "seek 1", "front r"]);
  face.on = false;
});

test("letters in a text field and arrows on a slider stay there", () => {
  assert.deepEqual([press("r", { target: input("text") }), press("/", { target: input("text") })], ["", ""]);
  assert.deepEqual([press("ArrowRight", { target: input("range") }), press("r", { target: input("range") })], ["", "replay"]);
});
