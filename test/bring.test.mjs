import assert from "node:assert/strict";
import { test } from "node:test";
import { bring } from "../web/bring.js";

function shelf(t) {
  const asks = [];
  const seen = [];
  const states = [];
  t.mock.method(console, "warn", () => {});
  const own = bring((lesson) => new Promise((done, fail) => asks.push({ lesson, done, fail })), () => states.push(own.state()));
  return { asks, own, seen, states, ask: (lesson) => own.ask(lesson, () => seen.push(lesson)) };
}

test("a lesson shows when it is there", async (t) => {
  const { asks, seen, states, ask } = shelf(t);
  const shown = ask("herd");
  asks[0].done();
  await shown;
  assert.deepEqual([seen, states], [["herd"], ["waits", ""]]);
});

test("a lesson that does not come says so and does not show", async (t) => {
  const { asks, own, seen, states, ask } = shelf(t);
  const missed = ask("herd");
  asks[0].fail(new Error("no network"));
  await missed;
  own.drop();
  assert.deepEqual([seen, states], [[], ["waits", "failed", ""]]);
});

test("a reader who goes to another place sees no lesson from before", async (t) => {
  const { asks, own, seen, ask } = shelf(t);
  const [first, second] = [ask("herd"), ask("guard")];
  asks[1].done();
  asks[0].done();
  await Promise.all([first, second]);
  const third = ask("breaker");
  own.drop();
  asks[2].fail(new Error("no network"));
  await third;
  assert.deepEqual([seen, own.state()], [["guard"], ""]);
});
