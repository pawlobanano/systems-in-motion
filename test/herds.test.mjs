import assert from "node:assert/strict";
import { test } from "node:test";
import { poseAt } from "../web/herd-moment.js";
import { SLOTS, herd } from "../web/herd.js";
import { UI } from "../web/words.js";
import { STEPS, TRIALS, play, scenes } from "./herds.mjs";

const PACE = 0.8;
const runs = STEPS.map(herd);
const every = [...runs, ...Object.values(TRIALS).map(herd)];
const times = ({ length }) => Array.from({ length: Math.round(length * 20) }, (_, i) => i / 20);
const on = (pose, leg) => pose.things.filter((thing) => thing.leg === leg);
const at = (step, t) => {
  const { herds, page } = play(scenes[step - 1]);
  herds.seek(t);
  herds.tick(0);
  return { ...page.pose, totals: herds.totals().map(({ value }) => value), read: (id) => herds.read(id), wire: (id) => herds.wire(id) };
};

test("each step has its events, and only a harm is red", () => {
  const lists = scenes.map((scene) => play(scene).herds.events().slice(1).map(({ t, kind, harm }) => `${t} ${kind}${harm ? "!" : ""}`).join(", "));
  assert.deepEqual(lists, [
    "1.4 passes, 2.6 expired, 3 asked, 4 equal, 4.4 full, 5 equal, 6 equal, 6.8 stored, 7.8 useless, 8.6 delayed!, 9.8 useless, 10.8 useless",
    "1.4 passes, 2.6 expired, 3 asked, 4 joins, 5 joins, 6 joins, 6.8 stored, 7.6 passes",
    "1.4 passes, 2.6 aged, 3 asked, 3.6 older, 4.6 older, 5.6 older, 6.8 stored, 7.6 passes",
    "1 restarts!, 2.4 returns, 3.6 wave, 5.4 delayed!, 8.4 restarts!, 9.8 returns, 11.4 single, 11.8 passes, 12.5 single, 13.5 single, 15.2 single",
  ]);
});

test("two events are at least 0.4 s apart, and each has words with its shape or its number", () => {
  for (const scene of scenes) {
    const { herds } = play(scene);
    const events = herds.events();
    events.slice(1).forEach(({ t }, i) => assert.ok(t - events[i].t >= 0.4 - 1e-6, `${t}`));
    for (const { kind, id, order } of events.slice(1)) {
      assert.ok(id ? scene.entities.some((entity) => entity.id === id) : herds.number(order) >= 41, kind);
      for (const lang of ["pl", "en"]) assert.ok(UI[lang].time.events[kind]("X").includes("X"), kind);
    }
  }
  assert.deepEqual(play(scenes[3]).herds.events().filter(({ kind }) => kind === "single").map(({ order }) => play(scenes[3]).herds.number(order)), [41, 43, 42, 44]);
});

test("the red part of the tape is each restart of the database", () => {
  const red = scenes.map((scene) => play(scene).herds.events().filter(({ down }) => down).map(({ t }) => t));
  assert.deepEqual(red, [[], [], [], [1, 8.4]]);
});

test("the totals of each step at its still picture and at its end", () => {
  const rows = scenes.map(({ herd: { still, length } }, i) => [at(i + 1, still).totals, at(i + 1, length - 0.01).totals]);
  assert.deepEqual(rows, [[[4, 4, 1], [4, 4, 1]], [[1, 4, 0], [1, 4, 0]], [[1, 0, 3], [1, 0, 4]], [[0, 0], [4, 0]]]);
  assert.deepEqual(at(4, 8.3).totals, [4, 1]);
  const { herds } = play(scenes[0]);
  assert.deepEqual(herds.totals(), [{ name: "asked", value: 0 }, { name: "stood", value: 0 }, { name: "delayed", value: 0, warn: false }]);
});

