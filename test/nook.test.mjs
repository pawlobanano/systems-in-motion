import assert from "node:assert/strict";
import { test } from "node:test";
import { nook } from "../web/nook.js";

const room = { left: 0, top: 0, right: 400, bottom: 400 };

test("the line stands under the thing", () => {
  assert.deepEqual(nook([200, 200], 30, [100, 30], room, []), [150, 240]);
});

test("the line goes over the thing when a name is under it", () => {
  assert.deepEqual(nook([200, 200], 30, [100, 30], room, [{ left: 160, right: 240, top: 250, bottom: 280 }]), [150, 130]);
});

test("the line stays in the scene", () => {
  assert.deepEqual(nook([390, 200], 30, [100, 30], room, []), [290, 240]);
  assert.deepEqual(nook([200, 380], 30, [100, 30], room, []), [150, 310]);
});

test("with no free place the line covers the least, and never the thing", () => {
  const wall = [{ left: 0, right: 400, top: 0, bottom: 230 }, { left: 0, right: 200, top: 230, bottom: 400 }];
  assert.deepEqual(nook([200, 200], 30, [100, 30], room, wall), [240, 235]);
  assert.deepEqual(nook([380, 200], 30, [100, 30], room, [{ left: 0, right: 400, top: 235, bottom: 400 }, { left: 0, right: 400, top: 0, bottom: 165 }]), [240, 185]);
});

test("the line covers a part of a shape before it covers a name", () => {
  const shape = { left: 100, right: 300, top: 235, bottom: 400 };
  const name = { name: true, left: 100, right: 300, top: 140, bottom: 160 };
  assert.deepEqual(nook([200, 200], 30, [100, 30], { ...room, left: 100, right: 300 }, [shape, name]), [150, 240]);
});
