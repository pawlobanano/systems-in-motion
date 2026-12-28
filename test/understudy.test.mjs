import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";

let frame;
let left = null;
Object.assign(globalThis, { requestAnimationFrame: (run) => ((frame = run), 7), cancelAnimationFrame: (id) => (left = id) });

const { shade, understudy } = await import("../web/understudy.js");
const { lessons } = await import("./lessons.mjs");

const scenes = lessons.flatMap(({ steps }) => steps.map(({ scene }) => scene));

test("each scene has its totals, its legend and its tape before the engine is there", () => {
  const { diorama } = understudy();
  for (const scene of scenes) {
    diorama.show(scene, "pl", { fresh: true });
    assert.ok(diorama.totals().length > 0);
    assert.deepEqual(diorama.legends([scene]), [diorama.legend()]);
    const loop = diorama.loop();
    if (!loop) continue;
    assert.ok(loop.length > 0);
    for (const event of loop.events) assert.notEqual(diorama.tell(event).what, "");
  }
});

test("a pause shows the totals of the still picture, and play those of the start", () => {
  const { diorama } = understudy();
  const scene = scenes.find(({ story }) => story?.still);
  diorama.paused = true;
  diorama.show(scene, "pl", { fresh: true });
  assert.equal(diorama.now().t, scene.story.still);
  diorama.paused = false;
  diorama.show(scene, "pl", { fresh: true });
  assert.equal(diorama.now().t, 0);
});

test("the tape moves while the engine loads, and stops when the scene takes over", () => {
  const { world } = understudy();
  const steps = [];
  world.tickers.add((dt) => steps.push(dt));
  frame(performance.now() + 1000);
  assert.ok(steps[0] > 0.9 && steps[0] < 1.1);
  world.leave();
  assert.equal(left, 7);
});

test("the glass of the scene menu is lost until the engine brings it", () => {
  let glass = null;
  const lens = shade(() => glass);
  const pane = lens.pane();
  pane.hide();
  assert.deepEqual([lens.lost(), lens.awake()], [true, false]);
  const shown = [];
  glass = { lost: () => false, awake: () => true, ask: () => {}, pane: () => ({ canvas: "canvas", show: (...at) => shown.push(at), hide: () => shown.push("hidden") }) };
  assert.deepEqual([lens.lost(), lens.awake(), pane.canvas], [false, true, "canvas"]);
  pane.show(1, 2);
  pane.hide();
  assert.deepEqual(shown, [[1, 2], "hidden"]);
});

test("the turn of a link waits for the scene, and the plan of another setting has the events of its story", () => {
  const { world, diorama } = understudy();
  assert.equal(world.turned(), null);
  world.turnTo([-35, 12]);
  assert.deepEqual(world.turned(), [-35, 12]);
  const scene = scenes.find(({ story }) => story?.still);
  diorama.show(scene, "pl", { fresh: true });
  const loop = diorama.loop();
  assert.equal(loop.still, scene.story.still);
  assert.deepEqual(diorama.plan(scene), loop);
});

test("the understudy knows each name that the page asks of the scene", () => {
  const read = (name) => readFileSync(new URL(`../web/${name}.js`, import.meta.url), "utf8");
  const page = ["app", "cards", "form", "lab", "lull", "numbers", "scene-menu", "slumber", "timeline"].map(read).join("").replace(/return function enter[\s\S]*?\n {2}\};/, "");
  const parts = understudy();
  parts.diorama.show(scenes[0], "pl", { fresh: true });
  const missing = [...page.matchAll(/(?<!\/)\b(world|diorama)(?:\(\))?\.(\w+)/g)].filter(([, part, name]) => !(name in parts[part]));
  assert.deepEqual(missing.map(([name]) => name), []);
});
