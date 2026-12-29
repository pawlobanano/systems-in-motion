import assert from "node:assert/strict";
import { test } from "node:test";
import "./three.mjs";
import { scenes, trials } from "./outages.mjs";

globalThis.matchMedia = () => ({ matches: false });
const THREE = await import("three");
const { Diorama } = await import("../web/diorama.js");
const { AWAITED, relative } = await import("../web/kit.js");
const { CALLS } = await import("../web/calls-marks.js");
const { layout } = await import("../web/layout.js");
const { nearest } = await import("../web/ports.js");
const { MODELS } = await import("../web/models.js");

const SLAB = [4.6, 1.7];
const all = [...scenes, ...trials.map(({ scene }) => scene)];
const choice = (name) => scenes.length + 1 + trials.findIndex((trial) => trial.name === name);

function open(step, view = "front", paused = false, spread = 1) {
  const world = { scene: new THREE.Scene(), tickers: new Set(), bloom: { shield() {} }, renderer: {}, camera: new THREE.PerspectiveCamera(), ask() {}, compile() {} };
  const diorama = new Diorama(world);
  Object.assign(diorama, { view, paused, spread });
  diorama.show(all[step - 1], "pl", { fresh: true });
  for (let i = 0; i < 60; i++) diorama.tick(0.05);
  const at = (t) => {
    diorama.seek(t);
    diorama.advance(0);
    return diorama.desk.stage.things.children.filter(({ visible }) => visible);
  };
  const local = (id, spot) => relative(spot, diorama.models.get(id).model.group);
  return { diorama, world, at, local };
}

const times = ({ calls: { length } }) => Array.from({ length: Math.round(length * 10) }, (_, i) => i / 10);
const moves = ({ name }) => /^(price|status|dot) /.test(name);
const over = ({ x, z }) => Math.abs(x) < SLAB[0] && Math.abs(z) < SLAB[1];

test("each drawn thing has a place and a size, at each moment and in both views", () => {
  for (const view of ["front", "iso"])
    all.forEach((scene, i) => {
      const { at } = open(i + 1, view);
      for (const t of times(scene)) for (const { name, position, scale, material } of at(t)) assert.ok([...position, ...scale, material.opacity].every(Number.isFinite), `${name} at ${t}`);
    });
});

test("a scene that opens paused draws its still picture when its shapes stand", () => {
  all.forEach((_, i) => {
    const { diorama } = open(i + 1, "front", true);
    assert.ok(diorama.desk.stage.things.children.some((thing) => thing.visible && moves(thing)));
  });
});

test("nothing of one copy goes over the slab of the other copy", () => {
  for (const [view, spread] of [["front", 1], ["iso", 1], ["front", "beside"], ["iso", "beside"]]) {
    const { diorama, at, local } = open(4, view, false, spread);
    for (const t of times(scenes[3])) {
      const things = at(t);
      const owners = new Map(diorama.traffic.pose().things.map((thing, i) => [`${thing.kind} ${i}`, thing.copy]));
      for (const thing of things.filter(moves)) {
        const owner = thing.name.startsWith("dot") ? thing.name.split(" ")[1] : owners.get(thing.name);
        const other = owner === "service" ? "service-b" : "service";
        assert.ok(!over(local(other, thing.position)), `${thing.name} of ${owner} at ${t} in ${view} ${spread}`);
      }
    }
  }
});

test("a request and an answer that pass each other in the lane stay apart", () => {
  const { diorama, at } = open(2);
  for (const t of [11.95, 12, 12.05, 12.1]) {
    const things = at(t);
    const [comes, goes] = ["walk", "back"].map((leg) => {
      const i = diorama.traffic.pose().things.findIndex((thing) => thing.leg === leg);
      return things.find(({ name }) => name === `price ${i}`).position;
    });
    assert.ok(comes.distanceTo(goes) > 1.5, `${t}: ${comes.distanceTo(goes)}`);
  }
});