test("the cards at the still picture of each step", () => {
  const cards = scenes.map(({ herd: { still } }, i) => ["buyers", "cache", "db"].map((id) => at(i + 1, still).read(id)));
  assert.deepEqual(cards, [
    [{ unserved: 3 }, { kept: ["12:01"], lives: "9 s", queued: 0 }, { taken: "2/2", before: 1 }],
    [{ unserved: 4 }, { kept: ["none"], lives: "–", queued: 3 }, { taken: "1/2", before: 0 }],
    [{ unserved: 0 }, { kept: ["12:00", "old"], lives: "0 s", queued: 0 }, { taken: "1/2", before: 0 }],
    [{ unserved: 5 }, { kept: ["12:00"], lives: "9 s", queued: 0 }, { taken: "2/2", before: 0 }],
  ]);
});

test("the still pictures show what their sentences say", () => {
  const shown = (thing) => `${thing.leg} ${thing.kind} ${thing.face}${thing.same === null ? "" : " ="}${thing.late === null ? "" : " late"}`;
  const row = (step) => at(step, STEPS[step - 1].still).things.filter(({ leg }) => leg !== "rail").map(shown).sort();
  assert.deepEqual([1, 2, 3, 4].map(row), [
    ["bay list ask =", "bay list ask =", "row order ask late"],
    ["bay list ask", "ledge list ask", "ledge list ask", "ledge list ask"],
    ["back list old", "bay list ask"],
    ["bay order ask", "bay own ask", "rest own ask", "rest own ask", "rest own ask"],
  ]);
});

test("steps 1 and 2 give the same picture until the second miss, but for the spot where a sheet will stand", () => {
  const picture = (run, t) => { const { things, veil, ...pose } = poseAt(run, t); return { ...pose, things: things.map(({ spot, name, slot, ...thing }) => thing) }; };
  for (const t of times({ length: 3.95 })) assert.deepEqual(picture(runs[1], t), picture(runs[0], t), `${t}`);
});

test("a time gives one picture, by play and by a jump, whatever the frame length", () => {
  for (const scene of scenes)
    for (const frame of [0.016, 0.05]) {
      const [a, b] = [play(scene), play(scene)];
      for (let i = 0; i < (scene.herd.length * 1.2) / frame / PACE; i++) {
        a.herds.tick(frame);
        if (i % 7) continue;
        b.herds.seek(a.herds.time);
        b.herds.tick(0);
        assert.deepEqual(b.page.pose, a.page.pose);
      }
    }
});

test("one place holds one thing: a bay, a spot of the ledge, a slot of the rail", () => {
  for (const run of every)
    for (const t of times(run)) {
      const pose = poseAt(run, t);
      for (const [leg, name] of [["bay", "place"], ["ledge", "spot"], ["rail", "slot"]]) {
        const held = on(pose, leg).filter(({ kind, gone }) => kind !== "order" && !gone).map((thing) => thing[name]);
        assert.equal(new Set(held).size, held.length, `${leg} at ${t}`);
        assert.ok(held.every((place) => place < (leg === "ledge" ? 3 : leg === "rail" ? SLOTS : run.model.places)));
      }
      assert.deepEqual(pose.places.map((kind) => Boolean(kind)), pose.places.map((_, place) => on(pose, "bay").some((thing) => thing.place === place)));
      assert.ok(on(pose, "row").length <= 3 && on(pose, "ledge").length <= 3);
      assert.equal(new Set(pose.things.map(({ key }) => key)).size, pose.things.length);
    }
});

test("a query for the list leaves only while the cache has no fresh list, and an order never touches the cache", () => {
  for (const run of every)
    for (const t of times(run)) {
      const { things, shelf } = poseAt(run, t);
      if (shelf.state === "fresh" && shelf.age > 0.4) assert.ok(things.every(({ leg }) => leg !== "down"), `${t}`);
      assert.ok(things.filter(({ kind }) => kind !== "list").every(({ leg }) => !["ledge", "down", "up"].includes(leg)));
    }
});

