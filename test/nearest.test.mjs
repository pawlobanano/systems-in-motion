import assert from "node:assert/strict";
import { test } from "node:test";
import { nearest } from "../web/nearest.js";

const box = (left, top) => ({ left, top, right: left + 36, bottom: top + 36 });
const legend = box(8, 8);
const framing = (name, distance, more) => ({ name, distance, shown: [box(200, 200)], ...more });

test("the camera takes the nearest framing and the first of two equal ones", () => {
  assert.equal(nearest([framing("whole", 49.2), framing("beside", 41.4), framing("under", 45)], 16).name, "beside");
  assert.equal(nearest([framing("whole", 41.405), framing("beside", 41.4)], 16).name, "whole");
});

test("the camera leaves out a framing with a label on a box that it avoids or in the gap around the box", () => {
  const rest = framing("rest", 50);
  for (const [left, top, name] of [[20, 20, "rest"], [59, 8, "rest"], [8, 59, "rest"], [60, 8, "near"], [8, 60, "near"]]) {
    assert.equal(nearest([framing("near", 30, { avoid: [legend], shown: [box(200, 200), box(left, top)] }), rest], 16).name, name, `${left} ${top}`);
  }
});
