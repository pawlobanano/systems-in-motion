import assert from "node:assert/strict";
import { test } from "node:test";
import loadBalancing from "../web/lessons/load-balancing.js";
import { fresh } from "../web/place.js";
import { MODEL, Traffic } from "../web/traffic.js";

const lab = (servers, rate) => loadBalancing.lab.step({ ...fresh(loadBalancing.lab), servers, rate }).scene;
const DT = 0.01;
const close = (actual, expected, what) => assert.ok(Math.abs(actual - expected) <= DT * 1.5, `${what}: ${actual} is not ${expected}`);

function run(scene) {
  const ends = new Map(scene.links.map((link) => [link.id, link.to]));
  const log = { checks: [], wires: [], failed: [], missed: [], slowed: [], passed: [], beats: [], hot: [], later: [] };
  let clock = 0;
  let frame = 0;
  const quiet = () => {};
  const traffic = new Traffic(scene, {
    send: (link, kind, land) => {
      if (kind === "ping") log.checks.push({ at: clock, frame, link });
      if (log.hold) log.later.push(() => land(ends.get(link)));
      else land(ends.get(link));
    },
    passed: (id, kind) => kind === "ping" && log.passed.push(id),
    failed: (id) => log.failed.push(id),
    missed: (id) => log.missed.push(id),
    slowed: (id, on) => log.slowed.push([id, on]),
    beat: (id, result) => log.beats.push({ id, result, wires: log.wires.length }),
    chose: quiet,
    queued: quiet,
    hot: (id, on) => log.hot.push([id, on]),
    served: quiet,
    dropped: quiet,
    lost: quiet,
    state: quiet,
    inFlight: () => log.later.length,
  });
  let shown = scene;
  const wires = () => new Map(shown.links.map((link) => [link.id, traffic.wire(link.id)]));
  let last = wires();
  const adopt = (next) => {
    traffic.adopt(next);
    shown = next;
    last = wires();
  };
  const ticks = (seconds) => {
    for (let i = Math.round(seconds / DT); i > 0; i--) {
      frame++;
      clock += DT;
      traffic.tick(DT);
      const next = wires();
      for (const [link, wire] of next) if (last.get(link) !== wire) log.wires.push({ link, wire });
      last = next;
    }
  };
  return { traffic, log, ticks, adopt, wires, now: () => clock };
}

function intervals(checks, from = 0) {
  const by = new Map();
  for (const check of checks.filter((c) => c.at >= from)) by.set(check.link, [...(by.get(check.link) ?? []), check.at]);
  return [...by].map(([link, times]) => [link, times.slice(1).map((at, i) => at - times[i])]);
}

const together = (checks) => checks.filter((check, i) => i > 0 && checks[i - 1].frame === check.frame);

test("each server gets one health check every checkEvery, and one check leaves at a time", () => {
  for (let count = 1; count <= 5; count++) {
    const { log, ticks } = run(lab(count, 6));
    ticks(12);
    close(log.checks[0].at, 0.4, "the first check");
    const pairs = intervals(log.checks);
    assert.equal(pairs.length, count);
    for (const [link, list] of pairs) for (const gap of list) close(gap, MODEL.checkEvery, link);
    for (let i = 1; i < log.checks.length; i++) close(log.checks[i].at - log.checks[i - 1].at, MODEL.checkEvery / count, `the gap with ${count}`);
    assert.deepEqual(together(log.checks), []);
  }
});

test("no two checks leave together after adopt() with more and with fewer servers", () => {
  const { log, ticks, adopt, now } = run(lab(3, 6));
  for (const count of [5, 2, 4, 1, 5]) {
    ticks(3.37);
    adopt(lab(count, 6));
    const from = now() + 2 * MODEL.checkEvery;
    ticks(6);
    const pairs = intervals(log.checks, from);
    assert.equal(pairs.length, count);
    for (const [link, list] of pairs) for (const gap of list) close(gap, MODEL.checkEvery, link);
  }
  assert.deepEqual(together(log.checks), []);
});

