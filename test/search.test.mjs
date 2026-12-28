import assert from "node:assert/strict";
import { test } from "node:test";
import { course, lessons } from "./lessons.mjs";
import { find } from "../web/search.js";

const hits = (query, list = course) => find(list, query).flatMap(({ hits }) => hits).map(({ lesson, step }) => [lesson.id, step + 1]);

test("an empty query gives each lesson in the order of the course", () => {
  for (const query of ["", " ", "–"]) assert.deepEqual(hits(query), lessons.map(({ id }) => [id, 0]));
});

test("a word of the lesson text opens its step", () => {
  const found = { jitter: "thundering-herd", fallback: "circuit-breaker", queue: "load-balancing", idempotent: "transactional-outbox", "dual write": "transactional-outbox", stampede: "thundering-herd" };
  for (const [query, id] of Object.entries(found)) {
    const [, step] = hits(query).find(([lesson]) => lesson === id) ?? [];
    assert.ok(step > 0, query);
  }
});

test("a word outside the text finds the lesson that names it", () => {
  assert.deepEqual(hits("bezpiecznik"), [["circuit-breaker", 0]]);
  assert.deepEqual(hits("BEZPIECZ"), [["circuit-breaker", 0]]);
});

test("a hit in a title comes before a hit in a text", () => {
  const lesson = (id, title, body) => ({ id, title, steps: [{ title: "one", body }, { title: id === "step" ? "cache" : "two", body: "" }] });
  const list = [{ title: "A", lessons: [lesson("text", "x", "a cache"), lesson("step", "y", "")] }, { title: "B", lessons: [lesson("name", "Cache", "")] }];
  assert.deepEqual(hits("cache", list), [["name", 0], ["step", 2], ["text", 1]]);
});

test("a word matches from its first letter, with no accents and no signs", () => {
  assert.deepEqual(hits("half-open"), hits("half open"));
  assert.deepEqual(hits("niezawodnosc"), hits("Niezawodność"));
  assert.deepEqual(hits("alancing"), []);
  assert.deepEqual(hits("xyz"), []);
});
