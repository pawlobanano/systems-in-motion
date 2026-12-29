import assert from "node:assert/strict";
import { test } from "node:test";
import { early } from "../web/loop.js";
import "./three.mjs";

const pointer = { matches: false };
globalThis.matchMedia = () => pointer;
const THREE = await import("three");
const { Diorama } = await import("../web/diorama.js");
const { COLORS } = await import("../web/kit.js");
const { Twin } = await import("../web/twin.js");
const { World } = await import("../web/world.js");
const { lessons } = await import("./lessons.mjs");

const { scene } = lessons.find(({ id }) => id === "load-balancing").steps[1];
const linear = (hex) => new THREE.Color(hex).toArray();

function lit(theme, simple) {
  const asked = [];
  const world = {
    simple: () => simple,
    hue: {},
    size: [1, 1, 1],
    camera: { far: 400 },
    ground: { set() {} },
    haze: { hazeRange: { value: new THREE.Vector3() } },
    sky: new THREE.HemisphereLight(),
    key: Object.assign(new THREE.DirectionalLight(), { castShadow: true }),
    rim: new THREE.DirectionalLight(),
    bloom: {},
    shiftX: {},
    shiftY: {},
    scene: {},
    renderer: { shadowMap: { enabled: true, autoUpdate: true } },
    blur() {},
    ask: () => asked.push(theme),
  };
  World.prototype.setTheme.call(world, theme);
  const { bloom, shiftX, shiftY, key, renderer } = world;
  return { bloom: bloom.enabled, tilt: [shiftX.enabled, shiftY.enabled], shade: key.shadow.intensity, live: renderer.shadowMap.autoUpdate, programs: [key.castShadow, renderer.shadowMap.enabled], frames: asked.length };
}

test("the full graphics have the shadows, the tilt shift, and in the dark theme the bloom", () => {
  const same = { tilt: [true, true], live: true, programs: [true, true], frames: 1 };
  assert.deepEqual(lit("dark", false), { ...same, bloom: true, shade: 1 });
  assert.deepEqual(lit("light", false), { ...same, bloom: false, shade: 0.25 });
});

test("the simple graphics have no shadow, tilt shift or bloom, and the light still casts, so three.js builds no program", () => {
  for (const theme of ["dark", "light"]) assert.deepEqual(lit(theme, true), { bloom: false, tilt: [false, false], shade: 0, live: false, programs: [true, true], frames: 1 }, theme);
});

test("with the simple graphics a mouse at rest skips a frame of 120 Hz, as a finger does, and a hand has each frame", () => {
  const hurries = (simple, now = {}) => World.prototype.hurries.call({ simple: () => simple, ...now });
  assert.deepEqual([false, true].map((simple) => early(8.3, hurries(simple))), [false, true]);
  assert.equal(early(16.7, hurries(true)), false);
  for (const now of [{ held: true }, { brisk: true }, { move: {} }, { then() {} }, { urgent: () => true }]) assert.equal(hurries(true, now), true, Object.keys(now)[0]);
  pointer.matches = true;
  assert.equal(hurries(false), false);
  pointer.matches = false;
});

const drawn = ({ material: { emissive, emissiveIntensity } }) => emissive.toArray().map((channel) => channel * emissiveIntensity);

function strongest({ group }) {
  const lights = [];
  group.traverse((part) => part.material?.emissive && lights.push(drawn(part)));
  return lights.sort((a, b) => Math.max(...b) - Math.max(...a))[0];
}

function colours(theme, simple) {
  const world = { scene: new THREE.Scene(), tickers: new Set(), bloom: { shield() {} }, renderer: {}, camera: new THREE.PerspectiveCamera(), simple: () => simple, setTheme() {}, ask() {}, compile() {} };
  const diorama = new Diorama(world);
  const twin = new Twin(world, diorama);
  diorama.show(scene, "pl", { fresh: true });
  for (const each of [diorama, twin]) {
    each.hoop.setTheme = () => {};
    each.setTheme(theme);
  }
  diorama.tick(0);
  const ring = (kind) => strongest(diorama.models.get(scene.entities.find((entity) => entity.kind === kind).id).model);
  const dots = ({ packets: { materials, trail } }) => [materials.req, materials.fail, materials.jam, ...trail].map(({ color }) => color.toArray());
  return { server: ring("server"), clients: ring("clients"), dots: dots(diorama), twin: dots(twin) };
}

test("with no bloom the ring of a healthy server and the dots of the dark theme keep their colour, and the ring of the clients keeps its light", () => {
  const [full, simple] = [false, true].map((simple) => colours("dark", simple));
  assert.ok(Math.max(...full.server) > 2 && Math.max(...simple.server) < 1);
  assert.ok(Math.max(...full.dots[0]) > 1);
  assert.deepEqual(simple.dots, [COLORS.req, COLORS.fail, COLORS.hot, COLORS.req, COLORS.req].map(linear));
  assert.deepEqual(simple.twin, simple.dots);
  assert.deepEqual(simple.clients, full.clients);
});

test("the light theme has the same colours in both graphics", () => {
  assert.deepEqual(colours("light", true), colours("light", false));
});
