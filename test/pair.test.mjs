import assert from "node:assert/strict";
import { test } from "node:test";
import "./three.mjs";
import { herd } from "../web/herd.js";
import { settings as herdSettings } from "../web/herds.js";
import { lessons } from "./lessons.mjs";
import { outage } from "../web/outage.js";
import { settings as callSettings } from "../web/calls.js";
import { beside } from "../web/events.js";
import { calmed, choose, landing, merge, odd, plain, rival, second, shares, tested, union } from "../web/pair.js";
import { fresh } from "../web/place.js";
import { runOf } from "../web/runs.js";

const labs = lessons.flatMap(({ lab }) => (lab?.controls[0].options?.some(({ pair }) => pair) ? [lab] : []));

test("the two parts of the scene cover each pixel one time", () => {
  assert.deepEqual(shares(0.5, 825), [[0, 413], [413, 412]]);
  assert.deepEqual(shares(-0.1, 800), [[0, 0], [0, 800]]);
  assert.deepEqual(shares(1.2, 800), [[0, 800], [800, 0]]);
});

test("the shape that only one setting has is found on each side", () => {
  assert.equal(odd(["desk", "carrier"], ["desk", "breaker", "carrier"]), "breaker");
  assert.equal(odd(["desk", "breaker"], ["desk"]), "breaker");
  assert.equal(odd(["desk"], ["desk"]), undefined);
});

test("the second setting is the other one of the pair", () => {
  const one = { pair: ["long", "breaker"] };
  assert.equal(rival(one, "long"), "breaker");
  assert.equal(rival(one, "breaker"), "long");
  assert.equal(rival(one, "short"), "long");
});

test("a second setting is another option of the present test, and only a test with a pair has one", () => {
  const options = [{ id: "one" }, { id: "two" }];
  const lab = { controls: [{ id: "test", options: [{ id: "size", pair: ["one", "two"], options }, { id: "colour", options }] }] };
  assert.equal(tested(lab, { test: "colour" }).id, "colour");
  assert.deepEqual(["one", "two", "three", undefined].map((id) => second(lab, { test: "size", size: "one" }, id)), [undefined, "two", undefined, undefined]);
  assert.equal(second(lab, { test: "colour", colour: "one" }, "two"), undefined);
  assert.equal(second({ controls: [{ id: "servers", min: 1, max: 4 }] }, { servers: 2 }, "two"), undefined);
});

test("a choice changes the marked side, and the setting of the other side marks that side", () => {
  assert.deepEqual(choose({ a: "x", b: "y", side: "b" }, "z"), { a: "x", b: "z", side: "b" });
  assert.deepEqual(choose({ a: "x", b: "y", side: "a" }, "z"), { a: "z", b: "y", side: "a" });
  assert.deepEqual(choose({ a: "x", b: "y", side: "b" }, "x"), { a: "x", b: "y", side: "a" });
  assert.deepEqual(choose({ a: "x", b: "y", side: "b" }, "y"), { a: "x", b: "y", side: "b" });
});

test("a common event stands one time, and each other one names its side", () => {
  const left = [{ t: 0, kind: "start" }, { t: 2, kind: "late", id: "service" }, { t: 5, kind: "real", id: "service" }];
  const right = [{ t: 0, kind: "start" }, { t: 3, kind: "opens", id: "breaker" }, { t: 5.01, kind: "real", id: "service" }];
  assert.deepEqual(merge(left, right).map(({ t, side }) => [t, side]), [[0, undefined], [2, "a"], [3, "b"], [5, undefined]]);
});

test("the rod lands inside its ends and brakes near them", () => {
  assert.equal(landing(100, 500, [36, 376]), 180);
  assert.equal(landing(300, 2400, [36, 376]), 376);
  assert.equal(calmed(500, 80), 500);
  assert.equal(calmed(-2400, 0), -250);
});

test("a name stands in one line, and the legend has each kind one time", () => {
  assert.equal(plain("Timeout\n5 s"), "Timeout 5 s");
  assert.deepEqual(union(["price", "late"], ["late", "trial"]), ["price", "late", "trial"]);
});

test("inside a test all settings have one length and one set of totals, and the pair names two of them", () => {
  assert.equal(labs.length, 2);
  for (const lab of labs)
    for (const one of lab.controls[0].options) {
      const scenes = one.options.map(({ id }) => lab.step({ ...fresh(lab), test: one.id, [one.id]: id }).scene);
      const runs = scenes.map((scene) => (scene.calls ? outage(callSettings(scene)) : herd(herdSettings(scene))));
      assert.equal(new Set(runs.map(({ length }) => length)).size, 1, one.id);
      assert.equal(new Set(scenes.map(({ calls, herd }) => String((calls ?? herd).totals))).size, 1, one.id);
      assert.equal(new Set(one.pair).size, 2);
      assert.ok(one.pair.every((id) => one.options.some((option) => option.id === id)), one.id);
    }
});

test("each step of the time in a comparison moves it, up to both ends, and a step forward stops at each event", () => {
  const hooks = { ready: () => true, paused: () => false, pose() {}, state() {}, cut: (act) => act(), inFlight: () => 0, lost() {} };
  const walk = (list, length, way) => {
    const [from, end] = way > 0 ? [0, length] : [length, 0];
    let time = from;
    for (let i = 0; i <= list.length && time !== end; i++) {
      const to = beside(list, length, time, way);
      assert.ok((to - time) * way > 0, `${time} to ${to}`);
      const met = list.filter(({ t }) => t > time && t <= to);
      if (way > 0 && met.length) assert.ok(met.at(-1).t - met[0].t < 0.11, `${time} to ${to} passes ${met.map(({ kind }) => kind)}`);
      time = to;
    }
    assert.equal(time, end);
  };
  for (const lab of labs)
    for (const one of lab.controls[0].options) {
      const stories = one.options.map(({ id }) => {
        const { scene } = lab.step({ ...fresh(lab), test: one.id, [one.id]: id });
        const [Run] = runOf(scene);
        const story = new Run(scene, hooks);
        return { events: story.events(), length: story.length };
      });
      for (const left of stories)
        for (const right of stories.filter((story) => story !== left))
          for (const way of [1, -1]) walk(merge(left.events, right.events), left.length, way);
    }
});
