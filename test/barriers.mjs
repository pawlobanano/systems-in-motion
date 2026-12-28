import { Barriers, settings } from "../web/barriers.js";
import lesson from "../web/lessons/guard.js";
import { fresh } from "../web/place.js";

export const scenes = lesson.steps.map(({ scene }) => scene);
export const STEPS = scenes.map(settings);

const { lab } = lesson;
export const trials = lab.controls.filter(({ of }) => of).flatMap(({ id, of, options }) => options.map((option) => {
  const { scene, alt } = lab.step({ ...fresh(lab), [of]: id, [id]: option.id });
  return { name: `${id} ${option.id}`, scene, alt };
}));
export const TRIALS = Object.fromEntries(trials.map(({ name, scene }) => [name.split(" ")[1], settings(scene)]));

export function play(scene, { paused = false } = {}) {
  const page = { ready: true, paused, pose: undefined };
  const barriers = new Barriers(scene, { ready: () => page.ready, paused: () => page.paused, pose: (pose) => (page.pose = pose), cut: (change) => (page.cut ?? ((act) => act()))(change) });
  return { barriers, page };
}

export function at(scene, t) {
  const { barriers, page } = play(scene);
  barriers.seek(t);
  barriers.tick(0);
  return { ...page.pose, totals: barriers.totals().map(({ value }) => value), read: (id) => barriers.read(id) };
}
