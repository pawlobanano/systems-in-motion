import assert from "node:assert/strict";
import { test } from "node:test";

const { box, go } = await import("./page.mjs");
const { UI } = await import("../web/words.js");
const { classes } = document.documentElement;
const MINUTE = 60000;
const words = (root) => [root.textContent, ...root.children.flatMap(words)].filter(Boolean);
const signs = () => document.body.children.filter((at) => at.classes?.has("sleep")).flatMap(words);
const state = () => [classes.has("plain"), box("stage").classes.has("lost")];
let clock = 0;

function lose(t) {
  t.mock.timers.enable({ apis: ["setTimeout"] });
  t.mock.method(performance, "now", () => clock);
  clock += 2 * MINUTE;
  document.createElement("canvas").getContext("webgl2").isContextLost = () => false;
  world.renew = () => {};
  const { domElement } = world.renderer;
  domElement.send("webglcontextlost");
  for (const wait of [1500, 6500]) t.mock.timers.tick(wait);
  return () => domElement.send("webglcontextrestored");
}

test("the opening shows the lessons when the scene stops, and its story again when the scene comes back", (t) => {
  let loads = 0;
  globalThis.reload = () => loads++;
  assert.deepEqual(state(), [false, false]);
  const restore = lose(t);
  assert.deepEqual([state(), signs()], [[true, true], []]);
  const note = box("front").all().find((node) => node.classes.has("catalog-note"));
  const { title, text, button } = UI.pl.trouble.stopped;
  assert.ok(words(note)[0].replaceAll("\u00a0", " ").endsWith(text));
  note.children.find((node) => node.textContent === button).click();
  assert.equal(loads, 1);
  restore();
  assert.deepEqual(state(), [false, false]);
  assert.ok(!signs().includes(title));
});

test("a scene that stopped in a lesson comes back on the opening before it takes the size of the stage", (t) => {
  go("#/guard/2");
  const restore = lose(t);
  assert.deepEqual([state(), signs()[0]], [[false, true], UI.pl.trouble.stopped.title]);
  go("#/start");
  assert.deepEqual([state(), signs()], [[true, true], []]);
  const shade = t.mock.method(world, "shade", () => assert.equal(classes.has("plain"), false));
  restore();
  assert.deepEqual([state(), shade.mock.callCount() > 0], [[false, false], true]);
});