test("no two checks leave together when a server comes back into the wrap-around gap", () => {
  const { log, ticks, adopt } = run(lab(2, 6));
  ticks(0.5);
  adopt(lab(1, 6));
  ticks(0.5);
  adopt(lab(2, 6));
  ticks(4);
  assert.deepEqual(together(log.checks), []);
});

test("a server-count change does not move the checks of the servers that stay", () => {
  const { log, ticks, adopt } = run(lab(4, 6));
  ticks(2.85);
  adopt(lab(3, 6));
  ticks(0.15);
  adopt(lab(5, 6));
  ticks(6);
  const stay = intervals(log.checks).filter(([link]) => ["lb-app-1", "lb-app-2", "lb-app-3"].includes(link));
  assert.equal(stay.length, 3);
  for (const [link, list] of stay) for (const gap of list) close(gap, MODEL.checkEvery, link);
  assert.deepEqual(together(log.checks), []);
});

test("a down server turns unhealthy after unhealthyAfter failed checks and healthy after healthyAfter passed checks", () => {
  const { traffic, log, ticks } = run(lab(3, 0));
  ticks(2);
  traffic.toggle("app-2");
  const fails = () => log.missed.filter((id) => id === "app-2").length;
  while (!log.wires.length) ticks(DT);
  assert.deepEqual(log.wires, [{ link: "lb-app-2", wire: "down" }]);
  assert.equal(fails(), MODEL.unhealthyAfter);
  assert.deepEqual(traffic.totals().at(-1), { name: "healthy", value: "2/3", warn: true });
  traffic.toggle("app-2");
  const passes = log.passed.filter((id) => id === "app-2").length;
  while (log.wires.length < 2) ticks(DT);
  assert.deepEqual(log.wires[1], { link: "lb-app-2", wire: "live" });
  assert.equal(log.passed.filter((id) => id === "app-2").length - passes, MODEL.healthyAfter);
  assert.deepEqual(traffic.totals().at(-1), { name: "healthy", value: "3/3", warn: false });
});

test("the check of a removed server does nothing", () => {
  const { log, ticks, adopt, wires } = run(lab(3, 0));
  log.hold = true;
  ticks(1.5);
  assert.ok(log.checks.some((c) => c.link !== "lb-app-1"));
  adopt(lab(1, 0));
  const before = wires();
  const seen = [log.passed.length, log.failed.length, log.beats.length];
  for (const land of log.later.splice(0)) land();
  const kept = log.checks.filter((c) => c.link === "lb-app-1").length;
  assert.equal(log.passed.length - seen[0], kept);
  assert.equal(log.failed.length, seen[1]);
  assert.deepEqual(wires(), before);
  assert.equal(log.beats.length - seen[2], kept);
  assert.ok(log.beats.slice(seen[2]).every((b) => b.id === "app-1"));
});

test("in step 3 app-3 breaks on time, fails, turns unhealthy and comes back, in each loop", () => {
  const { traffic, log, ticks } = run(loadBalancing.steps[2].scene);
  const state = () => traffic.read("app-3").state;
  for (let loop = 0; loop < 2; loop++) {
    ticks(MODEL.breakAt - 0.05);
    assert.deepEqual([state(), traffic.health().up, log.failed.length], [["running"], 3, 0]);
    log.failed.length = 0;
    ticks(0.1);
    assert.deepEqual([state(), traffic.health().up], [["broken"], 3]);
    ticks(MODEL.unhealthyAfter * MODEL.checkEvery);
    assert.deepEqual([state(), traffic.health().up, traffic.wire("lb-app-3")], [["broken", "unhealthy"], 2, "down"]);
    assert.deepEqual([log.missed.length, log.failed.length > 0], [MODEL.unhealthyAfter, true]);
    ticks(MODEL.brokenFor - MODEL.unhealthyAfter * MODEL.checkEvery);
    assert.deepEqual([state(), traffic.health().up], [["unhealthy"], 2]);
    ticks(MODEL.breakEvery - MODEL.breakAt - MODEL.brokenFor - 0.05);
    assert.deepEqual([state(), traffic.health().up], [["running"], 3]);
    log.failed.length = 0;
    log.missed.length = 0;
  }
  assert.equal(traffic.totals().find(({ name }) => name === "dropped").value, 0);
});

