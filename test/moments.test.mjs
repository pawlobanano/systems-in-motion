import assert from "node:assert/strict";
import { test } from "node:test";
import "./three.mjs";
import { Barriers } from "../web/barriers.js";
import { Calls } from "../web/calls.js";
import { Herds } from "../web/herds.js";
import { lessons } from "./lessons.mjs";
import { find, lit, moments, names, tell } from "../web/moments.js";
import { ruler } from "../web/ruler.js";
import { Story } from "../web/story.js";
import { every } from "./choices.mjs";

const hooks = { ready: () => true, paused: () => false, state() {}, pose() {} };

function loopOf(scene) {
  const run = new (scene.story ? Story : scene.calls ? Calls : scene.herd ? Herds : Barriers)(scene, hooks);
  return { length: run.length, events: run.events() };
}

const told = lessons.filter(({ steps }) => !steps[0].scene.traffic && (steps[0].scene.story || steps[0].scene.calls || steps[0].scene.herd || steps[0].scene.barrier));
const steps = told.flatMap(({ id, steps }) => steps.map((step, i) => ({ name: `${id} ${i + 1}`, step, plan: () => ({ loop: loopOf(step.scene), now: true }) })));
const labs = told.flatMap(({ id, lab }) => every(lab).map((values) => ({ name: `${id} lab ${Object.values(values)}`, step: lab.step(values), plan: (set) => ({ loop: loopOf(lab.step({ ...values, ...set }).scene), now: true }), values, lab })));
const shapes = ({ scene }) => scene.entities.map(({ id }) => id);

test("each step and lab of a story has one entry of moments for each line, in both languages", () => {
  assert.equal(told.length, 4);
  for (const { name, step } of [...steps, ...labs]) for (const lang of ["pl", "en"]) assert.equal(step.watch.when.length, step.watch[lang].length, name);
});

test("each moment of a step exists, and its shape is in the scene", () => {
  for (const { name, step, plan } of steps) {
    const all = moments(plan, step.watch.when);
    step.watch.when.forEach((entry, i) => {
      if (!entry) return;
      assert.ok(all[i], `${name} line ${i + 1}`);
      assert.ok(shapes(step).includes(all[i].ring), `${name} line ${i + 1} ring`);
    });
  }
});

test("the sign of a line stands at the place of its moment on the tape", () => {
  const gaps = steps.flatMap(({ name, step, plan }) => {
    const { loop } = plan();
    return moments(plan, step.watch.when).flatMap((moment) => {
      if (!moment) return [];
      assert.equal(moment.part, ruler(loop).at(moment.t), name);
      return Math.abs(moment.part - moment.t / loop.length);
    });
  });
  assert.ok(Math.max(...gaps) > 0.02);
});

test("each way of a lab line is in use in one setting or more, and its shape is in that scene", () => {
  const ways = new Map();
  for (const { name, step, plan, values, lab } of labs) {
    step.watch.when.forEach((entry, i) => {
      for (const way of [entry ?? []].flat()) if (!ways.has(way)) ways.set(way, false);
      const [found] = moments(plan, [entry]);
      if (!found) return;
      ways.set([entry].flat().find((way) => find(plan(way.set).loop, way.at)), true);
      const scene = lab.step({ ...values, ...found.set });
      assert.ok(shapes(scene).includes(found.ring), `${name} line ${i + 1} ring`);
    });
  }
  assert.deepEqual([...ways].filter(([, used]) => !used).map(([way]) => way.at), []);
});

test("the name of a moment gives back the same moment, for each tenth of a second of each story", () => {
  for (const { name, plan } of [...steps, ...labs.filter((_, i) => i % 7 === 0)]) {
    const { loop } = plan();
    assert.equal(new Set(names(loop.events)).size, loop.events.length, name);
    for (let t = 0; t < loop.length - 0.05; t += 0.1) assert.ok(Math.abs(find(loop, tell(loop, t)).t - t) < 0.021, `${name} ${t} ${tell(loop, t)}`);
  }
});

test("the picture of an event has the bare name of the event", () => {
  const { loop } = steps.find(({ name }) => name === "circuit-breaker 2").plan();
  const opens = loop.events.find(({ kind }) => kind === "opens");
  assert.equal(tell(loop, opens.seen), "breaker-opens");
  assert.equal(tell(loop, opens.t + 0.35), "breaker-opens+0.35");
  assert.equal(find(loop, "breaker-opens").t, opens.seen);
});

test("a link still finds the kind of its event after a story lost one of them, and gives up when none is left", () => {
  const { loop } = steps.find(({ name }) => name === "circuit-breaker 1").plan();
  assert.equal(find(loop, "service-timeout.9"), null);
  assert.equal(find(loop, "service-timeout.9", true).event, loop.events.at(-1));
  assert.equal(find(loop, "breaker-opens", true), null);
  assert.equal(find(loop, "", true), null);
});

test("a late offset stays before the next event, and after the last one it goes to the end", () => {
  const loop = { length: 10, events: [{ t: 0, seen: 0, kind: "start" }, { t: 4, seen: 4.8, kind: "down", id: "db" }] };
  assert.ok(find(loop, "start+9").t < 4);
  assert.deepEqual(["db-down+9", "db-down+5.995", "db-down+5.98"].map((at) => find(loop, at).t), [10, 10, 9.98]);
});

test("the end of each story comes back from its address", () => {
  for (const { name, plan } of [...steps, ...labs]) {
    const { loop } = plan();
    assert.equal(find(loop, tell(loop, loop.length)).t, loop.length, name);
  }
});

test("the nearest line is lit around its moment, and a line of another setting never is", () => {
  const all = [null, { t: 3, now: true }, { t: 4, now: true }, { t: 8, now: false }];
  assert.deepEqual([0, 2.3, 2.5, 3.4, 3.6, 5.7, 5.9, 8].map((t) => lit(all, t)), [-1, -1, 1, 1, 2, 2, -1, -1]);
  assert.equal(lit([], 1), -1);
});

const PUBLIC = {
  "circuit-breaker": "breaker-again breaker-closes breaker-needless breaker-opens breaker-refused breaker-trial carrier-answers carrier-quick carrier-silent carrier-slows service-b-real service-b-timeout service-backup service-full service-late service-limited service-real service-timeout start",
  "thundering-herd": "buyers-older cache-aged cache-expired cache-joins cache-stored cache-useless db-asked db-delayed db-equal db-full db-hangs db-passes db-restarts db-returns db-stops db-wave single-10 single-11 single-12 single-13 single-14 single-8 single-9 start",
  "guard": "app-removed app-stored app-told db-asked db-crowd db-delayed db-passes guard-chosen guard-lowered guard-raised guard-ready guard-turned guard-unstopped half pages-called start",
  "transactional-outbox": "acks-1 acks-2 both-1 both-2 deliveries-1 deliveries-2 doubled-1 half lost-1 lost-2 messages-1 messages-2 messages-3 missing-1 numbered-1 orders-1 orders-2 orders-3 orders-4 parcels-1 parcels-2 parcels-3 parcels-4 relay-back relay-down repeated-1 repeated-2 service-back service-down skipped-1 start stray-1 undone-1 waits-1 waits-3 warehouse-back warehouse-down",
};

test("the names of the moments stay the same, because links to moments hold them", () => {
  for (const { id, steps, lab } of told) {
    const scenes = [...steps, ...every(lab).map((values) => lab.step(values))].map(({ scene }) => scene);
    const all = [...new Set(scenes.flatMap((scene) => names(loopOf(scene).events)))].filter((name) => !name.includes(".")).sort();
    assert.equal(all.join(" "), PUBLIC[id], id);
  }
});
