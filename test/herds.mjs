import { herd } from "../web/herd.js";
import { Herds, settings } from "../web/herds.js";
import lesson from "../web/lessons/thundering-herd.js";
import { fresh } from "../web/place.js";

export const scenes = lesson.steps.map(({ scene }) => scene);
export const STEPS = scenes.map((scene) => scene.herd);
export const SEED = 1139;

const { lab } = lesson;
export const trials = lab.controls.filter(({ of }) => of).flatMap(({ id, of, options }) =>
  options.map((option) => ({ name: `${id} ${option.id}`, scene: lab.step({ ...fresh(lab), [of]: id, [id]: option.id }).scene })),
);
export const TRIALS = Object.fromEntries(trials.map(({ name, scene }) => [name.split(" ")[1], settings(scene)]));
export const back = (more) => ({ ...TRIALS.same, breaks: [{ t: 1, seed: SEED, ...more }] });

export function play(scene, { paused = false } = {}) {
  const page = { ready: true, paused, pose: undefined };
  const herds = new Herds(scene, { ready: () => page.ready, paused: () => page.paused, pose: (pose) => (page.pose = pose) });
  return { herds, page };
}

const longest = (values) => Math.max(0, ...values);
export function results(settings) {
  const { requests, queries, breaks } = herd(settings);
  const waited = (list, name) => longest(list.filter(({ kind }) => kind === name).map((one) => one.waited));
  return {
    asked: queries.filter(({ kind }) => kind === "list").length,
    stood: requests.filter(({ misses }) => misses !== undefined).length,
    delayed: queries.filter(({ late }) => late !== undefined).length,
    stale: requests.filter(({ how }) => how === "old").length,
    buyer: waited(requests, "list"),
    order: waited(queries, "order"),
    last: breaks.map(({ t }) => Math.round(10 * longest(requests.filter(({ lost }) => lost === t).map(({ left }) => left - t))) / 10),
  };
}
