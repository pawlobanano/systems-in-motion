import assert from "node:assert/strict";
import { test } from "node:test";
import loadBalancing from "../web/lessons/load-balancing.js";
import { MODEL, Traffic } from "../web/traffic.js";

const ALGORITHMS = ["round robin", "least connections"];
const TICK = 1 / 60;
const LEGS = { clients: 1.1, lb: 0.8 };
const lab = (servers, rate, algorithm) => loadBalancing.lab.step({ servers, rate, algorithm }).scene;

function run(scene) {
  const from = new Map(scene.links.map((link) => [link.id, link]));
  const log = { sent: 0, chosen: [], failed: [], missed: [], results: [] };
  const quiet = () => {};
  let air = [];
  const traffic = new Traffic(scene, {
    ...Object.fromEntries(["passed", "queued", "hot", "served", "dropped", "lost", "state", "slowed"].map((name) => [name, quiet])),
    send: (id, kind, land) => {
      const link = from.get(id);
      if (kind === "req" && link.from === "clients") log.sent++;
      air.push({ left: LEGS[link.from], kind, land: () => land(link.to) });
    },
    chose: (_, id) => log.chosen.push(from.get(id).to),
    failed: (id) => log.failed.push(id),
    missed: (id) => log.missed.push(id),
    beat: (id, result) => log.results.push([id, result]),
    inFlight: () => air.filter(({ kind }) => kind === "req").length,
  });
  const play = (seconds) => {
    for (let i = Math.round(seconds / TICK); i > 0; i--) {
      traffic.tick(TICK);
      for (const packet of air) packet.left -= TICK;
      const landed = air.filter(({ left }) => left <= 0);
      air = air.filter(({ left }) => left > 0);
      for (const { land } of landed) land();
    }
  };
  const total = (name) => traffic.totals().find((each) => each.name === name).value;
  const kept = () => [...traffic.servers.values()].reduce((sum, { queue }) => sum + queue, 0);
  const counted = () => total("served") + total("dropped") + total("failed") + total("inFlight") + kept();
  return { traffic, log, play, total, counted };
}

test("with one slow server, round robin fills its queue and rejects, and least connections does not", () => {
  const [turns, least] = ALGORITHMS.map((algorithm) => {
    const { traffic, play, total, log } = run(lab(3, 6, algorithm));
    traffic.drag("app-2");
    play(60);
    assert.deepEqual([log.sent, traffic.health().up], [360, 3]);
    return { dropped: total("dropped"), slow: traffic.read("app-2") };
  });
  assert.deepEqual([turns.dropped, turns.slow.waiting], [51, MODEL.maxWaiting]);
  assert.equal(least.dropped, 0);
  assert.ok(least.slow.waiting <= 2);
  for (const { slow } of [turns, least]) assert.equal(slow.served, 57);
});

test("no request goes missing at each rate, with each number of servers, with a slow server that breaks and comes back", () => {
  for (const algorithm of ALGORITHMS) {
    for (let servers = 1; servers <= 5; servers++) {
      for (let rate = 1; rate <= 16; rate++) {
        const { traffic, play, log, counted } = run(lab(servers, rate, algorithm));
        const same = (when) => assert.equal(counted(), log.sent, `${algorithm}, ${servers} servers, ${rate}/s, ${when}`);
        play(3);
        traffic.drag("app-1");
        play(9);
        same("slow");
        traffic.toggle("app-1");
        play(5);
        same("broken");
        traffic.toggle("app-1");
        play(5);
        assert.equal(traffic.read("app-1").rate, MODEL.slowRate);
        traffic.drag("app-1");
        play(5);
        same("fast");
      }
    }
  }
});

test("least connections counts the requests on their way, and equal servers get their turn", () => {
  const { traffic, play, log } = run(lab(3, 2, "least connections"));
  play(20);
  const order = log.chosen.slice(0, 12);
  assert.deepEqual(order, Array.from({ length: 12 }, (_, i) => `app-${(i % 3) + 1}`));
  assert.ok([...traffic.servers.values()].every(({ coming }) => coming >= 0));
});

test("least connections sends the most requests to a broken server until its checks find the failure", () => {
  const { traffic, play, log } = run(lab(3, 12, "least connections"));
  play(8);
  traffic.toggle("app-2");
  log.chosen.length = 0;
  while (traffic.health().up === 3) play(TICK);
  const count = (id) => log.chosen.filter((each) => each === id).length;
  assert.ok(count("app-2") > count("app-1") && count("app-2") > count("app-3"));
  log.chosen.length = 0;
  play(3);
  assert.equal(count("app-2"), 0);
});

test("a change of the algorithm keeps the totals, the queues and the slow server", () => {
  const { traffic, play, total } = run(lab(3, 6, "round robin"));
  traffic.drag("app-2");
  play(20);
  const before = [total("served"), total("dropped"), traffic.read("app-2").waiting];
  traffic.adopt(lab(3, 6, "least connections"));
  assert.deepEqual([total("served"), total("dropped"), traffic.read("app-2").waiting], before);
  assert.deepEqual([traffic.read("lb").algorithm, traffic.read("app-2").slow], ["least connections", true]);
  play(5);
  const { dropped } = traffic.read("app-2");
  play(20);
  assert.equal(traffic.read("app-2").dropped, dropped);
});

test("a slow server passes its health checks, and a new server in its place is not slow", () => {
  const { traffic, play, log } = run(lab(3, 16, "round robin"));
  traffic.drag("app-3");
  play(20);
  assert.ok(log.results.length > 40 && log.results.every(([, result]) => result === "pass"));
  assert.deepEqual(traffic.read("app-3").state, ["slowed", "overloaded", "full"]);
  traffic.adopt(lab(2, 16, "round robin"));
  traffic.adopt(lab(3, 16, "round robin"));
  assert.equal(traffic.read("app-3").slow, false);
});

test("a change of speed keeps the finished part of the present request", () => {
  const { traffic } = run(lab(1, 1, "round robin"));
  traffic.land("app-1");
  traffic.tick(0.2);
  traffic.drag("app-1");
  traffic.tick(0.35);
  assert.equal(traffic.read("app-1").served, 0);
  traffic.tick(0.06);
  assert.equal(traffic.read("app-1").served, 1);
});

test("a broken server has no change of speed", () => {
  const { traffic } = run(lab(2, 6, "round robin"));
  traffic.toggle("app-1");
  assert.equal(traffic.drag("app-1"), false);
  assert.equal(traffic.drag("lb"), false);
});

test("a failed health check is no failed request", () => {
  const { traffic, play, log, total } = run(lab(2, 0, "round robin"));
  traffic.toggle("app-1");
  play(6);
  assert.ok(log.missed.length > 2 && log.missed.every((id) => id === "app-1"));
  assert.deepEqual([log.failed, total("failed")], [[], 0]);
});
