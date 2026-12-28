import assert from "node:assert/strict";
import { test } from "node:test";
import { Haze, fogRange } from "../web/haze.js";

const ease = (t) => t * t * (3 - 2 * t);

const placed = (edge, span) => {
  const range = { x: 0, y: 0 };
  const haze = new Haze(range);
  haze.fit(edge);
  haze.aim(span, { duration: 1, curve: ease });
  return [haze, range];
};

test("the haze starts at the bottom of the framed area and ends at the canvas top", () => {
  const [, range] = placed({ top: 60, height: 405, ratio: 2 }, [60 + 317, 60]);
  assert.equal(range.x, (405 - 317) * 2);
  assert.equal(range.y, 405 * 2);
});

test("the haze glides with the same duration and curve as the camera", () => {
  const [haze, range] = placed({ top: 0, height: 400, ratio: 1 }, [300, 0]);
  haze.aim([200, 0], { duration: 1, curve: ease });
  assert.equal(range.x, 100);
  haze.step(0.25);
  assert.ok(Math.abs(range.x - (100 + 100 * ease(0.25))) < 1e-9);
  haze.step(0.75);
  assert.equal(range.x, 200);
  haze.step(1);
  assert.equal(range.x, 200);
});

test("the haze moves from the first frame of a glide and lands on its last frame", () => {
  const [haze, range] = placed({ top: 0, height: 400, ratio: 1 }, [300, 0]);
  const curve = (t) => t * t;
  haze.aim([140, 0], { duration: 0.5, curve });
  for (let frame = 1; frame <= 8; frame++) {
    haze.step(0.0625);
    assert.equal(range.x, 100 + 160 * curve(frame / 8));
  }
  haze.step(0.0625);
  assert.equal(range.x, 260);
});

test("the haze stays put when the frame does not change", () => {
  const [haze, range] = placed({ top: 0, height: 400, ratio: 1 }, [300, 0]);
  haze.aim([300, 0], { duration: 1, curve: ease });
  haze.step(0.5);
  assert.equal(range.x, 100);
});

test("a new aim during a glide does not move the haze in that frame", () => {
  const [haze, range] = placed({ top: 0, height: 400, ratio: 1 }, [300, 0]);
  haze.aim([200, 0], { duration: 1, curve: ease });
  haze.step(0.5);
  const at = range.x;
  haze.aim([350, 0], { duration: 1, curve: ease });
  assert.equal(range.x, at);
  haze.step(1 / 60);
  assert.ok(Math.abs(range.x - at) < 1);
});

test("the haze jumps when nothing is drawn and finishes a glide on demand", () => {
  const [haze, range] = placed({ top: 0, height: 400, ratio: 1 }, [300, 0]);
  haze.aim([200, 0], { duration: 1, curve: ease, now: true });
  assert.equal(range.x, 200);
  haze.aim([100, 0], { duration: 1, curve: ease });
  haze.finish();
  assert.equal(range.x, 300);
});

test("a finished glide leaves nothing to move", () => {
  const [haze, range] = placed({ top: 0, height: 400, ratio: 1 }, [300, 0]);
  haze.aim([200, 0], { duration: 1, curve: ease });
  haze.finish();
  for (let frame = 0; frame < 60; frame++) haze.step(1 / 60);
  assert.equal(range.x, 200);
});

test("a chain of window resizes puts the haze on the last frame at once", () => {
  const [haze, range] = placed({ top: 0, height: 900, ratio: 2 }, [772, 0]);
  for (const [height, bottom] of [[880, 700], [860, 640], [840, 600], [820, 560], [800, 520]]) {
    haze.fit({ top: 0, height, ratio: 2 });
    haze.aim([bottom, 0], { duration: 0.5, curve: ease });
    haze.finish();
    assert.equal(range.x, (height - bottom) * 2);
    assert.equal(range.y, height * 2);
    haze.step(1 / 60);
  }
  for (let frame = 0; frame < 60; frame++) haze.step(1 / 60);
  assert.equal(range.x, 560);
  assert.equal(range.y, 1600);
});

test("the haze keeps its place on the page when the canvas moves", () => {
  const [haze, range] = placed({ top: 0, height: 400, ratio: 2 }, [300, 0]);
  haze.fit({ top: 50, height: 350, ratio: 2 });
  assert.equal(range.x, 200);
  assert.equal(range.y, 800);
});

test("no fog starts past the far plane", () => {
  const [near, far] = fogRange(null, 400);
  assert.ok(near >= 400 && far > near);
  assert.deepEqual(fogRange([-2, 53], 400), [-2, 53]);
});

test("a push puts its share in the place of the clock, and a push that goes back leaves the haze as it was", () => {
  const [haze, range] = placed({ top: 0, height: 400, ratio: 1 }, [300, 0]);
  const back = haze.lend();
  haze.aim([200, 0], { duration: 1, curve: ease });
  haze.steer(0.5);
  haze.step(1);
  assert.equal(range.x, 150);
  back();
  haze.step(1);
  assert.equal(range.x, 100);
  haze.aim([200, 0], { duration: 1, curve: ease });
  haze.steer(0.5);
  haze.steer(null);
  assert.equal(range.x, 200);
});

test("an aim back to the start of a running glide ends at the start", () => {
  const [haze, range] = placed({ top: 0, height: 400, ratio: 1 }, [300, 0]);
  haze.aim([200, 0], { duration: 1, curve: ease });
  haze.aim([300, 0], { duration: 1, curve: ease });
  haze.step(1);
  assert.equal(range.x, 100);
});
