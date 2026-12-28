import "./three.mjs";
import assert from "node:assert/strict";
import { test } from "node:test";

const { WebGLRenderTarget } = await import("three");
const { samples, Smooth } = await import("../web/smooth.js");

const renderer = { getPixelRatio: () => 1, getRenderTarget: () => null, setRenderTarget() {} };

test("a desktop smooths the edges, a phone does not", () => {
  assert.equal(samples(true, 2), 0);
  assert.equal(samples(false, 1), 4);
  assert.equal(samples(false, 2), 2);
});

test("each frame starts in the buffer with samples", () => {
  const smooth = new Smooth(renderer, new WebGLRenderTarget(4, 4), () => false);
  const seen = [];
  smooth.addPass({ enabled: true, needsSwap: true, setSize() {}, render: (own, write, read) => seen.push(read.samples, write.samples) });
  smooth.render(0);
  smooth.render(0);
  assert.deepEqual(seen, [4, 0, 4, 0]);
  smooth.setPixelRatio(2);
  smooth.render(0);
  assert.deepEqual(seen.slice(4), [2, 0]);
});
