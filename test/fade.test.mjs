import assert from "node:assert/strict";
import { beforeEach, test } from "node:test";
import { clear, fade } from "../web/fade.js";

const settle = () => new Promise((done) => setImmediate(done));
const layers = [];

function world(awake = true) {
  const matrix = () => ({ elements: Array(16).fill(0) });
  const shown = { now: "end" };
  const own = {
    awake,
    camera: { matrixWorldInverse: matrix(), projectionMatrix: matrix() },
    split: { cut: 1 },
    after: new Set(),
    renderer: { domElement: { after: (past) => layers.push(past) } },
    shot() {
      const past = { shows: shown.now, remove: () => layers.splice(layers.indexOf(past), 1) };
      past.animate = (frames, { duration }) => {
        let done;
        const move = { currentTime: 0, rate: 1, finished: new Promise((end) => (done = end)), updatePlaybackRate: (rate) => (move.rate = rate) };
        past.run = (ms) => (move.currentTime += ms * move.rate) >= duration - 1e-6 && done();
        past.move = move;
        return move;
      };
      return past;
    },
  };
  return { own, shown, frame: () => own.after.forEach((draw) => draw()) };
}

beforeEach(() => clear());

test("the old picture lies over the new one, goes in its time, and leaves nothing behind", async () => {
  const { own, shown, frame } = world();
  fade(own, () => (shown.now = "start"), 500);
  assert.deepEqual([shown.now, layers.map(({ shows }) => shows)], ["start", ["end"]]);
  const [past] = layers;
  for (let ms = 0; ms < 480; ms += 16) {
    frame();
    past.run(16);
  }
  await settle();
  assert.equal(layers.length, 1);
  past.run(20);
  await settle();
  assert.deepEqual([layers.length, own.after.size], [0, 0]);
});

test("a camera that turns, a moved rod and a clear take the old picture away in 0.12 s", async () => {
  const acts = {
    camera: ({ own }) => (own.camera.matrixWorldInverse.elements[0] = 0.5),
    rod: ({ own }) => (own.split.cut = 0.4),
    clear,
  };
  for (const [name, act] of Object.entries(acts)) {
    const scene = world();
    fade(scene.own, () => {}, 500);
    const [past] = layers;
    past.run(100);
    scene.frame();
    assert.equal(past.move.rate, 1, name);
    act(scene);
    for (let i = 0; i < 3; i++) scene.frame();
    assert.ok(Math.abs(past.move.rate - 400 / 120) < 1e-9, `${name} ${past.move.rate}`);
    for (let i = 0; i < 10; i++) {
      scene.own.camera.matrixWorldInverse.elements[0] += 0.1;
      scene.frame();
      past.run(12);
    }
    await settle();
    assert.equal(layers.length, 0, name);
  }
});

test("a new change takes the old picture away sooner, and three changes at once leave two pictures", async () => {
  const { own } = world();
  fade(own, () => {}, 500);
  const [first] = layers;
  first.run(200);
  fade(own, () => {}, 500);
  assert.ok(Math.abs(first.move.rate - 300 / 120) < 1e-9);
  assert.equal(layers.length, 2);
  for (let i = 0; i < 5; i++) fade(own, () => {}, 500);
  assert.deepEqual([layers.length, layers.includes(first), own.after.size], [2, false, 2]);
  for (const past of [...layers]) past.run(500);
  first.run(500);
  await settle();
  assert.deepEqual([layers.length, own.after.size], [0, 0]);
});

test("a scene that sleeps changes at once and takes no picture", () => {
  const { own, shown } = world(false);
  fade(own, () => (shown.now = "start"));
  assert.deepEqual([shown.now, layers.length, own.after.size], ["start", 0, 0]);
});
