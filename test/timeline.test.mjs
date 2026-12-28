import assert from "node:assert/strict";
import { test } from "node:test";
import { timeline } from "../web/timeline.js";

test("a pause opens the drawer at each height of the panel, and an end that comes alone opens it only over no lines", () => {
  const names = new Set();
  let within = false;
  let moves = 0;
  let measures = 0;
  const nodes = { drawer: { contains: () => within }, pause: { focus: () => moves++ } };
  globalThis.document = { documentElement: { classList: { contains: (name) => names.has(name), toggle: (name) => names.delete(name) || names.add(name) } }, getElementById: (id) => nodes[id] };
  let covers = false;
  const { shown } = timeline({ reads: () => covers, moved: () => measures++ });
  const open = (stands, alone) => (shown.open(stands, alone), names.has("drawer-open"));
  assert.deepEqual([open(true, false), open(true, true), open(false, false)], [true, true, false]);
  covers = true;
  assert.deepEqual([open(true, false), open(true, true), open(false, false)], [true, false, false]);
  assert.equal(shown.open(true, true), false);
  within = true;
  assert.deepEqual([open(true, false), moves, open(true, true), moves], [true, 0, false, 1]);
  const before = measures;
  assert.deepEqual([open(true, false), open(true, false), measures - before, open(false, false), open(false, false), measures - before], [true, true, 1, false, false, 2]);
});
