import assert from "node:assert/strict";
import { test } from "node:test";
import { tips } from "../web/tips.js";

function start(known = []) {
  const own = { free: true, log: [], learnt: [], due: { pause: false } };
  const tip = (name, once = false) => ({ name, once, ready: () => own.due[name] ?? true, show: (on) => own.log.push(on ? name : `${name} off`) });
  own.tips = tips([tip("pause", true), tip("turn"), tip("look")], { known, free: () => own.free, learnt: (names) => own.learnt.push(names.join()) });
  own.wait = (seconds) => {
    for (let t = 0; t < seconds; t += 0.25) own.tips.tick(0.25);
  };
  return own;
}

test("one hint comes at a time and goes when the reader has done it", () => {
  const own = start();
  own.wait(3.5);
  assert.deepEqual(own.log, []);
  own.wait(9);
  assert.deepEqual(own.log, ["turn"]);
  own.tips.did("turn");
  own.wait(8);
  assert.deepEqual(own.log, ["turn", "turn off"]);
  own.wait(2);
  assert.deepEqual([own.log, own.learnt], [["turn", "turn off", "look"], ["turn"]]);
});

test("a hint that the reader does not follow goes after ten seconds, and each hint gets its turn", () => {
  const own = start();
  own.wait(4 + 10 + 9 + 1);
  assert.deepEqual(own.log, ["turn", "turn off", "look"]);
  own.wait(60);
  assert.deepEqual([own.log, own.learnt], [["turn", "turn off", "look", "look off"], []]);
});

test("a gesture that the reader finds alone is never taught", () => {
  const own = start();
  own.tips.did("turn");
  own.tips.did("turn");
  own.wait(5);
  assert.deepEqual([own.log, own.learnt], [["look"], ["turn"]]);
});

test("a hint with a moment takes the place of a standing one, one time in a visit, and the standing one comes back", () => {
  const own = start();
  own.wait(5);
  own.due.pause = true;
  own.wait(1);
  own.due.pause = false;
  own.wait(10);
  own.due.pause = true;
  own.wait(1);
  assert.deepEqual([own.log, own.learnt], [["turn", "turn off", "pause", "pause off", "turn"], []]);
});

test("no hint starts while the page is not free, and the wait begins after that", () => {
  const own = start();
  own.free = false;
  own.wait(20);
  own.free = true;
  own.wait(3.5);
  assert.deepEqual(own.log, []);
  own.wait(1);
  assert.deepEqual(own.log, ["turn"]);
});

test("a hint that the reader knows from another visit does not come", () => {
  const own = start(["turn", "look"]);
  own.wait(60);
  assert.deepEqual(own.log, []);
});

test("a hint that belongs to what the reader did just now does not wait for the pause between two hints", () => {
  const log = [];
  let due = false;
  const tip = (name, more) => ({ name, ready: () => true, show: (on) => log.push(on ? name : `${name} off`), ...more });
  const queue = tips([tip("pull", { soon: true, ready: () => due }), tip("turn"), tip("look")], { known: [], free: () => true, learnt: () => {} });
  const wait = (seconds) => {
    for (let t = 0; t < seconds; t += 0.25) queue.tick(0.25);
  };
  due = true;
  wait(3.5);
  assert.deepEqual(log, []);
  due = false;
  wait(1);
  queue.did("turn");
  wait(1);
  due = true;
  wait(1);
  assert.deepEqual(log, ["turn", "turn off", "pull"]);
});
