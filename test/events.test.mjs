import assert from "node:assert/strict";
import { test } from "node:test";
import lesson from "../web/lessons/transactional-outbox.js";
import { beside, bounds, ended, events, passed, settled } from "../web/events.js";
import { Story } from "../web/story.js";
import { UI } from "../web/words.js";
import { scenes as labScenes } from "./choices.mjs";

const choices = labScenes(lesson.lab);
const scenes = [...lesson.steps.map(({ scene }) => scene), ...Object.values(choices)];
const story = (scene) => new Story(scene, { ready: () => true, paused: () => false, state() {}, pose() {} });
const kinds = (scene) => story(scene).events().map(({ t, kind }) => `${t} ${kind}`);

const ORDER = [
  "start, orders, messages, parcels, orders, down, lost, back",
  "start, orders, messages, parcels, orders, down, messages, parcels, back",
  "start, orders, messages, down, parcels, back, messages again, deliveries again, repeated",
  "start, deliveries, parcels, down, back, deliveries again, doubled, numbered, acks, half, deliveries, both, down, back, deliveries again, repeated, acks",
  "start, orders, messages, parcels, orders, skipped, half, orders, waits, orders, messages, parcels, parcels",
  "start, down, lost, undone, back",
  "start, orders, down, lost, missing, back",
  "start, messages, down, undone, stray, back",
  "start, messages, orders, down, parcels, back",
  "start, down, undone, back",
  "start, orders, down, messages, parcels, back",
  "start, orders, messages, parcels, orders, missing",
  "start, orders, waits, orders, messages, parcels, parcels",
  "start, parcels, down, back, doubled, acks",
  "start, parcels, down, back, doubled, numbered, acks",
  "start, numbered, down, back, repeated, acks, missing",
  "start, both, down, back, repeated, acks",
];

test("each story has its own list of events, with the wait, a second time and the stronger of two near events", () => {
  assert.deepEqual(scenes.map((scene) => story(scene).events().map(({ kind, again }) => kind + (again ? " again" : "")).join(", ")), ORDER);
});

test("the events of a story are the changes that the reader can see, in order", () => {
  assert.equal(scenes.length, 17);
  assert.deepEqual(kinds(scenes[0]), ["0 start", "1.6 orders", "2.6 messages", "3.7 parcels", "6.6 orders", "7 down", "7.4 lost", "10.5 back"]);
  assert.deepEqual(kinds(scenes[4]).slice(5, 7), ["7.1 skipped", "9.1 half"]);
  assert.deepEqual(kinds(choices["service send before"]), ["0 start", "1.7 messages", "2.4 down", "3.1 undone", "4.4 stray", "6.6 back"]);
  assert.deepEqual(kinds(scenes.at(-2)), ["0 start", "2 numbered", "3.4 down", "4.7 back", "6.3 repeated", "6.9 acks", "7.8 missing"]);
  assert.deepEqual(kinds(scenes.at(-1)), ["0 start", "2 both", "3.4 down", "4.7 back", "6.3 repeated", "6.9 acks"]);
});

test("each event has a picture of its own before the next one, and no two events stand too near", () => {
  for (const scene of scenes) {
    const events = story(scene).events();
    for (const [i, { t, seen }] of events.entries()) {
      const next = events[i + 1]?.t ?? scene.story.length;
      assert.ok(next - t > 0.249);
      assert.ok(seen >= t && seen < next);
      assert.equal(passed(events, seen), events[i]);
    }
  }
});

test("each event says if a shape is down in its picture, and each kind has words in both languages", () => {
  for (const scene of scenes) {
    const run = story(scene);
    for (const { kind, seen, down } of run.events()) {
      run.seek(seen);
      assert.equal(down, run.broken().length > 0);
      for (const { time } of Object.values(UI)) assert.ok(time.events[kind](1, false));
    }
  }
});

test("the way forward goes over the pictures to the end, and the way back meets the same pictures from the last one", () => {
  for (const scene of scenes) {
    const { length } = scene.story;
    const events = story(scene).events();
    const walk = (time, way) => Array.from({ length: events.length + 2 }, () => (time = beside(events, length, time, way)));
    const pictures = events.map(({ seen }) => seen);
    assert.deepEqual(walk(0, 1), [...pictures.slice(1), length, length, length]);
    const back = pictures.filter((seen) => seen < length - 0.25).toReversed();
    assert.deepEqual(walk(length, -1).slice(0, back.length + 1), [...back, 0]);
  }
});

test("a step back from the end goes over a picture that is too near to the end", () => {
  const list = [0, 4, 9.95].map((seen) => ({ t: seen, seen }));
  assert.deepEqual([beside(list, 10, 10, -1), beside(list, 10, 9.95, 1), beside(list, 11, 11, -1)], [4, 10, 9.95]);
});

test("the picture of an event just before the end is the end itself, so no key and no tap stops beside it", () => {
  const list = events([{ t: 4, kind: "orders" }, { t: 9.5, kind: "real" }], 10);
  assert.deepEqual(list.map(({ seen }) => seen), [0, 4.8, 10]);
  assert.deepEqual([beside(list, 10, 4.8, 1), settled(list, 9.6), beside(list, 10, 10, -1)], [10, 10, 4.8]);
});

test("the ends of the time are the first second and the length, and a story has ended only at its length", () => {
  assert.deepEqual([bounds({ length: 12 }), bounds({ length: 12, first: 5 })], [[0, 12], [5, 12]]);
  assert.deepEqual([11.99, 12 - 1e-7, 12].map((time) => ended(time, 12)), [false, true, true]);
});

test("each step back goes to another event, also from the time after its picture", () => {
  for (const scene of scenes) {
    const { length } = scene.story;
    const events = story(scene).events();
    for (let time = 0.1; time < length - 0.05; time += 0.1) {
      const back = beside(events, length, time, -1);
      const from = passed(events, time);
      assert.equal(back, from === events[0] ? 0 : events[events.indexOf(from) - 1].seen);
    }
  }
});

test("a place just after an event is its picture, and a place before the event never passes it", () => {
  for (const scene of scenes) {
    const events = story(scene).events();
    for (const event of events.slice(1)) {
      assert.equal(settled(events, event.t), event.seen);
      assert.ok(settled(events, event.t - 0.02) < event.t);
    }
  }
  assert.equal(settled(story(scenes[0]).events(), 9), 9);
});

test("a run that goes to a time equals a run that plays to it, from before and from after", () => {
  for (const scene of scenes)
    for (const time of [0, 3, 7.2, scene.story.length, scene.story.length + 4]) {
      const [played, sought] = [story(scene), story(scene)];
      played.tick(time / 0.8);
      sought.tick(40);
      sought.seek(time);
      sought.tick(0);
      const facts = (at) => JSON.stringify([at.now(), at.totals(), at.broken(), at.pose()], (name, value) => (typeof value === "number" ? Number(value.toFixed(6)) : value));
      assert.equal(facts(sought), facts(played));
    }
});

test("a story stops at its length and keeps its totals, by play and by a jump over the end", () => {
  for (const scene of scenes) {
    const { length } = scene.story;
    const run = story(scene);
    run.tick(length / 0.8 - 0.1);
    assert.deepEqual([run.now().ends, run.now().t < length], [false, true]);
    run.tick(1);
    const totals = run.totals();
    assert.deepEqual(run.now(), { t: length, ends: true });
    run.tick(30);
    run.seek(3 * length);
    assert.deepEqual([run.now(), run.totals()], [{ t: length, ends: true }, totals]);
    run.seek(length - 1);
    assert.equal(run.now().ends, false);
  }
});
