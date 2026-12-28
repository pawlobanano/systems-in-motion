import assert from "node:assert/strict";
import { test } from "node:test";

const kept = {};
Object.assign(globalThis, {
  location: { hash: "" },
  localStorage: { getItem: (key) => kept[key] ?? null, setItem: (key, value) => (kept[key] = value) },
});
const { whereabouts } = await import("../web/whereabouts.js");
const { lessons } = await import("./lessons.mjs");
const [first] = lessons;

test("a new visitor stands in the opening, and a reader with a kept place comes home to it", () => {
  const spot = whereabouts(() => null);
  assert.deepEqual([spot.current().front, spot.strays(true), spot.home()], ["start", false, `#/${first.id}/1`]);
  spot.keep({ lesson: first, index: 1 });
  assert.deepEqual([spot.strays(true), spot.home()], [true, `#/${first.id}/2`]);
  assert.equal(whereabouts(() => null).current().front, undefined);
});

test("the step of a lab follows the chosen values", () => {
  location.hash = `#/${first.id}/lab`;
  const spot = whereabouts(() => null);
  const before = JSON.stringify(spot.current().step.scene);
  const [control] = first.lab.controls;
  const values = spot.chosen(first);
  const other = control.options?.find(({ id }) => id !== values[control.id])?.id ?? values[control.id] + 1;
  Object.assign(values, { [control.id]: other });
  assert.notEqual(JSON.stringify(spot.current().step.scene), before);
});

test("the words of a comparison take the place of the lead and of the still picture", () => {
  const { step } = whereabouts(() => ({ pl: "obok", en: "beside" })).current();
  assert.deepEqual([step.lead.en, step.alt], ["beside", null]);
});
