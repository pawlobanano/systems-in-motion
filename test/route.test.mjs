import assert from "node:assert/strict";
import { test } from "node:test";
import { aside, beyond, curve, thin } from "../web/route.js";

test("points that are too near are left out", () => {
  assert.deepEqual(thin([[0, 0], [1, 0], [2, 0], [6, 0], [7, 0], [20, 0]]), [[0, 0], [6, 0], [20, 0]]);
});

test("a second pass lies beside the first one", () => {
  assert.deepEqual(aside([[0, 0], [10, 0], [20, 0]], 7), [[0, 7], [10, 7], [20, 7]]);
  assert.deepEqual(aside([[0, 0], [10, 0]], 0), [[0, 0], [10, 0]]);
});

test("a curve starts and ends at its points", () => {
  assert.equal(curve([[0, 0]]), "");
  assert.equal(curve([[0, 0], [10, 0]]), "M0.0 0.0L10.0 0.0");
  assert.equal(curve([[0, 0], [10, 0], [20, 10]]), "M0.0 0.0Q10.0 0.0 20.0 10.0");
  assert.match(curve([[0, 0], [10, 0], [20, 10], [30, 10]]), /30\.0 10\.0$/);
});

test("the arrow stands on the line outside the ring", () => {
  assert.deepEqual(beyond([[0, 0], [0, 10], [0, 30]], [0, 0], 20), { at: [0, 30], turn: 90 });
  assert.equal(beyond([[0, 0], [0, 10]], [0, 0], 20), null);
});
