import assert from "node:assert/strict";
import { test } from "node:test";
import { poseAt } from "../web/moment.js";
import { outage } from "../web/outage.js";
import { STEPS, second, totals, trials } from "./outages.mjs";

const runs = STEPS.map(({ settings }) => outage(settings));
const [silence, opens, trial, copies] = runs;
const marks = (row) => row.map((good) => (good ? "✓" : "✕")).join("");
const rows = ({ turns }, copy) => turns.filter((turn) => turn.copy === copy && turn.why !== "start").map(({ t, why, row }) => `${t} ${why} ${marks(row)}`);
const ends = (run) => { const { waited, needless } = totals(run); return [waited, needless]; };
const LAB = trials.map(({ settings }) => settings);
const guarded = trials.find(({ name }) => name === "places short-breaker").settings;
const SLOW = { ...guarded, timeout: 5, answer: 4, silent: [99, 99] };
const times = (length) => Array.from({ length: Math.round(length * 20) }, (_, i) => i / 20);

test("steps 1 and 2 are the same until the breaker opens", () => {
  const opening = opens.turns.find(({ why }) => why === "opens").t;
  const view = (run, t) => ({ ...poseAt(run, t), copies: poseAt(run, t).copies.map(({ places }) => places) });
  for (const t of times(opening)) assert.deepEqual(view(opens, t), view(silence, t), `${t}`);
  for (const name of ["length", "price", "status", "silent"]) assert.deepEqual(STEPS[0].settings[name], STEPS[1].settings[name]);
});

test("the breaker makes no call succeed, and one status less waits", () => {
  const [a, b] = [silence, opens].map((run) => totals(run));
  assert.deepEqual([a.real, a.backup, a.waited], [1, 4, 2]);
  assert.deepEqual([b.real, b.backup, b.waited], [1, 4, 1]);
});

test("a mark comes only at the end of a call, and one failure opens nothing", () => {
  assert.deepEqual(rows(opens, "service"), ["2.4 mark ✓✓✓", "8.8 mark ✓✓✓✕", "11 opens ✓✓✕✕"]);
});

test("a call that waits at the opening goes on to its own timeout and changes no row", () => {
  const old = opens.requests.find(({ called, ended, marked }) => called && ended > 11 && !marked);
  assert.equal(old.ended - old.called, opens.model.timeout);
});

test("the end of the pause and the return of the carrier do not move the contact", () => {
  assert.deepEqual(rows(trial, "service"), ["1.6 trial ✓✓✕✕", "6.6 again ✓✓✕✕", "14.4 trial ✓✓✕✕", "15.4 closes ", "17.6 mark ✓"]);
  assert.equal(poseAt(trial, 1.2).copies[0].state, "open");
  assert.equal(poseAt(trial, 1.2).copies[0].clock, 0);
  assert.equal(poseAt(trial, 9).silent, false);
  assert.equal(poseAt(trial, 9).copies[0].state, "open");
});

test("nothing passes a contact that is apart, in the steps and in the lab", () => {
  const touches = ({ leg, k }) => ["out", "home", "enter"].includes(leg) || (leg === "cross" && k < 0.5);
  for (const run of [...runs, ...[...LAB, SLOW].map(outage)].filter(({ breaker }) => breaker))
    for (const t of times(run.length)) {
      const { copies: desks, dots } = poseAt(run, t);
      for (const dot of dots) {
        const { lift } = desks.find(({ id }) => id === dot.copy);
        if (touches(dot)) assert.ok(lift < 1e-6, `${dot.leg} at ${t} passes a blade at ${lift}`);
        if (dot.leg === "gap" && Math.abs(dot.k - 0.5) < 0.06) assert.ok(lift > 0.4, `refused at ${t} by a joined contact`);
      }
    }
});

test("the blade moves after its reason, and it is at rest when the tape stops 0.8 s after the event", () => {
  const lifts = (run, t, ages) => ages.map((age) => Number(poseAt(run, t + age).copies[0].lift.toFixed(2)));
  assert.deepEqual(lifts(opens, 11, [0, 0.5, 0.8]), [0, 0, 1]);
  assert.deepEqual(lifts(trial, 1.6, [0, 0.25, 0.45, 0.7]), [1, 0, 0, 0.45]);
  assert.deepEqual(lifts(trial, 6.6, [0, 0.3, 0.55]), [0.45, 0.45, 1]);
  assert.deepEqual(lifts(trial, 15.4, [0, 0.3, 0.55]), [0.45, 0.45, 0]);
  assert.deepEqual([14.5, 14.7, 15.05, 15.2, 15.5, 16].map((t) => poseAt(trial, t).dots[0].leg), ["hold", "cross", "rest", "return", "wait", "enter"]);
});

test("the time that a good trial takes to pass the contact changes no total", () => {
  for (const settings of [...STEPS.map(({ settings }) => settings), ...LAB]) assert.deepEqual(ends(outage({ ...settings, settle: 0 })), ends(outage(settings)));
});

test("the time that a tag stands after it opened the breaker changes no total of a step", () => {
  assert.deepEqual(STEPS.map(({ settings }) => settings.opening), [undefined, 0.4, undefined, 0.4]);
  for (const { settings } of STEPS) assert.deepEqual(totals(outage({ ...settings, opening: 0 })), totals(outage(settings)));
});

