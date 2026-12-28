import { Calls, settings } from "../web/calls.js";
import lesson from "../web/lessons/circuit-breaker.js";
import { MODEL } from "../web/outage.js";
import { fresh } from "../web/place.js";
import { rival } from "./outage-rival.mjs";

export const scenes = lesson.steps.map(({ scene }) => scene);
export const STEPS = scenes.map((scene) => ({ still: scene.calls.still, settings: settings(scene) }));

export function play(scene, { paused = false } = {}) {
  const page = { ready: true, paused, pose: undefined };
  const calls = new Calls(scene, { ready: () => page.ready, paused: () => page.paused, pose: (pose) => (page.pose = pose) });
  return { calls, page };
}

const count = (requests, test) => requests.filter(test).length;
export const totals = ({ requests }) => ({
  real: count(requests, ({ gets }) => gets === "real"),
  backup: count(requests, ({ gets }) => gets === "backup"),
  waited: count(requests, ({ late }) => late),
  needless: count(requests, ({ needless }) => needless),
  calls: count(requests, ({ called }) => called !== undefined),
});

const { lab } = lesson;
export const trials = lab.controls.filter(({ of }) => of).flatMap(({ id, of, options }) =>
  options.map((option) => {
    const { scene } = lab.step({ ...fresh(lab), [of]: id, [id]: option.id });
    return { name: `${id} ${option.id}`, scene, settings: settings(scene) };
  }),
);

export function second({ copies = ["service"], start = {}, price, status, silent, slow, lost = [], ...rest }) {
  const { answer, own, late, places, timeout, pause, window, ratio } = MODEL;
  const requests = [...price.map((t) => ["price", t]), ...status.map((t) => ["status", t])].sort((a, b) => a[1] - b[1]);
  const marks = (start.row ?? []).map((good) => (good ? "✓" : "✕"));
  return rival({
    ...{ answer, own, late, places, timeout, pause, window, ratio, need: MODEL.minimum, refuse: MODEL.refusal, tidy: MODEL.fallback },
    ...rest,
    requests,
    lost: lost.map((t) => requests.findIndex(([, at]) => at === t) + 1),
    silent: silent ? [[silent[0] === 0 ? -9 : silent[0], silent[1]]] : [],
    slow: slow ? [slow] : [],
    copies: copies.length,
    start: { ...(start.open === undefined ? {} : { state: "open", until: start.open }), marks },
  });
}
