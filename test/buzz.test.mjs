import assert from "node:assert/strict";
import { beforeEach, test } from "node:test";
import { buzzer } from "../web/buzz.js";
import { felt, phone } from "./felt.mjs";

const ALL = ["tick", "back", "line", "arrive", "end", "open", "break"];
const finger = { pointerType: "touch" };

function open({ spoken, saved } = {}) {
  const kept = saved ? { "sim:buzz": saved } : {};
  let t = 0;
  const touch = buzzer({ spoken, now: () => t, store: () => ({ getItem: (key) => kept[key] ?? null, setItem: (key, value) => (kept[key] = value) }) });
  const at = (ms, word, event = finger) => {
    t = ms;
    const { length } = felt;
    touch.say(word, event);
    return felt.slice(length)[0] ?? 0;
  };
  return { touch, at, kept };
}

beforeEach(() => (felt.length = 0));

test("a phone with no choice speaks four words, each one pulse of its length", () => {
  const { at } = open();
  assert.deepEqual(ALL.map((word, i) => at(1000 * i, word)), [0, 0, 12, 0, 12, 20, 20]);
});

test("the full set has three lengths", () => {
  const { at } = open({ spoken: ALL });
  assert.deepEqual(ALL.map((word, i) => at(1000 * i, word)), [6, 6, 12, 12, 12, 20, 20]);
});

test("only a finger speaks: no mouse, no pen, no key and no clock", () => {
  const { at } = open();
  assert.deepEqual([{ pointerType: "mouse" }, { pointerType: "pen" }, { pointerType: "" }, {}, null].map((event, i) => at(1000 * i, "open", event)), [0, 0, 0, 0, 0]);
});

test("a fast slide drops ticks and never plays them later", () => {
  const { at } = open({ spoken: ALL });
  const slide = (every, j) => Array.from({ length: 10 }, (_, i) => at(5000 * j + every * i, "tick")).filter(Boolean).length;
  assert.deepEqual([120, 80, 40, 20].map(slide), [10, 10, 5, 3]);
  assert.equal(felt.length, 28);
});

test("a tick after a stronger word is dropped, and a stronger word cuts a tick", () => {
  const { at } = open({ spoken: ALL });
  assert.deepEqual([at(0, "open"), at(60, "tick"), at(119, "line"), at(120, "tick"), at(125, "arrive"), at(130, "break")], [20, 0, 0, 6, 12, 20]);
});

test("a word keeps its own gap", () => {
  const { at } = open();
  assert.deepEqual([at(0, "end"), at(299, "end"), at(300, "end"), at(301, "line"), at(420, "line"), at(421, "line")], [12, 0, 12, 12, 0, 12]);
});

test("before the first tap the phone is silent, and that word starts no gap", () => {
  const { at } = open();
  phone.userActivation.hasBeenActive = false;
  assert.equal(at(0, "open"), 0);
  phone.userActivation.hasBeenActive = true;
  assert.equal(at(10, "open"), 20);
});

test("the switch is on at first, silences each word, and is kept for the next visit", () => {
  const { touch, at, kept } = open();
  assert.equal(touch.on(), true);
  touch.flip();
  assert.deepEqual([touch.on(), at(0, "break"), kept["sim:buzz"]], [false, 0, "off"]);
  assert.equal(open({ saved: "off" }).touch.on(), false);
  touch.flip();
  assert.deepEqual([touch.on(), at(0, "break"), kept["sim:buzz"]], [true, 20, "on"]);
});

test("a device with no motor is no error", () => {
  const { at } = open();
  const { vibrate } = phone;
  delete phone.vibrate;
  assert.equal(at(0, "open"), 0);
  phone.vibrate = vibrate;
});
