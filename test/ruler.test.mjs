import assert from "node:assert/strict";
import { test } from "node:test";
import { merge } from "../web/pair.js";
import { ruler } from "../web/ruler.js";
import { runOf } from "../web/runs.js";
import { scenes as every } from "./choices.mjs";
import { lessons } from "./lessons.mjs";

const loopOf = (scene) => {
  const [Run] = runOf(scene);
  const run = new Run(scene, { paused: () => true });
  return run.seek && { length: run.length, events: run.events() };
};
const steps = lessons.flatMap(({ steps }) => steps.map(({ scene }) => loopOf(scene))).filter(Boolean);
const labs = lessons.map(({ lab }) => (lab.controls ? Object.values(every(lab)).map(loopOf).filter(Boolean) : []));
const pairs = labs.flatMap((loops) => loops.slice(1).filter(({ length }) => length === loops[0].length).map((other) => ({ ...other, events: merge(loops[0].events, other.events) })));
const alone = [...steps, ...labs.flat()];
const near = (a, b, d = 1e-9) => assert.ok(Math.abs(a - b) < d, `${a} is not ${b}`);
const at = (times, length = 12) => ({ length, events: times.map((t) => ({ t })) });
const wide = ({ from, to }) => to - from;

test("a place and its time are one pair in each story and in each comparison", () => {
  assert.ok(alone.length > 30 && pairs.length > 10);
  for (const loop of [...alone, ...pairs]) {
    const track = ruler(loop);
    let last = -1;
    for (let t = 0; t <= loop.length; t += loop.length / 97) {
      near(track.time(track.at(t)), t);
      assert.ok(track.at(t) > last);
      last = track.at(t);
    }
    assert.deepEqual([track.at(0), track.time(0)], [0, 0]);
    near(track.at(loop.length), 1);
    near(track.time(1), loop.length);
  }
});

test("the parts fill the track with no gap, and each one has at least 4% of it", () => {
  for (const loop of alone) {
    const { parts } = ruler(loop);
    assert.equal(parts.length, loop.events.length);
    assert.deepEqual([parts[0].from, parts.at(-1).to], [0, 1]);
    parts.forEach((part, i) => {
      assert.ok(wide(part) > 0.04 - 1e-9, `${wide(part)}`);
      if (i) assert.equal(part.from, parts[i - 1].to);
    });
  }
});

test("a comparison with many events has narrower parts, and they still fill the track", () => {
  const { parts } = ruler(at(Array.from({ length: 30 }, (_, i) => i * 0.3), 21));
  near(parts.reduce((sum, part) => sum + wide(part), 0), 1);
  assert.ok(parts.every((part) => wide(part) > 0.029));
});

test("the long parts keep their proportions, and a story with no short part is true to its time", () => {
  const { parts } = ruler(at([0, 3, 3.3, 9]));
  near(wide(parts[0]) / wide(parts[2]), 3 / 5.7);
  near(wide(parts[1]), 0.04);
  assert.deepEqual(ruler(at([0, 3, 9])).parts.map(({ from }) => from), [0, 0.25, 0.75]);
});

test("a track that starts later leaves out what is before it", () => {
  const track = ruler({ ...at([0, 2, 6, 9]), first: 5 });
  assert.deepEqual(track.parts.map(({ i }) => i), [1, 2, 3]);
  assert.deepEqual([track.at(5), track.time(0)], [0, 5]);
  near(track.at(12), 1);
});

test("of two events at one time the second one has the part", () => {
  assert.deepEqual(ruler(at([0, 3, 3, 9])).parts.map(({ i }) => i), [0, 2, 3]);
});

test("a place belongs to the part that starts at it", () => {
  const { parts, under } = ruler(at([0, 3, 9]));
  for (const [place, i] of [[0, 0], [0.2, 0], [0.25, 1], [0.7, 1], [0.75, 2], [1, 2]]) assert.equal(under(place), parts[i]);
});