test("a call that waits lies on the counter, and a refused call stops at the left post", () => {
  const { at, local, diorama } = open(2);
  const dots = (t) => at(t).filter(({ name }) => name.startsWith("dot"));
  const near = (id, name, spot) => local(id, spot).distanceTo(new THREE.Vector3(...diorama.models.get(id).model.spots[name]));
  assert.ok(dots(8).length === 2 && dots(8).every(({ position }) => local("carrier", position).z > 1.1));
  const stopped = dots(12.6).find(({ position }) => near("breaker", "left post", position) < 0.2);
  assert.ok(stopped);
});

test("two requests that wait stand apart, and the second comes no nearer than its place", () => {
  const { at, local } = open(scenes.length + 1);
  const seen = (t, name) => local("service", at(t).find((thing) => thing.name === name).position);
  const [first, second] = [seen(10.8, "status 4"), seen(10.8, "status 5")];
  assert.ok(first.distanceTo(second) > 1.2);
  for (const t of [9.6, 9.7, 9.8, 9.9]) assert.ok(seen(t, "status 5").z <= second.z + 0.01, `${t}`);
});

test("the blade follows the pose: up, a little up in a trial, and down", () => {
  const { diorama, at } = open(3);
  const blade = diorama.models.get("breaker").model.shell.children.find(({ isGroup }) => isGroup);
  const angles = [1, 1.9, 4, 7.5, 16.5].map((t) => (at(t), Math.round(THREE.MathUtils.radToDeg(blade.rotation.z))));
  assert.deepEqual(angles, [55, 0, 25, 55, 0]);
});

test("the rail of answers stands only at the buyers of this lesson", () => {
  const buyers = scenes[0].entities.find(({ kind }) => kind === "clients");
  assert.ok(MODELS.clients(buyers).spots["rail 1"]);
  assert.equal(MODELS.clients({ ...buyers, rail: false }).spots, undefined);
});

test("the labels of a lower copy hang below it and those of an upper copy above it", () => {
  const { diorama } = open(4);
  const height = (id) => diorama.models.get(id).model.top;
  for (const id of ["service", "breaker"]) assert.ok(height(id).z > 0 && height(`${id}-b`).z < 0);
  assert.deepEqual(["service", "breaker", "service-b", "breaker-b"].map((id) => diorama.models.get(id).model.tag.object.center.toArray()), [[1, 0], [0, 0], [1, 1], [0, 1]]);
});

test("a thing moves, comes and goes with no jump in one frame", () => {
  const FRAME = 0.8 / 60;
  const REACH = { dot: 1.8, price: 0.9, status: 0.9, bar: 0.1, fail: 0.1, mark: 0.9, refused: 0.9, gap: 0.1, late: 0.9 };
  const kind = ({ name }) => name.split(" ")[0];
  scenes.forEach((scene, i) => {
    const { at } = open(i + 1);
    const shown = (t) => at(t).map((thing) => ({ kind: kind(thing), spot: thing.position.clone(), seen: thing.material.opacity * thing.scale.y }));
    const lone = (things, others) => things.filter((thing) => thing.seen > 0.4 && !others.some((other) => other.kind === thing.kind && other.spot.distanceTo(thing.spot) < REACH[thing.kind]));
    let before = shown(0);
    for (let t = FRAME; t < scene.calls.length - 0.3; t += FRAME) {
      const now = shown(t);
      const jumps = [...lone(now, before), ...lone(before, now).filter(({ kind }) => kind !== "mark")].map(({ kind, seen }) => `${kind} ${seen.toFixed(2)} at ${t.toFixed(2)} of step ${i + 1}`);
      assert.deepEqual(jumps, []);
      before = now;
    }
  });
});

test("a status that waits too long has a sign over it until it goes in", () => {
  const { at } = open(1);
  const signs = (t) => at(t).filter(({ name }) => name.startsWith("late")).length;
  assert.deepEqual([7.5, 8.2, 9.6].map(signs), [0, 1, 0]);
});

