import assert from "node:assert/strict";
import { test } from "node:test";

const ADDRESS = "#/circuit-breaker/2?at=breaker-opens";
globalThis.address = ADDRESS;
globalThis.session = { "sim:return": JSON.stringify({ address: ADDRESS, height: "peek", top: 0, page: 0, speed: 1, paused: true, plays: false, linked: true, labs: {} }) };
globalThis.unseen = true;

const tick = () => new Promise(setImmediate);
const behind = {};
globalThis.early = async () => {
  for (let i = 0; i < 20; i++) await tick();
  Object.assign(behind, { scene: Boolean(globalThis.world), text: document.getElementById("caption").children.length > 0 });
  document.hidden = false;
  document.send("visibilitychange");
};

const { box, key, run } = await import("./page.mjs");

test("a page that loads out of sight has its text, and builds the scene when the reader sees it", () => {
  assert.deepEqual(behind, { scene: false, text: true });
  assert.ok(globalThis.world);
});

test("a moment that a link had opened keeps its ring and its address, and the pause stays for the next step", () => {
  assert.deepEqual([location.hash, document.documentElement.classes.has("arrived"), box("pause").ariaLabel], [ADDRESS, true, "Wznów"]);
  key("ArrowRight");
  run(1);
  assert.deepEqual([location.hash, box("pause").ariaLabel], ["#/circuit-breaker/3", "Wznów"]);
});
