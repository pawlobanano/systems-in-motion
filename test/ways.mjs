import "./three.mjs";

const { layout } = await import("../web/layout.js");
const { MODELS } = await import("../web/models.js");
const { Story } = await import("../web/story.js");
const { things } = await import("../web/things.js");
const { trips } = await import("../web/trips.js");

export function stage(scene, view = "front") {
  const places = layout(scene, view);
  const models = new Map();
  for (const entity of scene.entities) {
    const model = MODELS[entity.kind](entity);
    const spot = places.get(entity.id);
    model.dress?.(entity, "pl");
    model.hang?.(spot);
    model.group.position.set(spot.x, 0, spot.y);
    model.group.rotation.y = spot.turn;
    model.group.updateMatrixWorld(true);
    models.set(entity.id, model);
  }
  const run = new Story(scene, { paused: () => false });
  const reader = things(run, (id) => models.get(id));
  return { run, reader, trips: trips(reader)(Infinity) };
}
