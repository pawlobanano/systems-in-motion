import assert from "node:assert/strict";
import { test } from "node:test";
import "./three.mjs";

globalThis.matchMedia = () => ({ matches: false });
const THREE = await import("three");
const { Hoop } = await import("../web/hoop.js");
const { MODELS } = await import("../web/models.js");
const { lessons } = await import("./lessons.mjs");

const entities = lessons.flatMap((lesson) => lesson.steps.flatMap((step) => step.scene.entities));

function ring(entity) {
  const model = MODELS[entity.kind](entity);
  model.dress?.(entity, "pl");
  const known = new Set(model.group.children);
  new Hoop({ shield() {} }).set(model);
  const mesh = model.group.children.find((child) => !known.has(child));
  mesh.updateMatrix();
  const points = [];
  for (let i = 0; i < mesh.geometry.attributes.position.count; i++) points.push(new THREE.Vector3().fromBufferAttribute(mesh.geometry.attributes.position, i).applyMatrix4(mesh.matrix));
  return { model, points };
}

const spans = (points) => ["x", "z"].map((axis) => points.map((point) => point[axis])).map((all) => [Math.min(...all), Math.max(...all)]);

test("the ring of a picked shape goes around the shape with a small gap", () => {
  for (const entity of entities) {
    const { model, points } = ring(entity);
    const [shape, hoop] = [model.outline, points].map(spans);
    shape.forEach(([from, to], i) => assert.ok(hoop[i][0] < from - 0.2 && hoop[i][1] > to + 0.2, entity.kind));
  }
});

test("a long shape gets a ring in its own form, and the others get a circle", () => {
  const long = entities.filter((entity) => {
    const [[left, right], [back, front]] = spans(ring(entity).points);
    return Math.abs(right - left - front + back) >= 0.05;
  });
  assert.deepEqual([...new Set(long.map(({ id }) => id))].sort(), ["app", "breaker", "breaker-b", "broker", "db", "guard", "pages", "service", "service-b", "warehouse"]);
});
