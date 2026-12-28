import assert from "node:assert/strict";
import { test } from "node:test";
import { raw } from "../web/film.js";
import { HUES } from "../web/hues.js";
import "./three.mjs";

const motion = { matches: true };
globalThis.matchMedia = () => motion;
const THREE = await import("three");
const { Ground } = await import("../web/ground.js");
const { makeWire } = await import("../web/wire.js");
const { World } = await import("../web/world.js");

const DARK = { floor: [0.5, 0.2], grid: 0, pool: 0.2, haze: 0, exposure: 1, bounce: [0x000000, 0.25], warmth: 0.6 };
const LIGHT = { floor: [0.8, 0], grid: 0.5, pool: 0, haze: 1, exposure: 1, bounce: [0xffffff, 0.5], warmth: 0.2 };
const { guard, "load-balancing": water } = HUES;
const linear = (hex) => new THREE.Color(hex).toArray();

function laid(theme = DARK, tone = guard.dark) {
  motion.matches = true;
  const scene = Object.assign(new THREE.Scene(), { background: new THREE.Color(), fog: new THREE.Fog() });
  const ground = new Ground(scene, {}, new THREE.HemisphereLight());
  ground.set(theme, tone);
  return [ground, scene];
}

const floor = (ground) => ground.floor.material.color.toArray();
const near = (found, wanted) => found.forEach((value, i) => assert.ok(Math.abs(value - wanted[i]) < 1e-6, `${found} is not ${wanted}`));

test("the dark theme has a pool of light and no grid, and the light theme the other way round", () => {
  const [ground] = laid();
  assert.deepEqual([ground.pool.visible, ground.grid.visible], [true, false]);
  ground.set(LIGHT, guard.light);
  assert.deepEqual([ground.pool.visible, ground.grid.visible], [false, true]);
});

test("the ground goes to the colour of the next lesson in half a second, with the fog", () => {
  const [ground, scene] = laid();
  ground.aim(DARK, water.dark);
  near(floor(ground), linear(guard.dark.floor));
  ground.step(0.25);
  near(floor(ground), linear(guard.dark.floor).map((from, i) => (from + linear(water.dark.floor)[i]) / 2));
  ground.step(0.25);
  near(floor(ground), linear(water.dark.floor));
  near(scene.fog.color.toArray(), linear(water.dark.page));
  assert.equal(ground.move, null);
});

test("the light from below has a share of the colour that the ground throws back", () => {
  const [ground] = laid();
  near(ground.sky.groundColor.toArray(), linear(guard.dark.pool).map((channel) => channel / 4));
  ground.set(LIGHT, guard.light);
  near(ground.sky.groundColor.toArray(), linear(guard.light.floor).map((channel) => (1 + channel) / 2));
});

test("the copper of all wires goes with the ground to the tone of the next lesson", () => {
  const [ground] = laid();
  const { uniforms } = makeWire(new THREE.Vector3(), new THREE.Vector3(1, 0, 0)).mesh.material;
  const tone = ({ dark: { wire } }) => raw(linear(wire[0]), DARK.exposure);
  near(uniforms.copper.value.toArray(), tone(guard));
  ground.aim(DARK, water.dark);
  ground.step(0.25);
  near(uniforms.copper.value.toArray(), tone(guard).map((from, i) => (from + tone(water)[i]) / 2));
  ground.step(0.25);
  near(uniforms.copper.value.toArray(), tone(water));
});

test("with reduced motion the next colour comes at once", () => {
  const [ground] = laid();
  motion.matches = false;
  ground.aim(DARK, water.dark);
  ground.step(0.016);
  near(floor(ground), linear(water.dark.floor));
  assert.equal(ground.move, null);
});

test("with reduced motion a swipe changes the ground in one step at its middle, with the page", () => {
  const [ground] = laid();
  motion.matches = false;
  const back = ground.lend();
  ground.aim(DARK, water.dark);
  for (const [share, tone] of [[0, guard], [0.1, guard], [0.49, guard], [0.5, water], [0.9, water], [0.3, guard]]) {
    ground.steer(share);
    ground.step(0.016);
    near(floor(ground), linear(tone.dark.floor));
  }
  back();
  near(floor(ground), linear(guard.dark.floor));
  assert.equal(ground.move, null);
});

test("a swipe holds the colour at its share, and a swipe that turns back leaves the ground as it was", () => {
  const [ground] = laid();
  const back = ground.lend();
  ground.aim(DARK, water.dark);
  ground.steer(0.25);
  for (let i = 0; i < 9; i++) ground.step(1);
  near(floor(ground), linear(guard.dark.floor).map((from, i) => from + (linear(water.dark.floor)[i] - from) * 0.25));
  back();
  near(floor(ground), linear(guard.dark.floor));
  assert.deepEqual([ground.tone, ground.move], [guard.dark, null]);
});

test("a swipe that lands gives the whole colour", () => {
  const [ground] = laid();
  ground.aim(DARK, water.dark);
  ground.steer(0.6);
  ground.steer(null);
  near(floor(ground), linear(water.dark.floor));
});

test("the world gives the colour of a lesson to the ground of its theme and asks for a frame", () => {
  const [ground] = laid();
  let asked = 0;
  const world = { theme: "dark", ground, ask: () => asked++ };
  World.prototype.tint.call(world, water);
  assert.deepEqual([ground.tone, world.hue, asked], [water.dark, water, 1]);
});

test("a finger that goes from a thing or the circle to the camera belongs to the camera until it lifts", () => {
  globalThis.PointerEvent ??= class {
    constructor(type, own) {
      Object.assign(this, own, { type });
    }
  };
  const log = [];
  const domElement = { dispatchEvent: ({ type, pointerId }) => log.push([type, pointerId]), setPointerCapture: (id) => log.push(["capture", id]) };
  World.prototype.take.call({ controls: { domElement } }, { type: "pointerdown", pointerId: 7 });
  assert.deepEqual(log, [["pointerdown", 7], ["capture", 7]]);
});
