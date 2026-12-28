import assert from "node:assert/strict";
import { test } from "node:test";
import "./three.mjs";
import { scenes, trials } from "./barriers.mjs";

globalThis.matchMedia = () => ({ matches: false });
const THREE = await import("three");
const { FLOOR } = await import("../web/barrier-models.js");
const { Diorama } = await import("../web/diorama.js");
const { layout } = await import("../web/layout.js");

const VIEWS = ["front", "iso"];
const all = [...scenes.map((scene, i) => ({ name: `step ${i + 1}`, scene })), ...trials];
const times = ({ barrier: { length } }) => Array.from({ length: Math.round(length * 10) }, (_, i) => i / 10);

function open(scene, view = "front") {
  const world = { scene: new THREE.Scene(), tickers: new Set(), bloom: { shield() {} }, renderer: {}, camera: new THREE.PerspectiveCamera(), ask() {}, compile() {} };
  const diorama = new Diorama(world);
  diorama.view = view;
  const show = (next) => {
    diorama.show(next, "pl", { fresh: true });
    for (let i = 0; i < 80; i++) diorama.tick(0.05);
  };
  show(scene);
  const at = (t) => {
    diorama.seek(t);
    diorama.advance(0);
    return new Map(diorama.barrier.stage.things.children.filter(({ visible }) => visible).map((thing) => [thing.name, thing]));
  };
  return { diorama, show, at };
}

const light = (hex) => [0, 1, 2].map((i) => ((hex >> (16 - 8 * i)) & 255) / 255).reduce((sum, v, i) => sum + [0.2126, 0.7152, 0.0722][i] * (v > 0.04045 ? ((v + 0.055) / 1.055) ** 2.4 : v / 12.92), 0.05);
const contrast = (one, other) => Math.max(light(one) / light(other), light(other) / light(one));

test("each drawn thing has a place and a size that the graphics card can draw, at each moment and in each view", () => {
  for (const view of VIEWS)
    for (const { name, scene } of all) {
      const { at } = open(scene, view);
      for (const t of times(scene))
        for (const [key, { position, scale, material }] of at(t)) {
          assert.ok([...position, ...scale, material.opacity].every(Number.isFinite), `${name} ${key} at ${t}`);
          assert.ok(Math.min(scale.x, scale.y) >= 0.01 * scale.z, `${name} ${key} at ${t}`);
        }
    }
});

test("no shape moves between the steps and the settings of the lab", () => {
  for (const view of VIEWS) {
    const spots = new Map();
    for (const { name, scene } of all) for (const [id, spot] of layout(scene, view)) assert.deepEqual(spot, spots.get(id) ?? spots.set(id, spot).get(id), `${name} ${id}`);
  }
});

test("the frame of the scene stays the same in each step with a guard and in the lab", () => {
  for (const view of VIEWS) {
    const { diorama, show } = open(scenes[1], view);
    const frame = () => diorama.marks(1).map(({ at: { x, y, z } }) => [x, y, z].map((v) => Math.round(v * 1e4) / 1e4));
    const first = frame();
    for (const { name, scene } of all.slice(2)) {
      show(scene);
      assert.deepEqual(frame(), first, name);
    }
  }
});

test("the guard makes the frame of step 1 no larger in the width", () => {
  for (const [view, across] of [["front", [1, 0, 0]], ["iso", [1, 0, -1]]]) {
    const wide = (scene) => {
      const marks = open(scene, view).diorama.marks(1).filter(({ element }) => !element).map(({ at }) => at.dot(new THREE.Vector3(...(view === "front" ? [1, 0, -1] : across)).normalize()));
      return [Math.min(...marks), Math.max(...marks)].map((v) => Math.round(v * 100) / 100);
    };
    assert.deepEqual(wide(scenes[1]), wide(scenes[0]), view);
  }
});

test("a card that stands at the barrier has the arm on its top edge", () => {
  const { diorama, at } = open(scenes[1]);
  const card = at(5.7).get("list 0 ask");
  card.updateWorldMatrix(true, false);
  const top = new THREE.Box3().setFromObject(card).max.y;
  const arm = diorama.models.get("guard").model.shell.children.find(({ type, position }) => type === "Group" && position.y === 1);
  assert.ok(Math.abs(top - arm.position.y) < 0.08, `${top}`);
});

test("the lit floor is clear against the dark one, and the wave on it is quiet", () => {
  for (const { off, lit, wave } of Object.values(FLOOR)) {
    assert.ok(contrast(lit, off) >= 2);
    assert.ok(contrast(lit, wave) >= 1.04 && contrast(lit, wave) <= 1.15);
  }
});