test("two servers carry the traffic of the clients, and one server does not", () => {
  assert.ok(2 * MODEL.serviceRate > MODEL.clientRate && MODEL.clientRate > MODEL.serviceRate);
  const totals = loadBalancing.steps.map(({ scene }) => {
    const { traffic, ticks } = run(scene);
    assert.equal(traffic.read("clients").sending, MODEL.clientRate);
    ticks(60);
    return traffic.totals().find(({ name }) => name === "dropped").value > 0;
  });
  assert.deepEqual(totals, [true, false, false]);
});

const results = (beats, id) => beats.filter((b) => b.id === id).map((b) => b.result);

test("each health check that lands gives one result for its server", () => {
  const { log, ticks } = run(lab(3, 6));
  ticks(MODEL.checkEvery * 5);
  assert.equal(log.beats.length, log.checks.length);
  for (const id of ["app-1", "app-2", "app-3"]) {
    assert.ok(results(log.beats, id).length >= 4);
    assert.ok(results(log.beats, id).every((result) => result === "pass"));
  }
});

test("a broken server gets fail results before it turns unhealthy, and pass results after a repair", () => {
  const { traffic, log, ticks } = run(lab(3, 0));
  ticks(4);
  const broke = log.beats.length;
  traffic.toggle("app-2");
  while (!log.wires.length) ticks(DT);
  const fails = log.beats.slice(broke).filter((b) => b.id === "app-2");
  assert.deepEqual(fails.map((b) => [b.result, b.wires]), Array(MODEL.unhealthyAfter).fill(["fail", 0]));
  const fixed = log.beats.length;
  traffic.toggle("app-2");
  while (log.wires.length < 2) ticks(DT);
  const passes = log.beats.slice(fixed).filter((b) => b.id === "app-2");
  assert.deepEqual(passes.map((b) => [b.result, b.wires]), Array(MODEL.healthyAfter).fill(["pass", 1]));
  assert.ok(log.beats.filter((b) => b.id !== "app-2").every((b) => b.result === "pass"));
});

test("a new run starts from zero", () => {
  const old = run(lab(3, 30));
  old.ticks(5);
  old.traffic.toggle("app-2");
  old.ticks(5);
  assert.equal(old.traffic.wire("lb-app-2"), "down");
  assert.ok(old.traffic.totals().every(({ value, warn }) => value !== 0 || warn === undefined));
  const { traffic, log, ticks } = run(lab(3, 30));
  assert.deepEqual(
    traffic.totals().map(({ value, warn }) => [value, Boolean(warn)]),
    [[0, false], [0, false], [0, false], [0, false], [0, false], ["3/3", false]],
  );
  assert.equal(traffic.wire("lb-app-2"), "live");
  ticks(0.5);
  assert.deepEqual(log.beats, [{ id: "app-1", result: "pass", wires: 0 }]);
});

test("in step 3 app-3 fails its health checks while it is broken, and the others pass", () => {
  const { log, ticks } = run(loadBalancing.steps[2].scene);
  ticks(MODEL.breakAt + MODEL.brokenFor);
  assert.match(results(log.beats, "app-3").join(" "), /^(pass )+(fail ?)+$/);
  for (const id of ["app-1", "app-2"]) assert.ok(results(log.beats, id).every((result) => result === "pass"));
});

const value = (traffic, name) => traffic.totals().find((total) => total.name === name);

