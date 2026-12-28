import assert from "node:assert/strict";
import { test } from "node:test";
import lesson from "../web/lessons/transactional-outbox.js";
import { Story } from "../web/story.js";
import { ARRIVES, BEFORE, CRASH, FROM, STOP, pace, tale } from "../web/tale.js";

const at = (story, t, more = {}) => story.step({ t, dt: 0.1, stands: true, gripped: false, ...more });

test("the story runs at full pace, slows down after the crash and never reaches zero", () => {
  assert.equal(pace(FROM), 1);
  assert.equal(pace(CRASH), 1);
  assert.ok(pace(STOP - 0.4) < 1);
  assert.ok(pace(STOP) > 0);
});

test("the story stops itself one time, and the answer waits for the moment before the crash", () => {
  const story = tale();
  assert.deepEqual(at(story, FROM, { stands: false }), { pace: 1 });
  assert.equal(story.phase(), "plays");
  assert.deepEqual(at(story, STOP, { stands: false }), { stop: true });
  assert.equal(story.phase(), "stopped");
  at(story, CRASH);
  assert.equal(story.phase(), "stopped");
  at(story, CRASH - 0.01);
  assert.equal(story.phase(), "whole");
  at(story, STOP);
  assert.equal(story.phase(), "whole");
});

test("the crash has words of its own while the opening plays, and the last page has none", () => {
  const [story, last] = [tale(), tale({ stop: ARRIVES, leads: false })];
  const phases = (one) => [CRASH - 0.1, CRASH, STOP - 0.1].map((t) => (at(one, t, { stands: false }), one.phase()));
  assert.deepEqual(phases(story), ["plays", "falls", "falls"]);
  assert.deepEqual(phases(last), ["plays", "plays", "plays"]);
});

test("a still story shows the whole state first, then asks for the failure one time", () => {
  const story = tale({ still: true });
  assert.equal(story.from(), BEFORE);
  const fades = Array.from({ length: 40 }, () => at(story, BEFORE).fades).filter(Boolean);
  assert.deepEqual([fades.length, story.phase()], [1, "plays"]);
  at(story, STOP);
  assert.equal(story.phase(), "stopped");
});

test("a hand on a still story takes the fade away", () => {
  const story = tale({ still: true });
  for (let i = 0; i < 40; i++) assert.ok(!at(story, BEFORE + 0.3).fades);
  at(story, CRASH);
  assert.equal(story.phase(), "stopped");
});

test("the last page stops when the message has arrived, and the tape does not lean there", () => {
  const story = tale({ stop: ARRIVES, leads: false });
  assert.deepEqual(at(story, STOP, { stands: false }), { pace: 1 });
  assert.deepEqual(at(story, ARRIVES, { stands: false }), { stop: true });
  assert.ok(Array.from({ length: 200 }, () => at(story, ARRIVES).to).every((to) => to === null));
  assert.equal(tale({ still: true, stop: ARRIVES, leads: false }).from(), ARRIVES);
});

test("the seconds of the two pages stand at the right side of the events of their stories", () => {
  const [first, last] = lesson.steps.slice(0, 2).map(({ scene }) => new Story(scene, { ready: () => true, paused: () => false, state() {}, pose() {} }).events());
  const find = (list, name) => list.findLast(({ kind }) => kind === name);
  assert.ok(find(first, "parcels").seen < FROM && BEFORE < find(first, "orders").t);
  assert.equal(find(first, "down").t, CRASH);
  assert.ok(find(first, "lost").seen <= STOP && STOP < find(first, "back").t);
  assert.ok(find(last, "parcels").seen < ARRIVES && ARRIVES < find(last, "back").seen);
});

test("each press on play after the stop tells the story one more time", () => {
  const story = tale();
  assert.deepEqual(at(story, STOP, { stands: false }), { stop: true });
  for (let i = 0; i < 2; i++) {
    at(story, STOP);
    assert.deepEqual(at(story, STOP, { stands: false }), { again: true });
    assert.deepEqual(at(story, FROM, { stands: false }), { pace: 1 });
    assert.deepEqual(at(story, STOP, { stands: false }), { stop: true });
  }
});

test("the tape leans two times and never after a hand", () => {
  const moves = (gripped) => {
    const story = tale();
    at(story, STOP, { stands: false });
    return Array.from({ length: 200 }, (_, i) => at(story, STOP, { gripped: gripped && i === 0 }).to).filter((to) => to !== null);
  };
  assert.deepEqual(moves(false), [STOP - 0.5, STOP, STOP - 0.5, STOP]);
  assert.deepEqual(moves(true), []);
});

test("at its stop the story is over, and a press there tells it again, also while the tape leans", () => {
  for (const [stop, options] of [[STOP, {}], [ARRIVES, { stop: ARRIVES, leads: false }]]) {
    const story = tale(options);
    at(story, stop - 0.2, { stands: false });
    assert.equal(story.over(stop - 0.2), false);
    at(story, stop, { stands: false });
    assert.deepEqual([stop, stop - 0.5, stop - 0.7].map(story.over), [true, true, false]);
    at(story, stop - 0.5);
    assert.deepEqual(at(story, stop - 0.5, { stands: false }), { again: true });
    at(story, stop - 1);
    assert.deepEqual(at(story, stop - 1, { stands: false }), { pace: 1 });
  }
});
