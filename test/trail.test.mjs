import assert from "node:assert/strict";
import { test } from "node:test";
import { lessons } from "./lessons.mjs";
import { trail } from "../web/trail.js";

const [lesson] = lessons;

function memory(items = {}) {
  const store = { getItem: (key) => items[key] ?? null, setItem: (key, value) => (items[key] = value) };
  return () => store;
}

test("the next visit has the last step or lab of the visit before", () => {
  const store = memory();
  const way = trail(lessons, store);
  assert.equal(way.last(), "");
  for (const here of [{ lab: false, lesson, index: 2 }, { lab: true, lesson, index: 0 }]) {
    way.keep(here);
    assert.equal(way.last(), trail(lessons, store).last());
  }
  assert.equal(way.last(), `#/${lesson.id}/lab`);
});

test("a saved place that the course does not have is no place", () => {
  for (const place of ["#/gone/1", `#/${lesson.id}/99`, "x"]) assert.equal(trail(lessons, memory({ "sim:place": place })).last(), "", place);
});

test("a step is read when the reader opens it, and a lab is no step", () => {
  const store = memory();
  const [one, two] = [trail(lessons, store), trail(lessons, store)];
  one.keep({ lab: false, lesson, index: 1 });
  one.keep({ lab: true, lesson, index: 0 });
  assert.deepEqual(one.read(lesson), [false, true, false]);
  two.keep({ lab: false, lesson, index: 0 });
  assert.deepEqual(trail(lessons, store).read(lesson), [true, true, false]);
  assert.ok(trail(lessons, store).read(lessons[1]).every((read) => !read));
});

test("the place stays for the visit when the browser saves nothing", () => {
  const way = trail(lessons, () => { throw new Error("denied"); });
  way.keep({ lab: false, lesson, index: 1 });
  assert.equal(way.last(), `#/${lesson.id}/2`);
});
