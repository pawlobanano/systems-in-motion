import assert from "node:assert/strict";
import { test } from "node:test";
import "./three.mjs";

globalThis.matchMedia = () => ({ matches: false });
const THREE = await import("three");
const { Diorama } = await import("../web/diorama.js");
const { lessons } = await import("./lessons.mjs");
const { fresh, views } = await import("../web/place.js");
const { MODEL } = await import("../web/traffic.js");

const [first, second] = ["load-balancing", "transactional-outbox"].map((id) => lessons.find((lesson) => lesson.id === id).steps.map(({ scene }) => scene));

function open(scene, paused = false) {
  const world = { scene: new THREE.Scene(), tickers: new Set(), bloom: { shield() {} }, renderer: {}, camera: new THREE.PerspectiveCamera(), ask() {}, compile() {} };
  const diorama = new Diorama(world);
  diorama.paused = paused;
  diorama.show(scene, "pl", { fresh: true });
  const run = (seconds) => {
    for (let i = 0; i < seconds * 20; i++) diorama.tick(0.05);
  };
  return { diorama, run };
}

test("each shape of a story turns to the reader when it appears", () => {
  const { diorama } = open(second[0]);
  for (const { model } of diorama.models.values()) assert.equal(model.group.rotation.y, Math.PI / 4);
});

test("a story waits until the shapes stand and their parts are in place", () => {
  const { diorama, run } = open(second[0]);
  run(0.8);
  assert.equal(diorama.traffic.time, 0);
  run(1);
  assert.ok(diorama.traffic.time > 0);
  diorama.show(second[1], "pl", { fresh: true });
  const { model } = diorama.models.get("db");
  while (!model.settled() || [...diorama.models.values()].some(({ rise }) => rise < 1)) {
    assert.equal(diorama.traffic.time, 0);
    run(0.05);
  }
  run(0.1);
  assert.ok(diorama.traffic.time > 0);
});

test("each scene of a lesson names the keys of its legend", () => {
  const { diorama } = open(second[0]);
  const all = (scenes) => [...new Set(diorama.legends(scenes).flat())].sort();
  assert.deepEqual(all(second), ["ack", "again", "line", "lost", "msg", "open", "pause", "row", "sent", "waits"]);
  assert.deepEqual(all(first), ["fail", "ping", "queue", "rejected", "req"]);
});

test("the traffic takes a changed scene, and only a new shape shows the scene again", () => {
  const { lab } = lessons.find(({ id }) => id === "load-balancing");
  const scene = (servers, rate) => lab.step({ ...fresh(lab), servers, rate }).scene;
  const { diorama } = open(scene(3, 6));
  const { traffic } = diorama;
  assert.equal(diorama.adopts(), true);
  assert.equal(diorama.adopt(scene(3, 12)), false);
  assert.deepEqual([diorama.traffic === traffic, traffic.balancer.rate, diorama.models.size], [true, 12, 5]);
  assert.equal(diorama.adopt(scene(4, 12)), true);
  assert.deepEqual([diorama.traffic === traffic, diorama.models.size], [true, 6]);
});

test("a paused step 3 stands at its still picture, and play starts it from zero", () => {
  const live = open(first[2]);
  live.run(first[2].still);
  const { diorama, run } = open(first[2], true);
  const broken = [];
  const { model } = diorama.models.get("app-3");
  model.breakDown = () => broken.push(diorama.traffic.time);
  diorama.show(first[2], "pl", { fresh: true });
  const picture = ({ traffic, beats }) => [traffic.read("app-3").state, traffic.wire("lb-app-3"), beats.strips.get("app-3").items.map(({ kind }) => kind).slice(-3), traffic.health()];
  assert.deepEqual(picture(diorama), [["broken", "unhealthy"], "down", ["fail", "fail", "fail"], { up: 2, all: 3 }]);
  assert.deepEqual(picture(diorama), picture(live.diorama));
  const totals = diorama.totals();
  run(2);
  assert.deepEqual(diorama.totals(), totals);
  diorama.paused = false;
  run(0.1);
  assert.deepEqual([diorama.traffic.read("app-3").state, diorama.traffic.wire("lb-app-3"), diorama.totals()[0].value], [["running"], "live", 0]);
  assert.deepEqual(broken, []);
  run(MODEL.breakAt);
  assert.equal(broken.length, 1);
});

test("a server glows when its queue is full, in step 1 and in the lab, and a new show keeps the glow", () => {
  const { lab } = lessons.find(({ id }) => id === "load-balancing");
  for (const scene of [first[0], lab.step({ ...fresh(lab), rate: 16 }).scene]) {
    const { diorama, run } = open(scene);
    const { model } = diorama.models.get("app-1");
    assert.equal(model.tag.root.dataset.state, "ok");
    run(15);
    assert.equal(model.tag.root.dataset.state, "hot");
    diorama.show(scene, "en");
    assert.equal(model.tag.root.dataset.state, "hot");
  }
});

test("a story takes no changed scene, and a fresh show makes a new run", () => {
  const { diorama } = open(second[0]);
  assert.equal(diorama.adopts(), false);
  const { traffic } = diorama;
  diorama.show(second[0], "pl", { fresh: true });
  assert.notEqual(diorama.traffic, traffic);
});

