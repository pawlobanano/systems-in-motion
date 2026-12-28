import assert from "node:assert/strict";
import { test } from "node:test";
import { large, pick, slide } from "../web/spread.js";

const box = (left, top, width = 10, height = 10) => ({ left, top, right: left + width, bottom: top + height });
const apart = [box(0, 0), box(40, 0)];
const close = [box(0, 0), box(5, 5)];
const shows = (tags, distance = 100) => () => ({ tags, distance });

function trials(lists, distances = []) {
  const asked = [];
  const trial = (spread) => {
    const tags = lists[asked.push(spread) - 1];
    return tags && { tags, distance: distances[asked.length - 1] ?? 100 };
  };
  return { asked, trial };
}

test("the larger scene wins only when its camera comes clearly nearer", () => {
  const chosen = (...distances) => large([1, "beside"], (spread) => ({ distance: distances[spread === 1 ? 0 : 1] }));
  assert.deepEqual([chosen(100, 80), chosen(100, 90), chosen(100, 130)], ["beside", 1, 1]);
  assert.equal(large([1, "beside"], () => undefined), 1);
});

test("the first spread whose label boxes stay apart wins", () => {
  const { asked, trial } = trials([close, apart, apart]);
  assert.equal(pick([1, 1.25, 1.5], trial), 1.25);
  assert.deepEqual(asked, [1, 1.25]);
});

test("the last spread wins when each spread moves the label boxes farther apart and none is enough", () => {
  const { asked, trial } = trials([close, [box(0, 0), box(9, 0)], [box(0, 0), box(12, 0)]]);
  assert.equal(pick([1, 1.25, 1.5], trial), 1.5);
  assert.deepEqual(asked, [1, 1.25, 1.5]);
});

test("a spread that moves the label boxes no farther apart ends the choice", () => {
  const { asked, trial } = trials([close, [box(0, 0), box(9, 0)], [box(0, 0), box(9.5, 0)], apart]);
  assert.equal(pick([1, 1.25, 1.5, 1.75], trial), 1.25);
  assert.deepEqual(asked, [1, 1.25, 1.5]);
});

test("a choice over the whole list goes on and ends with the last spread", () => {
  const same = [box(0, 0), box(9, 0)];
  assert.equal(pick([1, 1.25, 1.5], shows(same), true), 1.5);
  assert.equal(pick([1, 1.25, 1.5], trials([close, same, same, apart]).trial, true), 1.5);
  assert.equal(pick([1, 1.25, 1.5, 1.75], trials([close, close, close, apart]).trial, true), 1.75);
});

test("a spread that leaves the scene less than 0.85 of its first size ends the choice, but not over the whole list", () => {
  const far = () => trials([close, [box(0, 0), box(9, 0)], apart], [100, 117, 118]);
  assert.equal(pick([1, 1.25, 1.5], far().trial), 1.25);
  assert.equal(pick([1, 1.25, 1.5], far().trial, true), 1.5);
});

test("a trial with no boxes ends the choice", () => {
  const { asked, trial } = trials([close, null, apart]);
  assert.equal(pick([1, 1.25, 1.5], trial), 1);
  assert.deepEqual(asked, [1, 1.25]);
});

test("boxes exactly 4 px apart pass, and boxes closer than that fail", () => {
  assert.equal(pick([1, 2], shows([box(0, 0), box(14, 0)])), 1);
  assert.equal(pick([1, 2], shows([box(0, 0), box(0, 14)])), 1);
  assert.equal(pick([1, 2], trials([[box(0, 0), box(13.5, 0)], apart]).trial), 2);
  assert.equal(pick([1, 2], trials([[box(0, 0), box(0, 13.5)], apart]).trial), 2);
  assert.equal(pick([1, 2], shows([box(0, 0), box(13.5, 14)])), 1);
});

test("every pair of boxes counts, and a list with fewer than two boxes passes", () => {
  assert.equal(pick([1, 2], trials([[box(0, 0), box(40, 0), box(5, 12)], apart]).trial), 2);
  assert.equal(pick([1, 2], shows([box(0, 0)])), 1);
  assert.equal(pick([1, 2], shows([])), 1);
});

test("a scene clear of the corner stays in the middle", () => {
  assert.equal(slide([box(0, 0), box(100, 0), box(0, 100)], { left: 50, top: 50 }, [20, 20]), 0);
});

test("a scene slides by the share of its spare room that takes each part out of the corner on one side", () => {
  assert.equal(slide([box(45, 45)], { left: 50, top: 50 }, [20, 10]), 0.25);
  assert.equal(slide([box(45, 45), box(48, 60)], { left: 50, top: 50 }, [20, 10]), 0.4);
  assert.equal(slide([box(45, 45)], { left: 50, top: 50 }, [0, 10]), 0.5);
});

test("a share over 1 tells that the scene is too large to leave the corner", () => {
  assert.ok(slide([box(80, 80)], { left: 50, top: 50 }, [20, 10]) > 1);
});
