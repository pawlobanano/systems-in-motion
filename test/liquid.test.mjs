import assert from "node:assert/strict";
import { test } from "node:test";
import { FORCE } from "../web/force.js";
import { liquid } from "../web/liquid.js";
import { plates } from "../web/plates.js";

const FRAME = 1 / 60;
const WIDE = { n: 6, deep: 2, lit: true };
const run = (flow, frames) => {
  let moving = true;
  for (let i = 0; i < frames; i++) moving = flow.step(FRAME);
  return moving;
};
const opened = (how = WIDE, from = { x: 0, y: 0 }) => {
  const flow = liquid(FORCE);
  flow.open(how, from);
  flow.aim(-1, from.x, from.y);
  return flow;
};
const outline = ({ state }) => plates(state, 6, 2).map(({ inner, outer, gap, round }) => [inner, outer, gap, round]);

test("the words are readable 120 ms after the press", () => {
  const flow = opened();
  run(flow, 7);
  assert.ok(flow.state.words.all >= 0.95, String(flow.state.words.all));
});

test("an open wheel comes to rest, so the loop can stop", () => {
  const flow = opened(WIDE, { x: 40, y: -20 });
  assert.equal(run(flow, 120), false);
  const { drop, flow: out, part, melt, reach, neck, shift } = flow.state;
  assert.deepEqual([drop, out, part, melt, reach, neck, shift.x, shift.y], [1, 1, 1, 0, 0, 0, 0, 0]);
});

test("the aim lifts and tints one piece, and the segment comes out of its slice", () => {
  const flow = opened();
  flow.aim(2, 90, 50);
  assert.equal(run(flow, 120), false);
  assert.deepEqual(flow.state.pieces.map(({ tint }) => tint), [0, 0, 1, 0, 0, 0, 0, 0]);
  assert.deepEqual([flow.state.reach, flow.state.neck, flow.state.words.segment, flow.state.words.more], [1, 0, 1, 0]);
  flow.aim(6, 150, 90);
  run(flow, 1);
  assert.ok(flow.state.reach === 1 && flow.state.pieces[6].tint > 0);
});

test("a pick in the middle of the opening has no jump and ends in 350 ms", () => {
  const flow = opened();
  run(flow, 3);
  flow.aim(0, 0, -100);
  run(flow, 1);
  const before = structuredClone(flow.state);
  flow.close(0);
  flow.step(1e-6);
  assert.ok(Math.abs(flow.state.flow - before.flow) < 1e-3 && Math.abs(flow.state.pieces[0].life - before.pieces[0].life) < 1e-3);
  assert.equal(flow.gone(), false);
  run(flow, 21);
  assert.equal(flow.gone(), true);
});

test("a second opening near the first turns the same glass", () => {
  const flow = opened();
  run(flow, 60);
  flow.aim(2, 90, 50);
  run(flow, 60);
  flow.close(2);
  run(flow, 3);
  const { life } = flow.state.pieces[0];
  flow.open(WIDE, { x: 0, y: 0 }, { x: 5, y: 0 });
  assert.equal(flow.state.pieces[0].life, life);
  assert.equal(flow.state.shift.x, 5);
  flow.aim(-1, 0, 0);
  assert.equal(run(flow, 120), false);
  assert.deepEqual([flow.state.reach, flow.state.pieces[2].tint, flow.state.pieces[2].lift], [0, 0, 0]);
  assert.equal(flow.state.pieces[0].life, 1);
  assert.equal(flow.gone(), false);
});

test("the gentle form fades in its final shape", () => {
  const flow = opened({ ...WIDE, gentle: true }, { x: 60, y: 0 });
  const first = outline(flow);
  assert.equal(flow.state.pieces[0].life, 0);
  for (let i = 0; i < 30; i++) {
    run(flow, 1);
    assert.deepEqual(outline(flow), first);
  }
  assert.deepEqual([flow.state.pieces[0].life, flow.state.press.glow, flow.state.pieces[6].life], [1, 0, 0]);
  for (const [i, more, segment] of [[0, 1, 0], [2, 0, 1], [-1, 1, 0]]) {
    flow.aim(i, 0, 0);
    run(flow, 30);
    assert.deepEqual([flow.state.words.more, flow.state.words.segment, flow.state.reach], [more, segment, segment]);
  }
  flow.aim(2, 90, 50);
  run(flow, 1);
  assert.equal(flow.state.pieces[2].size, FORCE.size[0]);
  assert.ok(flow.state.pieces[6].life > 0 && flow.state.pieces[6].life < 1);
  assert.equal(flow.state.words.more, 1 - flow.state.pieces[6].life);
});

test("the chevron stays away while the gentle wheel fades with its segment out", () => {
  const flow = opened({ ...WIDE, gentle: true });
  flow.aim(2, 90, 50);
  run(flow, 30);
  flow.close(-1);
  run(flow, 1);
  while (!flow.gone()) {
    assert.equal(flow.state.words.more, 0);
    run(flow, 1);
  }
});

test("the still form stands at once and has no press light", () => {
  const flow = opened({ ...WIDE, still: true, lit: false });
  const { drop, flow: out, part, melt } = flow.state;
  assert.deepEqual([drop, out, part, melt], [1, 1, 1, 0]);
  run(flow, 3);
  assert.equal(flow.state.press.glow, 0);
});

test("a pick lights its piece", () => {
  const flow = opened();
  flow.aim(1, 80, -50);
  run(flow, 60);
  flow.close(1);
  run(flow, 2);
  assert.ok(flow.state.pieces[1].light > 0.5);
  assert.equal(flow.state.pieces[0].light, 0);
});

test("a finger lifts the piece more than a mouse", () => {
  const sizes = [false, true].map((touch) => {
    const flow = opened({ ...WIDE, touch });
    flow.aim(0, 0, -100);
    run(flow, 120);
    return flow.state.pieces[0].size;
  });
  assert.deepEqual(sizes, FORCE.size);
});