test("the most things that move at one time are 3, 6, 3 and 4", () => {
  const moving = ({ things, shelf }) => things.filter(({ leg, hops, age }) => ["walk", "down", "up", "back"].includes(leg) || (leg === "bay" && hops && age < 0.25)).length + (shelf.was && shelf.state !== "old" && shelf.age < 0.4 ? 1 : 0);
  assert.deepEqual(runs.map((run) => Math.max(...times(run).map((t) => moving(poseAt(run, t))))), [3, 6, 3, 4]);
});

test("the podium of a query fills in its bay in 3 s, and a sheet with an answer has no question", () => {
  const seen = (t) => poseAt(runs[0], t).things.find(({ key }) => key === "list 2");
  assert.deepEqual([3.4, 4.9, 6.39].map((t) => [seen(t).leg, Math.round(seen(t).fill * 10)]), [["bay", 0], ["bay", 5], ["bay", 10]]);
  assert.deepEqual([6.39, 6.41, 6.9].map((t) => seen(t).face), ["ask", "fresh", "fresh"]);
});

test("the sign = comes when the cache has the list and goes when the sheet reaches the cache", () => {
  const signs = (t) => poseAt(runs[0], t).things.filter(({ same }) => same !== null).length;
  assert.deepEqual([6.75, 6.85, 7.85, 9.85, 10.85].map(signs), [0, 3, 2, 1, 0]);
});

test("a query that jumps from the row starts to fill only when it stands in its place", () => {
  const jumps = every.flatMap((run) => times(run).flatMap((t) => on(poseAt(run, t), "bay").filter(({ kind, hops, age }) => kind === "list" && hops && age < 0.25)));
  assert.ok(jumps.length > 10);
  assert.ok(jumps.every(({ fill }) => fill === 0));
});

test("the four cards of step 4 turn in no moment but at a break and at their answer, and their bars grow with that turn", () => {
  const turns = (t) => poseAt(runs[3], t).things.filter(({ kind }) => kind === "own").map(({ turn }) => Math.round(turn * 100) / 100);
  assert.deepEqual([0, 0.2, 0.95, 1, 1.1, 1.3, 8.35, 8.5].map((t) => turns(t)[0]), [1, 1, 1, 1, 0.6, 0, 1, 0.6]);
  assert.deepEqual([1, 1.1, 1.3].map((t) => Math.round(poseAt(runs[3], t).waits[0].wait * 700) / 100), [0, 0.8, 2]);
  assert.deepEqual([7.9, 8].map((t) => poseAt(runs[3], t).things.some(({ kind }) => kind === "order")), [true, false]);
});

test("the bars of the apps start at the break and their first length stays", () => {
  const waits = (t) => poseAt(runs[3], t).waits.map(({ wait, left }) => [Math.round(wait * 70) / 10, Math.round(left * 70) / 10]);
  assert.deepEqual([waits(0.5), waits(2), waits(5), waits(10.4)], [[], Array(4).fill([2, 1]), Array(4).fill([2, 0]), [[2.4, 0.4], [4.5, 2.5], [3.5, 1.5], [6.2, 4.2]]]);
});

test("four answered cards stand on the rail at the start of each half and at the end", () => {
  const stand = (t) => on(poseAt(runs[3], t), "rail").map(({ slot, face }) => `${slot} ${face}`).sort();
  const all = [0, 1, 2, 3].map((slot) => `${slot} done`);
  assert.deepEqual([0.5, 1.5, 8.3, 8.5, 18].map(stand), [all, [], all, [], all]);
});

test("the wires of the database rest while it restarts, and the apps are away with it", () => {
  assert.deepEqual(["buyers-cache", "cache-db", "buyers-db"].map((id) => at(4, 1.5).wire(id)), ["live", "rest", "rest"]);
  assert.deepEqual([0.5, 2, 3].map((t) => at(4, t).away), [0, 1, 0]);
});

test("a scene that is not ready shows no thing, and the still picture opens with reduced motion", () => {
  const { herds, page } = play(scenes[0]);
  page.ready = false;
  herds.tick(1);
  assert.deepEqual([page.pose.things, page.pose.places, herds.now().t], [[], [null, null], 0]);
  assert.equal(play(scenes[0], { paused: true }).herds.now().t, STEPS[0].still);
});
