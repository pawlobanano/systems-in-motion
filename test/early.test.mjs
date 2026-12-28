import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";

const early = {};
globalThis.early = () => {
  const at = (id) => document.getElementById(id);
  const look = () => ({ title: document.title, words: at("caption").children.length > 0, totals: at("hud").children.length, front: document.documentElement.classes.has("fronted"), open: at("boot").classes.has("gone"), scene: Boolean(globalThis.world) });
  early.first = look();
  location.hash = "#/transactional-outbox/2";
  early.next = { ...look(), tape: !at("time").hidden };
  at("pause").click();
  for (let i = 0; i < 6; i++) document.send("keydown", { key: ".", target: at("stage") });
  for (let i = 1; i < 120; i++) frame(performance.now() + i * 17);
  early.totals = totals();
  at("menu").click();
};

const totals = () => document.getElementById("hud").all().filter(({ id }) => id.startsWith("stat-")).map(({ textContent }) => textContent);

const { box, run } = await import("./page.mjs");

test("the first page, and then the text, the totals and the tape of a lesson are there before the scene", () => {
  const { title, ...first } = early.first;
  assert.deepEqual(first, { words: true, totals: 4, front: true, open: true, scene: false });
  assert.deepEqual([early.next.scene, early.next.front, early.next.tape], [false, false, true]);
  assert.notEqual(early.next.title, title);
});

test("a step, a pause and a move of the tape from before the scene hold when it comes", () => {
  assert.deepEqual([document.title, box("pause").ariaLabel], [early.next.title, "Wznów"]);
  assert.equal(box("caption").classes.has("still"), false);
  assert.ok(early.totals.some((count) => Number(count) > 0));
  assert.deepEqual(totals(), early.totals);
  run(2);
  assert.deepEqual(totals(), early.totals);
});

test("a press on the scene menu from before the scene asks for it once when the scene comes", () => {
  assert.equal(world.menus, 1);
});

test("a reader with a mouse and no saved view gets the view at 45 degrees", () => {
  assert.equal(world.lens, 14);
});

test("no static import takes the early page to three.js", () => {
  const seen = new Set();
  const walk = (url) => {
    if (seen.has(url.href)) return;
    seen.add(url.href);
    for (const [, name] of readFileSync(url, "utf8").matchAll(/^(?:import|export)\b[^;"'=(]*["']([^"']+)["'];/gm)) {
      assert.match(name, /^\./, url.pathname);
      walk(new URL(name, url));
    }
  };
  walk(new URL("../web/app.js", import.meta.url));
  assert.ok(seen.size > 80);
  assert.deepEqual([...seen].filter((url) => url.includes("/web/lessons/")).map((url) => url.split("/").at(-1)).sort(), ["heads.js", "index.js"]);
});
