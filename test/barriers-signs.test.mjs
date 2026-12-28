import assert from "node:assert/strict";
import { test } from "node:test";
import "./three.mjs";
import { scenes, trials } from "./barriers.mjs";

globalThis.matchMedia = () => ({ matches: false });
const THREE = await import("three");
const { Diorama } = await import("../web/diorama.js");

const NAMES = { fail: "broken", late: "tardy", hung: "hung", patience: "patience" };
const all = [...scenes.map((scene, i) => ({ name: `step ${i + 1}`, scene })), ...trials];

function open(scene) {
  const diorama = new Diorama({ scene: new THREE.Scene(), tickers: new Set(), bloom: { shield() {} }, renderer: {}, camera: new THREE.PerspectiveCamera(), ask() {}, compile() {} });
  diorama.show(scene, "pl", { fresh: true });
  for (let i = 0; i < 80; i++) diorama.tick(0.05);
  const at = (t) => {
    diorama.seek(t);
    diorama.advance(0);
    return new Map(diorama.barrier.stage.things.children.filter(({ visible }) => visible).map((thing) => [thing.name, thing]));
  };
  return { diorama, at };
}

test("the legend names each sign that its scene draws", () => {
  for (const { name, scene } of all) {
    const { at } = open(scene);
    const { length, legend } = scene.barrier;
    const drawn = new Set();
    for (let t = 0; t < length; t += 0.2) for (const key of at(t).keys()) drawn.add(NAMES[key.split(" ")[0]] ?? (key.endsWith(" hold") ? "hold" : null));
    drawn.delete(null);
    assert.deepEqual([...drawn].filter((sign) => !legend.includes(sign)), [], name);
  }
});

test("each page with no list has the cross", () => {
  const { scene } = trials.find(({ scene }) => scene.barrier.hold === 0 && !scene.barrier.again);
  assert.deepEqual([...open(scene).at(5.7).keys()].filter((key) => key.startsWith("fail")).sort(), [0, 1, 2, 3, 5].map((lane) => `fail ${lane}`));
});

test("the plate of a version stands in front of the cards of that version", () => {
  const { at } = open(scenes[2]);
  const things = at(11);
  const words = ["plate -1.3", "plate 1.3"].map((key) => JSON.stringify(things.get(key).material.userData));
  assert.match(words[0], /EN/);
  assert.match(words[1], /PL/);
});

test("a counter that goes down keeps its last number", () => {
  const { diorama, at } = open(trials.find(({ name }) => name === "guard twice").scene);
  const { model } = diorama.models.get("guard");
  const words = () => model.pickables.map(({ material }) => JSON.stringify(material.userData)).filter((text) => text.includes("/"));
  at(6.7);
  const before = words();
  diorama.show(trials.find(({ name }) => name === "pages refused").scene, "pl");
  at(0.5);
  assert.ok(before.length === 2 && before.every((text) => text.includes("2/2")), before.join());
  assert.deepEqual(words(), before);
});
