import assert from "node:assert/strict";
import { test } from "node:test";
import { idle } from "../web/idle.js";

const MINUTE = 60000;

test("the scene sleeps three minutes after the last input", () => {
  const clock = idle();
  clock.input(0);
  assert.equal(clock.wait(3 * MINUTE - 1), 1);
  assert.equal(clock.wait(3 * MINUTE), 0);
});

test("an input starts the quiet time again", () => {
  const clock = idle();
  clock.input(0);
  clock.input(2 * MINUTE);
  assert.equal(clock.wait(3 * MINUTE), 2 * MINUTE);
  assert.equal(clock.wait(5 * MINUTE), 0);
});

test("a window without focus sleeps one minute after the blur when the quiet time ends later", () => {
  const clock = idle();
  clock.input(0);
  clock.focus(MINUTE, false);
  assert.equal(clock.wait(MINUTE), MINUTE);
  assert.equal(clock.wait(2 * MINUTE), 0);
});

test("a window without focus sleeps at the end of the quiet time when it comes before one minute after the blur", () => {
  const clock = idle();
  clock.input(0);
  clock.focus(2.5 * MINUTE, false);
  assert.equal(clock.wait(2.5 * MINUTE), 0.5 * MINUTE);
  assert.equal(clock.wait(3 * MINUTE), 0);
});

test("a blur does not wake a sleeping scene", () => {
  const clock = idle();
  clock.input(0);
  assert.equal(clock.wait(3 * MINUTE), 0);
  clock.focus(4 * MINUTE, false);
  assert.equal(clock.wait(4 * MINUTE), 0);
});

test("an input in a window without focus wakes the scene for one minute", () => {
  const clock = idle();
  clock.input(0);
  clock.focus(MINUTE, false);
  assert.equal(clock.wait(4 * MINUTE), 0);
  clock.input(4 * MINUTE);
  assert.equal(clock.wait(4 * MINUTE), MINUTE);
  assert.equal(clock.wait(5 * MINUTE), 0);
});

test("a page that opens without focus sleeps one minute after the open", () => {
  const clock = idle();
  clock.focus(2.5 * MINUTE, false);
  assert.equal(clock.wait(2.5 * MINUTE), MINUTE);
  assert.equal(clock.wait(3.5 * MINUTE), 0);
});

test("the focus gives an awake scene the full quiet time", () => {
  const clock = idle();
  clock.input(0);
  clock.focus(MINUTE, false);
  clock.focus(1.5 * MINUTE, true);
  assert.equal(clock.wait(1.5 * MINUTE), 3 * MINUTE);
});

test("the focus does not wake a sleeping scene", () => {
  const clock = idle();
  clock.focus(0, false);
  assert.equal(clock.wait(MINUTE), 0);
  clock.focus(2 * MINUTE, true);
  assert.equal(clock.wait(2 * MINUTE), 0);
});

test("a hidden page sleeps at once and an input does not wake it", () => {
  const clock = idle();
  clock.show(0, false);
  assert.equal(clock.wait(0), 0);
  clock.input(1);
  assert.equal(clock.wait(1), 0);
});

test("a page that was awake when it hid wakes with the full quiet time when it shows again", () => {
  const clock = idle();
  clock.input(0);
  clock.show(MINUTE, false);
  clock.show(10 * MINUTE, true);
  assert.equal(clock.wait(10 * MINUTE), 3 * MINUTE);
});

test("a page that was awake when it hid wakes for one minute when it shows again in a window without focus", () => {
  const clock = idle();
  clock.focus(0, false);
  clock.show(0.5 * MINUTE, false);
  clock.show(10 * MINUTE, true);
  assert.equal(clock.wait(10 * MINUTE), MINUTE);
});

test("a page that slept when it hid stays asleep when it shows again", () => {
  const clock = idle();
  clock.input(0);
  clock.show(4 * MINUTE, false);
  clock.show(5 * MINUTE, true);
  assert.equal(clock.wait(5 * MINUTE), 0);
});

test("a sleeping page stays asleep when the window loses the focus before the hide and gets it after the show", () => {
  const clock = idle();
  clock.input(0);
  clock.focus(4 * MINUTE, false);
  clock.show(4 * MINUTE + 200, false);
  clock.show(10 * MINUTE, true);
  clock.focus(10 * MINUTE + 20, true);
  assert.equal(clock.wait(10 * MINUTE + 20), 0);
});

test("a sleeping page stays asleep when the window loses the focus after the hide and gets it after the show", () => {
  const clock = idle();
  clock.input(0);
  clock.show(4 * MINUTE, false);
  clock.focus(4 * MINUTE + 100, false);
  clock.show(10 * MINUTE, true);
  clock.focus(10 * MINUTE + 20, true);
  assert.equal(clock.wait(10 * MINUTE + 20), 0);
});

test("a sleeping page stays asleep when the window gets the focus while the page is hidden", () => {
  const clock = idle();
  clock.input(0);
  clock.show(4 * MINUTE, false);
  clock.focus(4 * MINUTE + 100, false);
  clock.focus(5 * MINUTE, true);
  clock.show(6 * MINUTE, true);
  assert.equal(clock.wait(6 * MINUTE), 0);
});

test("an awake page wakes when it shows again after the window loses the focus before the hide", () => {
  const clock = idle();
  clock.input(0);
  clock.focus(MINUTE, false);
  clock.show(MINUTE + 200, false);
  clock.show(10 * MINUTE, true);
  assert.equal(clock.wait(10 * MINUTE), MINUTE);
  clock.focus(10 * MINUTE + 20, true);
  assert.equal(clock.wait(10 * MINUTE + 20), 3 * MINUTE);
});

test("an awake page wakes when it shows again after the window loses the focus after the hide", () => {
  const clock = idle();
  clock.input(0);
  clock.show(2.5 * MINUTE, false);
  clock.focus(2.5 * MINUTE + 100, false);
  clock.show(10 * MINUTE, true);
  assert.equal(clock.wait(10 * MINUTE), MINUTE);
  clock.focus(10 * MINUTE + 20, true);
  assert.equal(clock.wait(10 * MINUTE + 20), 3 * MINUTE);
});

test("an input on a hidden page wakes a page that slept when it hid when the page shows again", () => {
  const clock = idle();
  clock.input(0);
  clock.show(4 * MINUTE, false);
  clock.input(5 * MINUTE);
  assert.equal(clock.wait(5 * MINUTE), 0);
  clock.show(20 * MINUTE, true);
  assert.equal(clock.wait(20 * MINUTE), 3 * MINUTE);
});

test("a page that opens hidden is awake with the full quiet time when it first shows", () => {
  const clock = idle();
  clock.focus(0, false);
  clock.show(0, false);
  clock.show(10 * MINUTE, true);
  clock.focus(10 * MINUTE + 20, true);
  assert.equal(clock.wait(10 * MINUTE + 20), 3 * MINUTE);
});

test("the quiet times are arguments", () => {
  const clock = idle({ quiet: 10, away: 4 });
  clock.input(0);
  assert.equal(clock.wait(0), 10);
  clock.focus(1, false);
  assert.equal(clock.wait(1), 4);
});
