import assert from "node:assert/strict";
import { test } from "node:test";
import { lessons } from "./lessons.mjs";

const MOST = 88;

const count = (body) => [body].flat().join(" ").split(/\s+/).filter((word) => word && !/^[–—-]$/.test(word)).length;

test("the body of each step has at most 88 Polish words", () => {
  const long = lessons.flatMap(({ id, steps }) => steps.map(({ body }, index) => [`${id} ${index + 1}`, count(body.pl)])).filter(([, words]) => words > MOST);
  assert.deepEqual(long, []);
});
