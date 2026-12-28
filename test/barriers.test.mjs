import assert from "node:assert/strict";
import { test } from "node:test";
import { barrier } from "../web/barrier.js";
import { poseAt } from "../web/barrier-moment.js";
import { UI } from "../web/words.js";
import { STEPS, TRIALS, at, play, scenes, trials } from "./barriers.mjs";

const every = [...STEPS, ...Object.values(TRIALS)];
const all = [...scenes, ...trials.map(({ scene }) => scene)];
const times = ({ length }) => Array.from({ length: Math.round(length * 20) }, (_, i) => i / 20);
const on = ({ things }, ...legs) => things.filter(({ leg }) => legs.includes(leg));
const lanes = (things) => things.map(({ lane }) => lane).sort();
const say = ({ t, kind, harm }) => `${t} ${kind}${harm ? "!" : ""}`;
const STILL = new Set(["stand", "niche", "row", "bay", "rail"]);

test("each step has its events, and only a harm is red", () => {
  assert.deepEqual(scenes.map((scene) => play(scene).barriers.events().slice(1).map(say).join(", ")), [
    "0.8 removed, 1.2 told, 3 called, 5 crowd, 6.4 delayed!, 7.4 stored",
    "0.8 removed, 1.2 told, 3 called, 3.6 lowered, 5 asked, 5.4 passes, 7.4 stored, 7.8 raised",
    "0.4 called, 1 lowered, 2.4 asked, 4.8 stored, 5.2 raised, 6.9 crowd, 8.5 half, 8.8 called, 9.4 lowered, 10.8 asked, 13.2 stored, 13.6 raised, 14 stored, 14.4 raised",
    "1.2 stored, 1.6 raised, 4.8 removed, 5.2 told, 7 called, 7.6 unstopped!, 9 crowd, 10.4 delayed!, 11.4 stored, 13.6 ready",
  ]);
});

test("the lab names each wave that is sent away and each next request that passes", () => {
  const named = (kind) => Object.fromEntries(trials.map(({ name, scene }) => [name, play(scene).barriers.events().filter((event) => event.kind === kind).map(({ t }) => t)]).filter(([, found]) => found.length));
  assert.deepEqual(named("turned"), { "pages again": [5.8], "pages short": [4.6] });
  assert.deepEqual(named("chosen"), { "database cleanup": [7.8], "database hangs": [8.6] });
});

test("two events are at least 0.25 s apart, and each has words with its shape", () => {
  for (const scene of all) {
    const events = play(scene).barriers.events();
    events.slice(1).forEach(({ t }, i) => assert.ok(t - events[i].t >= 0.25 - 1e-6, `${t}`));
    for (const { kind, id } of events.slice(1)) {
      if (kind === "half") continue;
      assert.ok(scene.entities.some((entity) => entity.id === id), kind);
      for (const lang of ["pl", "en"]) assert.ok(UI[lang].time.events[kind]("X").includes("X"), kind);
    }
  }
});

test("the totals of each step at its still picture and at its end", () => {
  assert.deepEqual(scenes.map((scene) => [scene.barrier.still, scene.barrier.length - 0.01].map((t) => at(scene, t).totals)), [
    [[6, 6, 1], [6, 6, 1]],
    [[1, 1, 0], [6, 1, 0]],
    [[4, 3], [2, 0]],
    [[6, 6, 1], [6, 6, 1]],
  ]);
  assert.deepEqual([at(scenes[2], 8.4).totals, at(scenes[3], 4.7).totals], [[4, 3], [6, 1, 0]]);
});

test("the cards at the still picture of each step", () => {
  const cards = scenes.map((scene) => scene.entities.map(({ id, rows }) => { const live = at(scene, scene.barrier.still).read(id); return rows.map((row) => live[row]); }));
  assert.deepEqual(cards, [
    [[6], [["none"]], ["2/2", 5]],
    [[6], [["down"], 5], [["none"]], ["2/2", 0]],
    [[3], [["up"], 0], [["PL"]], ["2/2", 1]],
    [[6], [["up"], "3 s", 0], [["none"]], ["2/2", 5]],
  ]);
  assert.deepEqual([at(scenes[2], 14).read("guard").arm, at(scenes[2], 16.8).read("app").kept], [["pl-up", "en-down"], ["EN", "PL"]]);
});

const TABLE = {
  "guard default": [6, 0, 2],
  "guard two": [3, 3, 1],
  "guard twice": [6, 0, 2],
  "guard first": [1, 5, 0],
  "pages refused": [6, 0, 5],
  "pages again": [16, 0, 0],
  "pages short": [6, 5, 5],
  "pages long": [6, 5, 0],
  "database error": [6, 1, 13.9],
  "database cleanup": [2, 0, 11.3],
  "database lease": [1, 0, null],
  "database hangs": [2, 0, 12.3],
};
const ALIKE = { asked: true, knocks: true, final: true };

