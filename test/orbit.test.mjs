import assert from "node:assert/strict";
import { test } from "node:test";
import { damping, orbit, swing } from "../web/orbit.js";

const DT = 1 / 60;
const FRAME = 1 / 60;
const SLACK = 0.08;
const still = (o, azimuth, distance = 40, polar = 1) => o.settle(DT, false, false, azimuth, polar, distance);
const moving = (o, azimuth, { dt = DT, gliding = false, distance = 40, polar = 1 } = {}) => o.settle(dt, true, gliding, azimuth, polar, distance);

function framed(distance = 40, azimuth = 0, polar = 1) {
  const o = orbit();
  o.framed(distance, azimuth, polar);
  return o;
}

function turned(azimuth = 0.5, slack = SLACK) {
  const o = framed();
  o.start(0, 1, slack);
  moving(o, azimuth);
  o.end();
  return o;
}

test("a tap gives no refit", () => {
  const o = framed();
  o.start(0, 1, SLACK);
  o.end();
  assert.equal(still(o, 0), false);
});

test("a turn gives one refit when the scene stops", () => {
  const o = framed();
  o.start(0, 1, SLACK);
  assert.equal(moving(o, 0.3), false);
  assert.equal(still(o, 0.3), false);
  o.end();
  assert.equal(moving(o, 0.6), false);
  assert.equal(still(o, 0.6), true);
  assert.equal(still(o, 0.6), false);
});

test("a tilt counts as a turn, and the heading wraps at the back of the scene", () => {
  const tilted = framed();
  tilted.start(0, 1, SLACK);
  tilted.end();
  assert.equal(still(tilted, 0, 40, 0.8), true);
  const far = framed(40, 3.1);
  far.start(3.1, 1, SLACK);
  far.end();
  assert.equal(still(far, -3.1), true);
  const near = framed(40, 3.13);
  near.start(3.13, 1, SLACK);
  near.end();
  assert.equal(still(near, -3.13), false);
});

test("a finger that moves less than the slack of the press is not a turn", () => {
  assert.equal(still(turned(0.06), 0.06), false);
  assert.equal(still(turned(0.1), 0.1), true);
  assert.equal(still(turned(0.1, 0.2), 0.1), false);
  assert.equal(still(turned(0.06), 0.06, 40, 1.06), true);
  assert.equal(still(turned(0.05), 0.05, 40, 1.05), false);
});

test("the refit starts when the heading moves under 0.02 rad each second", () => {
  assert.equal(moving(turned(), 0.5004), false);
  assert.equal(moving(turned(), 0.5003), true);
  assert.equal(moving(turned(), 0.5004, { dt: 2 * DT }), true);
});

test("the refit waits for the end of a glide, also when the camera is still", () => {
  const o = turned();
  assert.equal(moving(o, 0.5001, { gliding: true }), false);
  assert.equal(o.settle(DT, false, true, 0.5001, 1, 40), false);
  assert.equal(still(o, 0.5001), true);
});

test("a pinch keeps the zoom when the last finger drifts", () => {
  const o = framed();
  o.start(0, 1, SLACK);
  o.start(0, 1, SLACK);
  moving(o, 0, { distance: 22 });
  o.start(0, 1, SLACK);
  moving(o, 0.2, { distance: 22 });
  o.end();
  assert.equal(still(o, 0.2, 22), false);
});

test("a distance change of 0.01 is a zoom", () => {
  assert.equal(still(turned(), 0.5, 40.012), false);
  assert.equal(still(turned(), 0.5, 40.008), true);
});

test("after a zoom a turn gives no refit until the next framing", () => {
  const o = framed();
  o.start(0, 1, SLACK);
  o.end();
  assert.equal(still(o, 0, 22), false);
  o.start(0, 1, SLACK);
  o.end();
  assert.equal(still(o, 0.6, 22), false);
  o.framed(30, 0.6, 1);
  o.start(0.6, 1, SLACK);
  o.end();
  assert.equal(still(o, 1.2, 30), true);
});

test("small zoom steps add up to a zoom", () => {
  const o = framed(20);
  for (let i = 1; i <= 4; i++) {
    o.start(0, 1, SLACK);
    o.end();
    assert.equal(still(o, 0, 20 - i * 0.004), false);
  }
  o.start(0, 1, SLACK);
  o.end();
  assert.equal(still(o, 0.6, 19.984), false);
});

test("a turn that starts during a glide refits at the end of the glide", () => {
  const o = framed(30);
  o.start(0, 1, SLACK);
  moving(o, 0.3, { gliding: true, distance: 36 });
  o.end();
  assert.equal(moving(o, 0.5, { gliding: true, distance: 32 }), false);
  assert.equal(still(o, 0.5, 30), true);
});

