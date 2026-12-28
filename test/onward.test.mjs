import assert from "node:assert/strict";
import { test } from "node:test";
import { ahead } from "../web/onward.js";
import { beside, href, where } from "../web/place.js";
import { lessons } from "./lessons.mjs";

const all = () => true;
const kinds = (here, opened = all) => ahead(here, lessons, opened).map((place) => `${place.kind} ${href(place)}`);

test("a lesson leads to its lab and to the next lesson, and the last one to the end", () => {
  assert.deepEqual(kinds({ lesson: lessons[0] }), ["lab #/load-balancing/lab", "lesson #/circuit-breaker/1"]);
  assert.deepEqual(kinds({ lesson: lessons[0], lab: true }), ["lesson #/circuit-breaker/1"]);
  assert.deepEqual(kinds({ lesson: lessons.at(-1) }), ["lab #/transactional-outbox/lab", "end #/end"]);
});

test("a lesson with no lab leads to the next lesson alone", () => {
  const { lab, ...plain } = lessons[0];
  assert.deepEqual(ahead({ lesson: plain }, [plain, lessons[1]], all).map(href), ["#/circuit-breaker/1"]);
});

test("after the last lab comes the first lesson that nobody opened, and the end when none is left", () => {
  const last = { lesson: lessons.at(-1), lab: true };
  const only = (...ids) => ({ id }) => ids.includes(id);
  assert.deepEqual(kinds(last, only()), ["lesson #/load-balancing/1"]);
  assert.deepEqual(kinds(last, only("load-balancing")), ["lesson #/circuit-breaker/1"]);
  assert.deepEqual(kinds(last, only(...lessons.slice(0, -1).map(({ id }) => id))), ["end #/end"]);
  assert.deepEqual(kinds({ lesson: lessons[0], lab: true }, only()), ["lesson #/circuit-breaker/1"]);
});

test("the way goes through each step, each lab and the last page, and back", () => {
  const seen = [];
  for (let at = where("", lessons); at; at = beside(at, lessons, 1)) seen.push(href(at));
  const all = lessons.flatMap(({ id, steps }) => [...steps.map((_, i) => `#/${id}/${i + 1}`), `#/${id}/lab`]);
  assert.deepEqual(seen, [...all, "#/end"]);
  const back = [];
  for (let at = where("#/end", lessons); at; at = beside(at, lessons, -1)) back.unshift(href(at));
  assert.deepEqual(back, seen);
});

test("the bare address opens the story for a new visitor, and its own address always", () => {
  const front = (hash, opens) => where(hash, lessons, opens).front;
  for (const hash of ["", "#", "#/"]) assert.deepEqual([front(hash, true), front(hash, false)], ["start", undefined]);
  assert.deepEqual([front("#/start", false), front("#/end", false), front("#/circuit-breaker/2", true)], ["start", "end", undefined]);
});