test("the label of the carrier says that it is silent or slow, and only then", () => {
  const { createElement } = document;
  const made = [];
  document.createElement = (tag) => {
    made.push(createElement(tag));
    return made.at(-1);
  };
  const says = (step, times) => {
    made.length = 0;
    const { at } = open(step);
    const state = made.findLast(({ className }) => className === "state");
    return times.map((t) => (at(t), state.textContent));
  };
  assert.deepEqual([says(1, [2, 8]), says(choice("slow long"), [2, 8, 19])], [["", "milczy"], ["", "zwleka", ""]]);
  document.createElement = createElement;
});

test("a refused request has a minus over it and one at the contact, and another request has none", () => {
  const { at } = open(2);
  const signs = (t) => at(t).filter(({ name }) => /^(refused|gap)/.test(name)).length;
  assert.deepEqual([8, 12.75, 12.95, 13.8].map(signs), [0, 2, 1, 0]);
});

test("the window of the breaker has a clock in the pause, a ring in the trial and then a sign", () => {
  const { at, diorama } = open(3);
  const window = (t) => {
    at(t);
    const face = diorama.models.get("breaker").model.shell.children.find(({ material }) => material?.userData.face?.includes("clock"));
    const { clock, trial, sign } = JSON.parse(face.material.userData.face.split("|")[1]);
    return [clock === null ? null : Math.round(clock * 6), trial, sign];
  };
  assert.deepEqual([4, 6.7, 8, 12.8, 15.5, 17].map(window), [[null, true, null], [null, false, false], [5, false, null], [0, false, null], [null, false, true], [null, false, null]]);
});

test("the label of the breaker names its state", () => {
  const { createElement } = document;
  const made = [];
  document.createElement = (tag) => {
    made.push(createElement(tag));
    return made.at(-1);
  };
  const { at } = open(3);
  document.createElement = createElement;
  const states = made.filter(({ className }) => className === "state");
  const says = (t) => (at(t), states[0].textContent);
  assert.deepEqual([1, 4, 8, 16].map(says), ["open", "half-open", "open", "closed"]);
});

test("the hatch is down while the carrier is silent, and up when it answers", () => {
  const { at, diorama } = open(1);
  const hatch = diorama.models.get("carrier").model.shell.children.find(({ position }) => position.z === 1.04);
  const tall = (t) => (at(t), hatch.scale.y);
  assert.ok(tall(2) < 0.2 && tall(8) === 1);
});

test("a slow carrier has its hatch at one half and keeps its light", () => {
  const { at, diorama } = open(choice("slow long"));
  const parts = diorama.models.get("carrier").model.shell.children;
  const hatch = parts.find(({ position }) => position.z === 1.04);
  const sign = parts.find(({ position }) => position.y === 3.02);
  const looks = (t) => (at(t), [Math.round(100 * hatch.scale.y), sign.material.emissiveIntensity]);
  assert.deepEqual([2, 8, 17.3, 19].map(looks), [[10, 0.5], [55, 0.5], [44, 0.5], [10, 0.5]]);
});

test("the socket of the limit has one dot, and each dot starts and ends in it", () => {
  const { at, diorama } = open(choice("slow limit"));
  const model = diorama.models.get("service").model;
  const socket = model.at(model.spots.socket);
  const dots = (t) => at(t).filter(({ name }) => /^(dot|rest)/.test(name));
  for (const t of times(all[choice("slow limit") - 1])) {
    assert.ok(at(t).some(({ name }) => name === "collar service"));
    assert.equal(dots(t).length, 1, `${t}`);
  }
  const far = (t) => dots(t)[0].position.distanceTo(socket);
  assert.ok([3, 3.801, 4.799, 8.7 + 2.3].every((t) => far(t) < 0.05) && [4.2, 8.7].every((t) => far(t) > 3));
  assert.ok(open(choice("slow long")).at(3).every(({ name }) => !/^(collar|well|rest)/.test(name)));
});