test("a full row pushes out its oldest result", () => {
  assert.deepEqual(opens.turns.slice(1).map(({ fell }) => fell), [null, null, true]);
});

test("an old call counts when the breaker is closed again before it ends", () => {
  const run = outage({ length: 14, places: 4, pause: 2, price: [0.6, 1, 4.5, 8], silent: [0, 7] });
  assert.deepEqual(rows(run, "service"), ["5.6 mark ✕", "6 mark ✕✕", "9 mark ✕✕✓", "9.5 opens ✕✕✓✕"]);
  const again = outage({ length: 14, places: 4, pause: 2, price: [0.6, 1, 4.5, 8], silent: [0, 7], start: { row: [true, true, true] } });
  assert.deepEqual(rows(again, "service"), ["5.6 mark ✓✓✓✕", "6 opens ✓✓✕✕", "8 trial ✓✓✕✕", "9 closes ", "9.5 mark ✕"]);
});

test("a window smaller than the minimum still opens", () => {
  assert.equal(outage({ length: 9, window: 2, price: [0.6, 1], silent: [0, 9] }).turns.at(-1).why, "opens");
});

test("a slow carrier that still answers takes the places, and the breaker stays closed", () => {
  const run = outage(SLOW);
  assert.deepEqual([totals(run).waited, run.turns.filter(({ why }) => why === "opens").length], [3, 0]);
  assert.equal(totals(outage({ ...SLOW, answer: 1 })).waited, 0);
});

test("with only price requests both copies open, as note 4 says", () => {
  const run = outage({ ...STEPS[3].settings, price: [0.8, 1.6, 2.4, 3.2, 9.8, 11], status: [] });
  assert.deepEqual(run.turns.filter(({ why }) => why === "opens").map(({ copy }) => copy), ["service", "service-b"]);
});

test("copy A sees two failures and opens, copy B sees one and stays closed", () => {
  assert.deepEqual(rows(copies, "service"), ["5.8 mark ✓✓✓✕", "7.4 opens ✓✓✕✕"]);
  assert.deepEqual(rows(copies, "service-b"), ["8.2 mark ✓✓✓✕", "12 mark ✓✓✕✓"]);
  const kinds = (copy) => copies.requests.filter((request) => request.copy === copy && request.at < 9).map(({ kind }) => kind);
  assert.deepEqual([kinds("service"), kinds("service-b")], [["price", "price"], ["status", "price"]]);
  assert.ok(copies.requests.every(({ ended, good }) => good !== false || ended < 9), "no call of the silence outlives it");
});

test("a second model that shares no code gives the same totals", () => {
  const cases = [
    ...STEPS.map(({ settings }) => settings),
    ...LAB,
    ...[0.7, 0.9, 1.1, 1.3].flatMap((gap) =>
      [2, 3, 5].flatMap((timeout) =>
        [2, 6].map((pause) => {
          const all = Array.from({ length: 20 }, (_, i) => [i % 3, Math.round((0.6 + i * gap) * 100) / 100]);
          return { length: 21, timeout, pause, silent: [4.05, 12.05], start: { row: [true, true, true, true] }, price: all.filter(([kind]) => kind < 2).map(([, t]) => t), status: all.filter(([kind]) => kind === 2).map(([, t]) => t) };
        }),
      ),
    ),
  ];
  for (const settings of cases) {
    const mine = totals(outage({ ...settings, settle: 0 }));
    const { real, backup, needless, waited, calls } = second(settings);
    assert.deepEqual(mine, { real, backup, waited, needless, calls }, JSON.stringify(settings));
  }
});

test("the numbers in the note of the lab", () => {
  const result = (change) => totals(outage({ ...guarded, ...change }));
  const half = guarded.price.filter((t) => ![7.2, 12.8].includes(t));
  const twice = guarded.price.flatMap((t) => [t, t + 0.4]);
  const sent = (change) => outage({ ...guarded, ...change }).requests.filter(({ called }) => called >= guarded.silent[0] && called < guarded.silent[1]).length;
  assert.deepEqual([guarded.price.length, guarded.status.length, Number((guarded.silent[1] - guarded.silent[0]).toFixed(6))], [9, 4, 11.2]);
  for (const change of [{ price: half }, { price: half, timeout: 5 }, { timeout: 2 }, { places: 3 }, { places: 3, timeout: 5 }]) assert.equal(result({ breaker: false, ...change }).waited, 0);
  assert.deepEqual([{ timeout: 5 }, { breaker: false }].map((change) => result({ price: twice, ...change }).waited), [2, 4]);
  assert.deepEqual([17.2, 18.4, 19].map((end) => result({ ratio: 1, silent: [6, end] }).needless), [3, 2, 1]);
  assert.deepEqual([{ breaker: false }, {}].map(sent), [4, 2]);
  assert.equal(totals(outage({ ...SLOW, timeout: 3 })).real, 0);
  const tried = (end) => outage({ ...guarded, silent: [6, end] }).turns.filter(({ why }) => ["closes", "again"].includes(why))[0].why;
  assert.deepEqual([17.2, 18.2].map(tried), ["closes", "again"]);
});

test("a third place or a timeout of 3 s ends the waiting of step 1, as its note says", () => {
  for (const change of [{ places: 3 }, { timeout: 3 }]) assert.equal(totals(outage({ ...STEPS[0].settings, ...change })).waited, 0);
});