test("each choice of the lab ends with the totals of the written table", () => {
  assert.deepEqual(Object.fromEntries(trials.map(({ name, scene }) => [name, at(scene, scene.barrier.length - 0.01).totals])), TABLE);
});

test("the opening picture of the lab has the counts of its moment and the time of the last list at once", () => {
  for (const { name, scene } of trials) {
    const { barriers } = play(scene, { paused: true });
    const values = barriers.totals().map(({ value }) => value);
    scene.barrier.totals.forEach((total, i) => assert.ok(ALIKE[total] ? values[i] === (TABLE[name][i] ?? 37.1) : values[i] <= TABLE[name][i], `${name} ${total}`));
  }
});

test("the time of the last list waits for that list in the run", () => {
  const { scene } = trials.find(({ name }) => name === "database hangs");
  assert.deepEqual([0, 15.2, 15.4, 17.5].map((t) => at(scene, t).totals[2]), [null, null, 12.3, 12.3]);
});

test("inside one test of the lab only the named setting changes", () => {
  const NAMED = { guard: ["threshold", "guards"], pages: ["hold", "again"], database: ["fault", "cleanup", "timeout"] };
  for (const [name, names] of Object.entries(NAMED)) {
    const same = trials.filter((one) => one.name.startsWith(name)).map(({ scene }) => Object.fromEntries(Object.entries(scene.barrier).filter(([key]) => !["still", "legend", ...names].includes(key))));
    for (const other of same) assert.deepEqual(other, same[0], name);
  }
});

test("each still picture shows what its sentence says", () => {
  const seen = (scene) => {
    const pose = at(scene, scene.barrier.still);
    const { stand, bay, row } = Object.groupBy(pose.things, ({ leg }) => leg);
    const count = (list = [], kind) => list.filter((thing) => thing.kind === kind).length;
    return [count(stand, "list"), count(bay, "list"), count(row, "list"), count([...(bay ?? []), ...(row ?? [])], "order"), pose.pages.filter(({ wrong }) => wrong !== null).length, pose.pages.filter(({ face }) => face === "fresh").length].join(" ");
  };
  assert.deepEqual(scenes.map(seen), ["0 2 4 1 0 0", "5 1 0 1 0 0", "0 2 1 0 0 3", "0 2 4 1 0 0"]);
  assert.deepEqual(Object.fromEntries(trials.map(({ name, scene }) => [name.split(" ")[1], seen(scene)])), {
    default: "0 2 4 1 0 0",
    two: "3 2 1 1 0 0",
    twice: "0 2 4 1 0 0",
    first: "5 1 0 1 0 0",
    refused: "0 1 0 1 5 0",
    again: "0 0 0 0 0 6",
    short: "0 1 0 1 5 0",
    long: "5 1 0 1 0 0",
    error: "0 2 3 1 1 0",
    cleanup: "4 1 0 1 1 0",
    lease: "5 1 0 0 0 0",
    hangs: "4 2 0 0 1 0",
  });
});

test("nothing moves in a still picture and at the end of a story", () => {
  for (const { barrier: { still, length, half } } of all) {
    const run = barrier(all.find((scene) => scene.barrier.still === still && scene.barrier.length === length).barrier);
    for (const t of [still, length - 0.01, ...(half ? [half - 0.01] : [])]) assert.ok(poseAt(run, t).things.every(({ leg }) => STILL.has(leg)), `${t}`);
    assert.ok(still < length - 0.5);
  }
});

test("steps 1 and 2 give the same cards until the barrier comes down", () => {
  const [one, two] = STEPS.map(barrier);
  for (const t of times({ length: 3.6 })) assert.deepEqual([poseAt(two, t).things, poseAt(two, t).pages], [poseAt(one, t).things, poseAt(one, t).pages], `${t}`);
});

test("cards stand only at a barrier that comes down, is down or has just gone up, and no list ever stops there", () => {
  for (const settings of every) {
    const run = barrier(settings);
    for (const t of times(settings)) {
      const pose = poseAt(run, t);
      for (const { lane, face, age } of on(pose, "stand")) {
        assert.equal(face, "ask");
        assert.ok(pose.arms[lane < 3 ? 0 : 1] < 1 || age === 0, `${t}`);
      }
    }
  }
});