test("the totals stand in the order of the strip, and dropped, failed and healthy give their warnings", () => {
  const { traffic, log, ticks } = run(lab(2, 12));
  assert.deepEqual(
    traffic.totals().map(({ name }) => name),
    ["served", "inFlight", "queued", "dropped", "failed", "healthy"],
  );
  ticks(12);
  assert.ok(value(traffic, "served").value > 0 && value(traffic, "queued").value > 0);
  assert.deepEqual([value(traffic, "dropped").warn, value(traffic, "failed").warn, value(traffic, "healthy").warn], [true, false, false]);
  const servers = ["app-1", "app-2"].map((id) => traffic.read(id));
  for (const [total, live] of [["served", "served"], ["dropped", "dropped"], ["queued", "waiting"]]) assert.equal(value(traffic, total).value, servers[0][live] + servers[1][live]);
  traffic.toggle("app-1");
  assert.equal(value(traffic, "failed").warn, true);
  assert.equal(value(traffic, "healthy").warn, false);
  log.hold = true;
  ticks(0.5);
  assert.ok(log.later.length > 0);
  assert.equal(value(traffic, "inFlight").value, log.later.length);
});

test("a scene with no server has a dash for the healthy servers and no warning", () => {
  const { traffic } = run({ entities: [], links: [] });
  assert.deepEqual(value(traffic, "healthy"), { name: "healthy", value: "–", warn: false });
});

test("the legend holds the kinds of the scene, then the queue and the rejected request", () => {
  const legends = loadBalancing.steps.map(({ scene }) => run(scene).traffic.legend());
  assert.deepEqual(legends, [
    ["req", "queue", "rejected"],
    ["req", "queue", "rejected"],
    ["req", "ping", "fail", "queue", "rejected"],
  ]);
  assert.deepEqual(run(lab(3, 0)).traffic.legend(), ["req", "ping", "fail", "queue", "rejected"]);
});

test("a server reads as running, full, off and unhealthy", () => {
  const { traffic, ticks } = run(lab(1, 12));
  assert.deepEqual(traffic.read("app-1"), { down: false, slow: false, healthy: true, hot: false, full: false, rate: MODEL.serviceRate, waiting: 0, served: 0, dropped: 0, state: ["running"] });
  while (!traffic.read("app-1").full) ticks(DT);
  assert.deepEqual([traffic.read("app-1").waiting, traffic.read("app-1").state], [MODEL.maxWaiting, ["overloaded", "full"]]);
  traffic.toggle("app-1");
  assert.deepEqual([traffic.read("app-1").down, traffic.read("app-1").state], [true, ["broken"]]);
  ticks(2 * MODEL.checkEvery + 0.1);
  traffic.toggle("app-1");
  assert.deepEqual(traffic.read("app-1").state, ["unhealthy"]);
});

test("a server is overloaded from the moment its queue is full until less than half of it waits", () => {
  const { traffic, log, ticks } = run(loadBalancing.steps[0].scene);
  assert.deepEqual(traffic.read("app-1").state, ["running"]);
  while (!traffic.read("app-1").full) ticks(DT);
  assert.deepEqual(traffic.read("app-1").state, ["overloaded", "full"]);
  ticks(30);
  assert.deepEqual(log.hot, [["app-1", true]]);
  traffic.flows[0].rate = 1;
  while (traffic.read("app-1").hot) ticks(DT);
  assert.deepEqual([traffic.read("app-1").waiting, traffic.read("app-1").state], [3, ["running"]]);
  assert.deepEqual(log.hot, [["app-1", true], ["app-1", false]]);
});

test("a broken server is not overloaded, and neither is a repaired one", () => {
  const { traffic, ticks } = run(lab(1, 12));
  ticks(10);
  assert.equal(traffic.read("app-1").hot, true);
  traffic.toggle("app-1");
  assert.equal(traffic.read("app-1").hot, false);
  traffic.toggle("app-1");
  assert.equal(traffic.read("app-1").hot, false);
});

test("a shape that is no server reads the algorithm, the healthy servers and the rate", () => {
  const { traffic } = run(lab(3, 6));
  assert.deepEqual(traffic.read("lb"), { algorithm: "round robin", healthy: "3/3", sending: 6 });
  assert.deepEqual(run(loadBalancing.steps[0].scene).traffic.read("clients"), { algorithm: "round robin", healthy: "1/1", sending: MODEL.clientRate });
});
