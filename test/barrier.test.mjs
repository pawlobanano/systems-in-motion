import assert from "node:assert/strict";
import { test } from "node:test";
import { MODEL, barrier } from "../web/barrier.js";
import { rival } from "./barrier-rival.mjs";
import { STEPS, TRIALS } from "./barriers.mjs";

const lang = ({ page }) => (page < 3 ? "EN" : "PL");
const own = ({ page }) => `page ${page}`;
const lists = ({ queries }) => queries.filter(({ kind }) => kind === "list");
const orders = ({ queries }) => queries.filter(({ kind }) => kind === "order");
const last = ({ requests }) => Math.max(...requests.filter(({ how }) => ["cache", "database"].includes(how)).map(({ got, sent }) => got - sent));
const near = (one, other, what) => assert.ok(Math.abs(one - other) < 0.11, `${what} ${one} ${other}`);
const WAYS = { look: 0, lift: 0, walk: 0.5, send: 0, call: 0, notice: 0.5 };

const SAME = [
  ["1-none", "6", { group: "none" }, { guard: false }],
  ["2-first", "1", {}, {}],
  ["2-nocache", "6", { cache: "none" }, { cache: false }],
  ["3-broad", "4", { key: "language" }, { key: lang }],
  ["3-right", "2", { key: "language", group: "language" }, { key: lang, group: lang }],
  ["3-narrow", "6", { group: "page" }, { group: own }],
  ["3-own", "6", { key: "page" }, { key: own }],
  ["A-1000", "6", { threshold: 1000 }, { from: 1000 }],
  ["A-2", "3", { threshold: 2 }, { from: 2 }],
  ["A-2-twice", "6", { threshold: 2, guards: 2 }, { from: 2, copies: 2 }],
  ["A-first", "1", {}, {}],
  ["A-first-twice", "2", { guards: 2 }, { copies: 2 }],
  ["B-503", "1", { hold: 0 }, { wait: 0 }],
  ["B-retry", "1", { hold: 0, again: 1 }, { wait: 0, retry: 1 }],
  ["B-short", "1", { hold: 1 }, { wait: 1 }],
  ["B-long", "1", { hold: 10 }, { wait: 10 }],
  ["C-500", "6", { fault: "error" }, { fault: "error" }],
  ["C-500-cleanup", "2", { fault: "error", cleanup: true }, { fault: "error", cleanup: true }],
  ["C-hang", "2", { fault: "hang", timeout: 5 }, { fault: "hang", hang: 12, timeout: 5 }],
  ["C-lease", "2", { fault: "hang", timeout: 30 }, { fault: "hang", hang: 40, timeout: 30, wait: 60, lease: 60 }],
  ["4-open", "1+6", { changes: [0, 10], orders: [], cooldown: 10 }, { waves: [{ t: 0 }, { t: 10 }], orders: [] }],
  ["4-closed", "1+1", { changes: [0, 10], orders: [], cooldown: 4.5 }, { waves: [{ t: 0 }, { t: 10 }], orders: [], cooldown: 3, lease: 4.5 }],
];

for (const [id, measured, mine, theirs] of SAME)
  test(`${id}: the queries of Anicetus v3.0.0, and the seconds of a second model on its own ways`, () => {
    const starts = mine.changes ?? [0];
    const asked = lists(barrier({ changes: starts, group: "one", ...mine })).map((query) => query.asked);
    assert.equal(starts.map((t, i) => asked.filter((moment) => moment >= t && moment < (starts[i + 1] ?? Infinity)).length).join("+"), measured);

    const run = barrier({ changes: starts, orders: [0.7, 4.3], cooldown: 10, group: "one", ...WAYS, ...mine });
    const other = rival({ orders: [2, 5.6], ...theirs });
    assert.equal(lists(run).length, other.queries.length);
    near(last(run), Math.max(...other.answers.filter(({ how }) => ["cache", "database"].includes(how)).map(({ after }) => after)), "last list");
    orders(run).forEach(({ waited }, i) => near(waited, other.orders[i].waited, "order"));
  });

test("three copies of the application with a cache each send 5 queries", () => assert.equal(lists(barrier({ changes: [0], group: "one", cache: "own" })).length, 5));

test("with no cache the guard still lets 6 queries pass, and the last page waits 13.9 s and not 9.4 s", () => {
  const run = barrier({ changes: [0.8], group: "one", cache: "none" });
  assert.equal(lists(run).length, 6);
  assert.deepEqual([last(run), last(barrier({ changes: [0.8] }))].map((t) => Math.round(10 * t) / 10), [13.9, 9.4]);
});

test("a shorter cooldown stops the second wave too", () => assert.equal(lists(barrier({ ...STEPS[3], cooldown: 4.5 })).filter(({ asked }) => asked > 4.8).length, 1));

test("steps 1 and 2 are equal until the barrier comes down, and the second wave of step 4 is step 1 four seconds later", () => {
  const [one, two, , four] = STEPS.map(barrier);
  for (const [i, { sent, tries }] of one.requests.entries()) assert.deepEqual([sent, tries], [two.requests[i].sent, two.requests[i].tries]);
  const second = four.requests.slice(MODEL.pages);
  one.requests.forEach(({ got, app }, i) => assert.ok(Math.abs(second[i].got - got - 4) < 1e-6 && Math.abs(second[i].app - app - 4) < 1e-6));
  assert.ok(second.every(({ stops }) => stops === undefined));
});

test("a stopped card passes only when it is chosen or released", () => {
  for (const settings of [...STEPS, ...Object.values(TRIALS)])
    for (const { stops, passes, by } of barrier(settings).requests) if (stops !== undefined && passes !== undefined) assert.ok(passes > stops && ["rests", "chosen"].includes(by));
});

test("only the story of the 30 s timeout ends before the last answer", () => {
  for (const settings of [...STEPS, ...Object.values(TRIALS)]) {
    const { requests, queries } = barrier(settings);
    const ends = [...requests, ...queries].filter(({ round }) => round !== 0).map(({ got = 0 }) => got);
    assert.equal(Math.max(...ends) > settings.length, settings.timeout === 30, `${settings.length}`);
  }
});

test("the two barriers of step 3 go up one after the other", () => assert.deepEqual(barrier(STEPS[2]).arms.filter(({ round, down }) => round === 1 && !down).map(({ t, group }) => [t, group]), [[13.6, "PL"], [14.4, "EN"]]));

test("the row at the database keeps the order of the lanes", () => assert.deepEqual(lists(barrier(STEPS[0])).filter(({ waited }) => waited).map(({ page }) => page), [0, 1, 2, 3]));
