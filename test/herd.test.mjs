import assert from "node:assert/strict";
import { test } from "node:test";
import { within } from "../web/agenda.js";
import { MODEL, dice, herd } from "../web/herd.js";
import { SEED, STEPS, TRIALS, back, results, trials } from "./herds.mjs";
import { rival } from "./herd-rival.mjs";

const runs = STEPS.map(herd);
const every = [...STEPS, ...Object.values(TRIALS)].map(herd);
const totals = (settings) => { const { asked, stood, delayed, stale, buyer, order } = results(settings); return [asked, stood, delayed, stale, buyer, order]; };

test("the totals of the four steps, and the last answer of each half of step 4", () => {
  assert.deepEqual(STEPS.map(totals), [[4, 4, 1, 0, 4.8, 1.8], [1, 4, 0, 0, 3.8, 0], [1, 0, 0, 4, 0, 0], [0, 0, 1, 0, 0, 2.2]]);
  assert.deepEqual(results(STEPS[3]).last, [5.6, 8.3]);
});

test("steps 1 to 3 have the same buyers, orders and expiry", () => {
  for (const { lists, orders, fresh } of STEPS.slice(1, 3)) assert.deepEqual([lists, orders, fresh], [STEPS[0].lists, STEPS[0].orders, STEPS[0].fresh]);
});

test("no list query leaves while the cache has a fresh list", () => {
  for (const { shelf, queries } of every) for (const { asked, kind } of queries) if (kind === "list") assert.notEqual(shelf.findLast(({ t }) => t <= asked - 1e-6)?.state ?? "empty", "fresh");
});

test("the rule keeps one list query at a time when nothing hangs", () => {
  for (const { queries } of runs.slice(1, 3)) {
    const lists = queries.filter(({ kind }) => kind === "list");
    for (const one of lists) assert.ok(lists.every((other) => other === one || !within(one.asked, other.asked, other.home)));
  }
});

test("each list that is stored expires in its turn, and the rule then starts again", () => {
  const twice = { lists: [1, 3, 4, 30, 31], fresh: 2.6, length: 40 };
  const counts = (more) => { const { asked, stood, stale } = results({ ...twice, ...more }); return [asked, stood, stale]; };
  assert.deepEqual([counts({}), counts({ rule: "one" }), counts({ rule: "one", old: 10 })], [[4, 4, 0], [2, 4, 0], [2, 2, 2]]);
  const { shelf } = herd({ ...twice, rule: "one", old: 10 });
  assert.deepEqual(shelf.filter(({ t }) => t < 40).map(({ t, state, name }) => [t, state, name]), [[0, "fresh", "12:00"], [2.6, "old", "12:00"], [6.8, "fresh", "12:01"], [16.8, "old", "12:01"], [26.8, "empty", undefined], [33.8, "fresh", "12:02"]]);
});

test("no list of a step or of a trial expires a second time in the story", () => {
  for (const { shelf, length } of every) assert.ok(shelf.filter(({ t, state }, i) => state !== "fresh" && shelf[i - 1]?.state === "fresh" && t < length).length <= 1);
});

test("each setting of the herd lab has an id of its own", () => assert.equal(Object.keys(TRIALS).length, trials.length));

test("each answer is home before the light goes down, and no still picture is so late", () => {
  for (const { requests, length } of every) for (const { got } of requests) assert.ok(got <= length - 0.6);
  for (const { still, length } of STEPS) assert.ok(still < length - 0.6);
});

test("in step 4 nobody asks while the database is away, and the second half has no row", () => {
  const { requests, queries, breaks } = runs[3];
  for (const { at, lost } of requests) if (lost !== undefined) assert.ok(at >= breaks.find(({ t }) => t === lost).back);
  assert.equal(Math.max(...queries.filter(({ at }) => at > 8.4).map(({ waited }) => waited)), 0);
});

test("a hang, a limit, a timeout and a spread give the numbers of the trials", () => {
  const rows = (...names) => names.map((name) => { const { asked, delayed, order } = results(TRIALS[name]); return [asked, delayed, order]; });
  assert.deepEqual(rows("step", "longer", "single", "places"), [[4, 2, 1.8], [4, 2, 1.8], [1, 0, 0], [4, 0, 0]]);
  assert.deepEqual(rows("free", "all", "one", "stop"), [[1, 0, 0], [4, 2, 3.4], [2, 1, 1.8], [2, 0, 0]]);
  assert.deepEqual(rows("same", "later", "short", "wide"), [[0, 1, 2.4], [0, 1, 2.4], [0, 1, 1.2], [0, 0, 0.4]]);
  assert.deepEqual(["same", "later", "short", "wide"].map((name) => results(TRIALS[name]).last[0]), [5.6, 7.6, 6.5, 8.3]);
});

test("the seed of step 4 is a clear case and not a rare one", () => {
  const late = Array.from({ length: 1000 }, (_, i) => results(back({ spread: 5, seed: i + 1 })).delayed).filter(Boolean).length;
  assert.equal(results(back({ spread: 5, seed: SEED })).delayed, 0);
  assert.ok(late < 150, String(late));
});

test("a second model, written only from the words of the lesson, agrees on random arrivals, also after a second expiry", () => {
  for (let seed = 1; seed <= 1000; seed++) {
    const roll = dice(seed);
    const [lists, orders] = [[], []];
    for (let t = 0; (t -= Math.log(1 - roll())) < 40; ) lists.push(Math.round(t * 1000) / 1000);
    for (let t = 1; t < 40; t += 2) orders.push(Math.round((t + roll()) * 1000) / 1000);
    for (const [rule, old] of [["each", 0], ["one", 0], ["one", 10]]) {
      const { asked, stood, stale, buyer, order } = results({ lists, orders, fresh: 2.6, rule, old, length: 60 });
      const other = rival({ lists, orders, expiry: 2.6, share: rule === "one", grace: old, life: MODEL.life });
      assert.deepEqual([asked, stood, stale, buyer, order], [other.queries, other.stood, other.old, Math.max(0, ...other.listWait), Math.max(0, ...other.orderWait)], `${seed} ${rule} ${old}`);
    }
  }
});