test("one place holds one card: a lane of the barrier, a lane of the niche, a bay", () => {
  for (const settings of every) {
    const run = barrier(settings);
    for (const t of times(settings)) {
      const pose = poseAt(run, t);
      for (const held of [lanes(on(pose, "stand")), lanes(on(pose, "niche")), on(pose, "bay").map(({ place }) => place)]) assert.equal(new Set(held).size, held.length, `${t}`);
      assert.equal(new Set(pose.things.map(({ key }) => key)).size, pose.things.length);
      assert.deepEqual(pose.places.map(Boolean), pose.places.map((_, place) => on(pose, "bay").some((thing) => thing.place === place)));
      assert.ok(on(pose, "row").length <= 5);
    }
  }
});

test("each share and age of a pose is a number in its range", () => {
  for (const settings of every) {
    const run = barrier(settings);
    for (const t of times(settings)) {
      const { arms, lit, rest, pages, shelf, things } = poseAt(run, t);
      for (const k of [...arms, ...lit, rest, ...pages.map(({ turn }) => turn), ...things.map(({ k: share, turn }) => (share ?? 0) * turn)]) assert.ok(k >= 0 && k <= 1, `${t}`);
      for (const { age } of shelf) assert.ok(Number.isFinite(age));
    }
  }
});

test("a time gives one picture, by play and by a jump, whatever the frame length", () => {
  for (const scene of all)
    for (const frame of [0.016, 0.05]) {
      const [a, b] = [play(scene), play(scene)];
      for (let i = 0; i < (scene.barrier.length * 1.2) / frame / 0.8; i++) {
        a.barriers.tick(frame);
        if (i % 7) continue;
        b.barriers.seek(a.barriers.time);
        b.barriers.tick(0);
        assert.deepEqual(b.page.pose, a.page.pose);
      }
    }
});

test("the light goes out in step with the arm and comes back when the rest ends", () => {
  const light = (t) => poseAt(barrier(STEPS[3]), t).lit.map((k) => Math.round(100 * k));
  assert.deepEqual([1.6, 1.75, 1.9, 13.6, 13.75, 13.9].map((t) => light(t)[0]), [100, 50, 0, 0, 50, 100]);
  assert.deepEqual([1.6, 7.6, 10.7, 13.7].map((t) => Math.round(100 * poseAt(barrier(STEPS[3]), t).rest)), [100, 50, 24, 0]);
});

test("the envelope lies in the tray of the pages until each page has a new list", () => {
  const leg = (t) => poseAt(barrier(STEPS[1]), t).message?.leg ?? null;
  assert.deepEqual([1, 1.5, 2.2, 5.7, 10, 10.2].map(leg), [null, "way", "lands", "rests", "rests", null]);
});

test("the numbers in the sentences of the lab come from the model", () => {
  const { queries } = barrier(TRIALS.two);
  assert.equal(queries.find(({ kind }) => kind === "order").waited, 1.6);
});

test("a bar starts full and runs out at its limit, for 1 s as for 10 s", () => {
  const near = (value, goal) => assert.ok(Math.abs(value - goal) < 1e-6, `${value} ${goal}`);
  for (const [name, limit, share] of [["short", 1, 0.5], ["long", 10, 0.2]]) {
    const run = barrier(TRIALS[name]);
    const { stops, page } = run.requests.find(({ stops }) => stops !== undefined);
    const left = (t) => poseAt(run, t).things.find(({ key }) => key === `list ${page}`).hold.left;
    near(left(stops), 1);
    near(left(stops + share * limit), 1 - share);
  }
  for (const [name, limit] of [["hangs", 5], ["lease", 30]]) near(poseAt(barrier(TRIALS[name]), 3.6 + limit / 5).patience.left, 0.8);
});

test("only a story that starts inside a wave shows its cards while the shapes still come", () => {
  const early = (scene) => {
    const { barriers, page } = play(scene);
    page.ready = false;
    barriers.tick(0);
    return page.pose.things.length;
  };
  assert.deepEqual(scenes.map(early), [0, 0, 0, 6]);
});

test("the story of step 3 waits at its half until the picture of the first half is kept, and a hand goes over the half with no wait", () => {
  const { barriers, page } = play(scenes[2]);
  const { half } = STEPS[2];
  let change;
  page.cut = (act) => (change = act);
  barriers.seek(half - 0.01);
  const before = barriers.totals();
  for (let i = 0; i < 3; i++) barriers.tick(0.05);
  assert.ok(barriers.now().t < half);
  assert.deepEqual(barriers.totals(), before);
  change();
  assert.equal(barriers.now().t, half);
  change = null;
  barriers.tick(0.05);
  assert.ok(barriers.now().t > half);
  barriers.seek(half - 1);
  barriers.seek(half + 1);
  assert.deepEqual([change, barriers.now().t], [null, half + 1]);
});