test("a view reset in a press gives no second refit, and the next turn refits", () => {
  const o = framed();
  o.start(0.6, 1, SLACK);
  o.end();
  o.framed(30, 0.6, 0.9);
  assert.equal(o.settle(DT, false, true, 0.6, 1, 40), false);
  assert.equal(still(o, 0.6, 30, 0.9), false);
  o.start(0.6, 0.9, SLACK);
  o.end();
  assert.equal(still(o, 1.4, 30, 0.9), true);
});

test("a framing during a turn counts only the turn after it", () => {
  const short = framed();
  short.start(0, 1, SLACK);
  moving(short, 0.5);
  short.framed(30, 0.5, 1);
  short.end();
  assert.equal(still(short, 0.52, 30), false);
  const long = framed();
  long.start(0, 1, SLACK);
  moving(long, 0.5);
  long.framed(30, 0.5, 1);
  long.end();
  assert.equal(still(long, 0.9, 30), true);
});

test("a press during the inertia keeps the heading of the first turn", () => {
  const o = framed();
  o.start(0, 1, SLACK);
  moving(o, 0.3);
  o.end();
  assert.equal(moving(o, 0.5), false);
  o.start(0.5, 1, SLACK);
  o.end();
  assert.equal(still(o, 0.5), true);
});

test("a zoom leaves the fit only when the gesture ends", () => {
  const o = framed();
  o.start(0, 1, SLACK);
  assert.equal(o.loose(FRAME, 44, false), false);
  o.end();
  assert.equal(o.loose(FRAME, 44, false), true);
  assert.equal(o.loose(FRAME, 36, false), true);
});

test("a wheel step leaves the fit at once", () => {
  const o = framed();
  assert.equal(o.loose(FRAME, 41, false), true);
});

test("a pinch that ends at the fit stays on the fit", () => {
  const o = framed();
  o.start(0, 1, SLACK);
  o.end();
  assert.equal(o.loose(FRAME, 40.005, false), false);
  assert.equal(o.loose(FRAME, 40, false), false);
});

test("a view off the fit stays off during a turn", () => {
  const o = framed();
  assert.equal(o.loose(FRAME, 44, false), true);
  o.start(0, 1, SLACK);
  assert.equal(o.loose(FRAME, 44, true), true);
  assert.equal(o.loose(0.3, 40, true), false);
  assert.equal(o.loose(FRAME, 44, false), false);
});

test("a shown button stays through a short crossing of the fit", () => {
  const o = framed();
  assert.equal(o.loose(FRAME, 44, false), true);
  assert.equal(o.loose(FRAME, 40, true), true);
  assert.equal(o.loose(FRAME, 36, true), true);
  assert.equal(o.loose(FRAME, 40, true), true);
  assert.equal(o.loose(0.3, 40, true), false);
});

test("a new framing at the zoomed distance puts the view back on the fit", () => {
  const o = framed();
  assert.equal(o.loose(FRAME, 44, true), true);
  o.framed(44, 0, 1);
  assert.equal(o.loose(FRAME, 44, true), false);
});

test("the zoom is the ratio of the distance to the fit, and 0 at the fit or before a framing", () => {
  assert.equal(orbit().zoom(30), 0);
  assert.equal(framed(40).zoom(40.008), 0);
  assert.equal(framed(40).zoom(30), 0.75);
  assert.equal(framed(40).zoom(60), 1.5);
});

test("the inertia of a turn keeps the same share of its speed after the same time at every frame rate", () => {
  const kept = (fps, seconds) => (1 - damping(1 / fps)) ** (fps * seconds);
  assert.ok(Math.abs(damping(1 / 120) - 0.07) < 1e-12);
  for (const fps of [30, 60, 144]) assert.ok(Math.abs(kept(fps, 0.25) - kept(120, 0.25)) < 1e-12, `${fps}`);
});

test("a frame of no time does not end a turn", () => {
  const o = framed();
  o.start(0, 1, SLACK);
  o.end();
  assert.equal(o.settle(0, false, false, 0.5, 1, 40), false);
  assert.equal(still(o, 0.5), true);
});

test("a view that two fingers moved is off the fit, and a turn does not bring it back", () => {
  const o = framed();
  assert.equal(o.away(40, 0.5), true);
  assert.equal(o.away(40, 0), false);
  assert.equal(o.loose(FRAME, 40, false, 0.5), true);
  o.start(0, 1, SLACK);
  o.end();
  assert.equal(o.settle(DT, false, false, 0.6, 1, 40, 0.5), false);
});

test("a turn home goes the short way round and gives each share its part", () => {
  const near = (a, b) => a.forEach((x, i) => assert.ok(Math.abs(x - b[i]) < 1e-9, `${a} ${b}`));
  near(swing([1, 1], [0, 0.8], 0.25), [0.75, 0.95]);
  near(swing([3, 1], [-3, 1], 0.5), [Math.PI, 1]);
  near(swing([-3, 1], [3, 1], 1), [3 - 2 * Math.PI, 1]);
});
