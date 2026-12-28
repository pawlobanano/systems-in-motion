import assert from "node:assert/strict";
import { test } from "node:test";
import "./three.mjs";
import { every } from "./choices.mjs";
import { lessons } from "./lessons.mjs";

const THREE = await import("three");
const { framing, layout } = await import("../web/layout.js");
const { MODELS } = await import("../web/models.js");
const { doors, way } = await import("../web/ports.js");
const { makeWire } = await import("../web/wire.js");

const CAMERA = new THREE.Vector3(1, 0.92, 1).normalize();
const AROUND = Array.from({ length: 8 }, (_, i) => CAMERA.clone().applyAxisAngle(new THREE.Vector3(0, 1, 0), 0.1 + (i * Math.PI) / 4));
const POINTS = 40;
const TOUCH = 0.1;
const ray = new THREE.Raycaster();

const drawn = ({ entities, links = [] }) => JSON.stringify([entities.map(({ label, about, rows, hand, tested, ...shape }) => shape), links]);
const scenes = ({ steps, lab }) => [...new Map([...steps.map(({ scene }) => scene), ...every(lab).map((values) => lab.step(values).scene)].map((scene) => [drawn(scene), scene])).values()];

function stand(entity, { x, y, turn, ...place }) {
  const model = MODELS[entity.kind](entity);
  model.dress?.(entity, "pl");
  model.hang?.({ x, y, turn, ...place });
  model.group.position.set(x, 0, y);
  model.group.rotation.y = turn;
  while (!(model.settled?.() ?? true)) model.tick(0.1, 0, 0);
  model.group.updateMatrixWorld(true);
  const meshes = [];
  model.group.traverseVisible((part) => part.isMesh && part.material.visible !== false && part.geometry.type !== "PlaneGeometry" && meshes.push(part));
  for (const material of meshes.flatMap((part) => part.material)) material.side = THREE.DoubleSide;
  return { model, meshes, spot: model.group.position, turn };
}

function hits(from, direction, meshes, far = Infinity) {
  ray.set(from, direction);
  ray.far = far;
  return ray.intersectObjects(meshes, false).length > 0;
}

function faults(scene, view, spread) {
  const places = layout(scene, view, spread);
  const items = new Map(scene.entities.map((entity) => [entity.id, stand(entity, places.get(entity.id))]));
  const all = [...items.values()].flatMap(({ meshes }) => meshes);
  const away = CAMERA.clone().negate();
  return (scene.links ?? []).flatMap(({ id, from, to, by }) => {
    const ends = [from, to].map((end) => items.get(end));
    const owners = new Set([from, to, ...scene.entities.filter((entity) => [from, to].includes(entity.id)).map(({ of }) => of)]);
    const { curve, length } = makeWire(...way(ends, doors(ends, by, [...items.values()].filter((item) => !ends.includes(item))), by)).leg;
    const spots = curve.getSpacedPoints(POINTS);
    const seen = spots.filter((spot) => !hits(spot, CAMERA, all));
    const own = [...owners].filter((id) => items.has(id)).flatMap((id) => items.get(id).meshes);
    const loose = [spots[0], spots.at(-1)].flatMap((tip, i) => (AROUND.every((side) => hits(tip, side, own)) ? [] : [`${id} hangs at ${[from, to][i]}, ${view}, spread ${spread}`]));
    const crossed = [...items].flatMap(([other, { meshes }]) => {
      if (owners.has(other)) return [];
      const through = spots.slice(1).some((spot, i) => hits(spots[i], spot.clone().sub(spots[i]).normalize(), meshes, spots[i].distanceTo(spot)));
      const over = (seen.filter((spot) => hits(spot, away, meshes)).length * length) / POINTS;
      return through || over > TOUCH ? [`${id} and ${other}, ${view}, spread ${spread}`] : [];
    });
    return [...loose, ...crossed];
  });
}

for (const lesson of lessons) {
  test(`${lesson.id}: each wire ends inside its shapes, and goes through no other shape and over none`, () => {
    for (const scene of scenes(lesson)) for (const view of ["front", "iso"]) for (const spread of framing(scene, view).spreads) assert.deepEqual(faults(scene, view, spread), []);
  });
}