test("the wave has one period for each lane, bands of one width, and goes on over the middle", () => {
  const { diorama } = open(scenes[1]);
  const { model } = diorama.models.get("guard");
  const halves = model.pickables.filter(({ geometry, position }) => geometry.attributes.position.count > 100 && position.y === 0.03).sort((a, b) => a.position.x - b.position.x);
  const edges = ({ geometry, position: { x: middle } }, x) => {
    const { position } = geometry.attributes;
    const all = Array.from({ length: position.count }, (_, i) => [position.getX(i) + middle, position.getZ(i)]);
    const near = Math.min(...all.map(([own]) => Math.abs(own - x)));
    return [...new Set(all.filter(([own]) => Math.abs(own - x) < near + 1e-4).map(([, z]) => Math.round(z * 1e3) / 1e3))].sort((a, b) => a - b);
  };
  const same = (one, other) => one.length === other.length && one.every((z, i) => Math.abs(z - other[i]) < 0.03);
  const [left, right] = halves;
  assert.ok(same(edges(left, 0), edges(right, 0)));
  assert.ok(same(edges(left, -2), edges(left, -1)));
  const [, back, near, front] = edges(right, 0.5);
  assert.ok([near - back, front - near].every((wide) => Math.abs(wide - 0.2125) < 0.01), `${edges(right, 0.5)}`);
});

test("the dark bands of the arms lie over the gaps between the lanes", () => {
  const { diorama, at } = open(scenes[1]);
  at(5.7);
  const { shell } = diorama.models.get("guard").model;
  shell.updateWorldMatrix(true, true);
  const home = shell.matrixWorld.clone().invert();
  const arms = shell.children.filter(({ type, position }) => type === "Group" && position.y === 1);
  const spots = arms.flatMap(({ children: [, dark] }) => {
    const { position } = dark.geometry.attributes;
    return Array.from({ length: position.count }, (_, i) => new THREE.Vector3().fromBufferAttribute(position, i).applyMatrix4(dark.matrixWorld).applyMatrix4(home).x);
  });
  assert.equal(arms.length, 2);
  for (const x of spots.filter((x) => Math.abs(x) < 2.9)) assert.ok(Math.abs(x - Math.round(x)) < 0.21, `${x}`);
});

test("an arm starts and stops with no jump", () => {
  const { diorama, at } = open(scenes[1]);
  const arm = diorama.models.get("guard").model.shell.children.find(({ type, position }) => type === "Group" && position.y === 1);
  const turns = Array.from({ length: 25 }, (_, i) => (at(3.58 + i / 75), arm.rotation.z));
  const steps = turns.slice(1).map((turn, i) => turns[i] - turn);
  assert.ok(steps.every((step) => step > -1e-9 && step < 0.12), `${Math.max(...steps)}`);
});

test("a window is lit while its page has the present list", () => {
  const { diorama, at } = open(scenes[1]);
  const { model } = diorama.models.get("pages");
  const glasses = [...new Set(model.pickables.map(({ material }) => material).filter(({ type }) => type === "MeshBasicMaterial"))];
  const lit = (t) => (at(t), glasses.map(({ color }) => color.b));
  const [on] = lit(0.5);
  const [off] = lit(5.7);
  assert.equal(glasses.length, 6);
  assert.ok(on > 4 * off);
  for (const [t, bright] of [[0.5, [0, 1, 2, 3, 4, 5]], [5.7, []], [8.9, [4]], [10.6, [0, 1, 2, 3, 4, 5]]]) assert.deepEqual(lit(t).flatMap((b, lane) => (b === on ? [lane] : [])), bright, `${t}`);
});

test("a list comes home over the top of its window and lands in front of it", () => {
  const { diorama, at } = open(scenes[1]);
  const { group } = diorama.models.get("pages").model;
  const spot = (t) => group.worldToLocal(at(t).get("list 4").position.clone());
  for (let t = 7.9; t < 8.4; t += 0.02) {
    const { y, z } = spot(t);
    assert.ok(z > -0.35 || y > 1.5 || z < -1, `${y} ${z} at ${t}`);
  }
});

test("each colour and each place in the scene is a number", () => {
  for (const { name, scene } of all) {
    const { diorama, at } = open(scene);
    for (const t of [0, scene.barrier.still ?? 5, scene.barrier.length - 0.1]) {
      at(t);
      diorama.world.scene.updateMatrixWorld(true);
      diorama.world.scene.traverse(({ material, matrixWorld }) => {
        const colours = [material].flat().flatMap((one) => [one?.color, one?.emissive]).filter(Boolean).flatMap((colour) => colour.toArray());
        assert.ok([...colours, ...matrixWorld.elements].every(Number.isFinite), `${name} ${t} ${material?.name}`);
      });
    }
  }
});