test("only the shape of the present test has a marked name", () => {
  const { lab } = lessons.find(({ id }) => id === "transactional-outbox");
  const marked = (scene) => {
    const names = new Set();
    const toggle = (id) => (name, on) => name === "tested" && on && names.add(id);
    const { diorama } = open(scene);
    for (const [id, { model }] of diorama.models) model.tag.root.classList.toggle = toggle(id);
    diorama.show(scene, "pl");
    return [...names];
  };
  for (const test of ["service", "relay", "warehouse"]) assert.deepEqual(marked(lab.step({ ...fresh(lab), test }).scene), [test]);
  assert.deepEqual(second.flatMap(marked), []);
});

test("the frame of each choice of the outbox lab has the same room over the warehouse", () => {
  const { lab } = lessons.find(({ id }) => id === "transactional-outbox");
  const tops = views(lab, fresh(lab)).map((scene) => {
    const { diorama } = open(scene);
    return diorama.models.get("warehouse").model.top.y;
  });
  assert.equal(new Set(tops).size, 1);
});

test("a design with fewer shapes measures the camera with each shape of the widest one", () => {
  const { lab } = lessons.find(({ id }) => id === "transactional-outbox");
  const scene = (service) => lab.step({ ...fresh(lab), test: "service", service }).scene;
  for (const service of ["commit", "send", "outbox"]) {
    const { diorama } = open(scene(service));
    assert.equal(diorama.marks(1, scene("outbox")).filter(({ element }) => element).length, 5, service);
  }
});

test("the camera keeps room for the label of a breaker that the present setting does not have", () => {
  const { lab } = lessons.find(({ id }) => id === "circuit-breaker");
  const scene = (places) => lab.step({ ...fresh(lab), test: "places", places }).scene;
  const framed = (places) => {
    const { diorama } = open(scene(places));
    let marks;
    Object.assign(diorama, { view: "iso", widest: lab.step({ ...fresh(lab), ...lab.widest }).scene, trial: () => ({ areas: [{}], whole: false }) });
    diorama.show(scene(places), "pl", { fresh: true });
    diorama.world.focus = (each) => ((marks = each), {});
    diorama.focus();
    return marks.filter(({ element }) => element).map(({ at }) => at.toArray().map((n) => n.toFixed(3)).join());
  };
  assert.equal(framed("long").length, 4);
  assert.deepEqual(framed("long"), framed("long-breaker"));
});

test("a slow server has a clock while it works, and a failed health check shows no cross", () => {
  const { lab } = lessons[0];
  const { diorama, run } = open(lab.step({ ...fresh(lab), rate: 0 }).scene);
  const clock = () => diorama.models.get("app-2").model.group.children.find(({ isSprite }) => isSprite).visible;
  assert.equal(clock(), false);
  diorama.drag("app-2");
  assert.equal(clock(), true);
  diorama.toggle("app-2");
  assert.equal(clock(), false);
  run(8);
  assert.deepEqual([diorama.traffic.health().up, diorama.badges.live.length], [2, 0]);
  diorama.toggle("app-2");
  assert.equal(clock(), true);
});

function push(diorama, scene) {
  Object.assign(diorama.world, { lend: () => () => {}, steer() {} });
  return diorama.open(scene, { paused: false, frame() {} });
}

const look = (diorama) => [...diorama.models].map(([id, { model, spot }]) => [id, model.group.position.toArray(), model.group.rotation.y, spot.toArray(), model.tag.name.textContent]);

test("a push that goes back leaves the shapes, the wires and the moment of the story as they were", () => {
  const { diorama, run } = open(second[0]);
  run(4);
  const { traffic } = diorama;
  const [before, time, children, pickables] = [look(diorama), traffic.time, diorama.root.children.length, diorama.pickables];
  const passage = push(diorama, second[1]);
  for (const share of [0.2, 0.7, 1, 0.4]) {
    passage.set(share);
    diorama.tick(0.05);
  }
  assert.ok(passage.enter.length > 0 && diorama.root.children.length > children);
  diorama.close(false);
  assert.deepEqual(look(diorama), before);
  assert.deepEqual([diorama.traffic === traffic, traffic.time, diorama.pickables === pickables], [true, time, true]);
  run(0.1);
  assert.equal(diorama.root.children.length, children);
  assert.ok(traffic.time > time);
});

test("a finished push puts the new shapes on their places, and the next show moves nothing", () => {
  const { diorama, run } = open(first[0]);
  run(3);
  push(diorama, first[1]).set(0.8);
  diorama.close(true);
  const landed = look(diorama);
  diorama.show(first[1], "pl", { fresh: true, turned: true });
  run(0.05);
  assert.deepEqual(look(diorama), landed);
  assert.deepEqual([...diorama.models.keys()].sort(), first[1].entities.map(({ id }) => id).sort());
  assert.ok([...diorama.models.values()].every(({ rise, glide, spot, model }) => rise === 1 && !glide && model.group.position.equals(spot)));
});

test("a move back over a break changes the state of the shape and plays no crash and no start", () => {
  const { diorama, run } = open(second[0]);
  run(3);
  const { model } = diorama.models.get("service");
  const plays = [];
  model.breakDown = () => plays.push("crash");
  model.bootUp = () => plays.push("start");
  const at = (time) => {
    diorama.seek(time);
    run(0.05);
    return [plays.splice(0), diorama.traffic.read("service").state[0]];
  };
  assert.deepEqual([9, 11, 9, 1, 9].map(at), [
    [["crash"], "broken"],
    [["start"], "running"],
    [[], "broken"],
    [[], "running"],
    [["crash"], "broken"],
  ]);
});
