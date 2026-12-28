import assert from "node:assert/strict";
import { test } from "node:test";
import { agenda } from "../web/agenda.js";
import { bays } from "../web/bays.js";

function run(places, ...times) {
  const { plan, drain } = agenda();
  const enter = bays({ places, plan });
  const done = [];
  const queries = times.map(([t, time]) => {
    const query = { time, done: (now) => done.push(now) };
    enter(query, t);
    return query;
  });
  drain();
  return { done, queries };
}

test("a query takes the first free place, and the next one waits for the end of the first that ends", () => {
  const { queries, done } = run(2, [1, 2], [1.5, 0.6], [1.6, 1]);
  assert.deepEqual(queries.map(({ at, turn, place, enter, waited, ends }) => [at, turn, place, enter, waited, ends]), [[1, 0, 0, 1, 0, 3], [1.5, 1, 1, 1.5, 0, 2.1], [1.6, 2, 1, 2.1, 0.5, 3.1]]);
  assert.deepEqual(done, [2.1, 3, 3.1]);
});

test("a place that gets free at a moment serves a query that comes at the same moment", () => {
  const { queries } = run(1, [0, 1], [1, 1]);
  assert.deepEqual(queries.map(({ waited }) => waited), [0, 0]);
});