test("a refusal by the limit has its second minus over the empty socket", () => {
  const { at, diorama } = open(choice("slow limit"));
  const model = diorama.models.get("service").model;
  const gap = at(8).find(({ name }) => name.startsWith("gap"));
  assert.ok(gap.position.distanceTo(model.at(model.spots.socket)) < 1e-6);
});

test("a taken place has no light, and only a status lights the store of the service", () => {
  const { at, diorama } = open(1);
  const parts = diorama.models.get("service").model.shell.children;
  const lamps = [-2, -0.15].map((x) => parts.find(({ position }) => position.x === x));
  const free = (t) => (at(t), lamps.map(({ material }) => material.emissive.getHex() > 0));
  const asks = (t) => (at(t), parts.at(-1).material.emissiveIntensity > 0);
  assert.deepEqual([0.3, 4.5, 8].map(free), [[true, true], [false, true], [false, false]]);
  assert.deepEqual([0.9, 4.5].map(asks), [true, false]);
});

test("only the tag of a trial has a dashed edge", () => {
  const edges = (trial) => {
    const seen = [];
    let dash = [];
    const pen = new Proxy({}, { get: (own, key) => own[key] ?? { setLineDash: (next) => (dash = next), stroke: () => seen.push([own.strokeStyle, dash.length > 0]), measureText: () => ({ width: 40 }) }[key] ?? (() => {}) });
    CALLS.draw.price(pen, CALLS.sizes.price, CALLS.inks.dark, { face: "ask", trial });
    return seen;
  };
  assert.deepEqual(edges(true)[0], [AWAITED, true]);
  assert.ok(edges(false).every(([colour, dashed]) => colour !== AWAITED && !dashed));
});

test("a fresh show hides the requests of the scene before, and a new theme changes the colour of a call", () => {
  const { diorama, world, at } = open(2);
  assert.ok(at(8).length > 0);
  const { dot } = diorama.desk.stage.skins;
  const colour = () => dot.emissive.getHexString();
  const dark = colour();
  Object.assign(world, { simple: () => false, setTheme() {} });
  diorama.hoop.setTheme = () => {};
  diorama.setTheme("light");
  assert.notEqual(colour(), dark);
  diorama.setTheme("dark");
  assert.equal(colour(), dark);
  diorama.show(all[2], "pl", { fresh: true });
  assert.ok(diorama.desk.stage.things.children.every(({ visible }) => !visible));
});

test("a new arrangement of two copies joins each wire at its nearest ports", () => {
  const { diorama } = open(4);
  diorama.spread = "beside";
  diorama.show(scenes[3], "pl");
  for (const { ends, ports } of diorama.wires.values()) assert.deepEqual(ports, nearest(ends));
});

test("a change of the view turns each shape", () => {
  for (const [from, to] of [["front", "iso"], ["iso", "front"]])
    scenes.forEach((scene, i) => {
      const { diorama } = open(i + 1, from);
      diorama.focus = () => {};
      diorama.setView(to);
      for (let t = 0; t < 40; t++) diorama.tick(0.05);
      const place = layout(scene, to);
      for (const [id, { model }] of diorama.models) assert.ok(Math.abs(model.group.rotation.y - place.get(id).turn) < 1e-6, `${id} of step ${i + 1} to ${to}`);
    });
});

test("an answer is the back of its request: it points to the buyers", () => {
  const { at, diorama } = open(3);
  const widths = (t) => {
    const kinds = at(t).filter(({ name }) => name.startsWith("price"));
    const { things } = diorama.traffic.pose();
    return kinds.map(({ name, scale }) => [things[name.split(" ")[1]].leg, Math.sign(scale.x)].join(" "));
  };
  assert.deepEqual(widths(5).sort(), ["buyer -1", "place 1"]);
});
