import assert from "node:assert/strict";
import { test } from "node:test";
import { SNAP, pulser } from "../web/pulser.js";

const run = (look, frames, hitAt = 0) => {
  const material = { emissiveIntensity: 0 };
  const pulse = pulser(material, 3);
  const out = [];
  for (let k = 0; k < frames; k++) {
    if (k === hitAt) pulse.hit(1.5);
    pulse.tick(1 / 60, 0, look);
    out.push(material.emissiveIntensity);
  }
  return out;
};

test("a pulser without lag jumps on a hit and decays at the base rate", () => {
  const out = run(SNAP, 30);
  for (let k = 0; k < 30; k++) assert.ok(Math.abs(out[k] - (3 + 1.5 * Math.exp((-4 * (k + 1)) / 60))) < 1e-12);
});

test("a pulser without lag is the default", () => {
  assert.deepEqual(run(undefined, 20), run(SNAP, 20));
});

test("a pulser with lag eases in and returns to rest", () => {
  const out = run([3, 0.04, 8], 240);
  const peak = out.indexOf(Math.max(...out));
  assert.ok(peak >= 3, `peak at frame ${peak}`);
  for (let k = 1; k <= peak; k++) assert.ok(out[k] > out[k - 1]);
  assert.ok(out[0] - 3 < (out[peak] - 3) / 2);
  assert.ok(out.at(-1) - 3 < 0.01);
});

test("extra light adds to the pulse", () => {
  const material = { emissiveIntensity: 0 };
  pulser(material, 2).tick(1 / 60, 0.5);
  assert.equal(material.emissiveIntensity, 2.5);
});

test("a time without lag leaves no stored lift", () => {
  const material = { emissiveIntensity: 0 };
  const pulse = pulser(material, 3);
  const eased = [3, 0.04, 8];
  for (let k = 0; k < 120; k++) {
    if (k % 10 === 0) pulse.hit(1.5);
    pulse.tick(1 / 60, 0, eased);
  }
  for (let k = 0; k < 600; k++) pulse.tick(1 / 60, 0, SNAP);
  for (let k = 0; k < 60; k++) {
    pulse.tick(1 / 60, 0, eased);
    assert.ok(material.emissiveIntensity - 3 < 0.01);
  }
});
