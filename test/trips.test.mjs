import assert from "node:assert/strict";
import { test } from "node:test";
import { stage } from "./ways.mjs";

const { default: outbox } = await import("../web/lessons/transactional-outbox.js");
const { things } = await import("../web/things.js");
const { trips } = await import("../web/trips.js");
const { lessons } = await import("./lessons.mjs");
const { fresh } = await import("../web/place.js");
const { runOf } = await import("../web/runs.js");
const { UI } = await import("../web/words.js");

const hooks = new Proxy({}, { get: () => () => false });

const step = (lesson, i) => stage(lesson.steps[i - 1].scene);
const far = (a, b) => Math.hypot(...a.map((x, i) => x - b[i]));

test("step 2 of the outbox has one trip for each message, from the service to the warehouse", () => {
  const { trips } = step(outbox, 2);
  assert.deepEqual(trips.map(({ n }) => n), [2, 4]);
  for (const { parts } of trips) assert.deepEqual(parts.map(({ stay }) => stay), [true, false, true, false, true, false, true]);
});

test("step 3 of the outbox has two trips for the same message", () => {
  const { trips } = step(outbox, 3);
  assert.deepEqual(trips.map(({ n }) => n), [2, 2]);
  assert.ok(trips[1].from < trips[0].to, "the end of the first trip shows the start of the second");
});

test("a message that gets lost has a trip that only waits", () => {
  const lost = step(outbox, 1).trips.find(({ n }) => n === 4);
  assert.equal(lost.parts.length, 1);
  assert.ok(lost.parts[0].stay);
});

test("without the outbox the order and its message are two things with two ways", () => {
  const { reader, trips } = step(outbox, 1);
  assert.deepEqual([...new Set(trips.map(({ n }) => n))].sort(), [1, 2, 3, 4]);
  assert.deepEqual(reader.at(1.2).map(({ count, kind }) => `${kind} ${count}`), ["message 1", "order 1"]);
});

test("a message is a row, then an envelope, then a parcel", () => {
  const { reader, trips } = step(outbox, 2);
  const forms = [];
  for (let t = 0; t < trips[0].to; t += 0.05) forms.push(reader.at(t).find(({ n }) => n === 2)?.form);
  assert.deepEqual(forms.filter((form, i) => form && form !== forms[i - 1]), ["row", "message", "parcel"]);
  for (const { pull } of [UI.pl.time, UI.en.time]) assert.equal(new Set(["order", ...forms.filter(Boolean)].map((form) => pull.use[form])).size, 4);
});

test("a trip follows the thing", () => {
  for (const { scene } of outbox.steps) {
    const { reader, trips } = stage(scene);
    for (const { n, parts } of trips) for (const { stay, nodes } of parts) if (!stay) for (const { t, at } of nodes) assert.ok(far(at, reader.at(t).find((thing) => thing.n === n).at) < 1e-6);
  }
});

test("a table is built in parts", () => {
  const { reader } = step(outbox, 3);
  let now = 0;
  const look = trips(reader);
  let turns = 0;
  let found = null;
  while (!found) {
    found = look(4, () => now++);
    turns++;
  }
  assert.ok(turns > 50);
  assert.equal(found.length, 2);
});

test("to look at the things changes nothing in the run and in the shapes", () => {
  const { run, reader } = step(outbox, 2);
  run.time = 3;
  const before = JSON.stringify(run.now());
  reader.at(9);
  assert.equal(JSON.stringify(run.now()), before);
});

test("only a story has things to pull", () => {
  for (const { id, steps, lab } of lessons) {
    const scenes = [...steps.map(({ scene }) => scene), ...(lab ? [lab.step(fresh(lab)).scene] : [])];
    for (const scene of scenes) {
      const [Run] = runOf(scene);
      const found = things(new Run(scene, hooks), () => null);
      assert.equal(Boolean(found), id === outbox.id);
    }
  }
});
