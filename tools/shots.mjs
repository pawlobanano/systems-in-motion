import { address, opened } from "../web/link.js";
import { tell } from "../web/moments.js";
import { fresh, known, where } from "../web/place.js";
import { runOf } from "../web/runs.js";
import { lessons, open } from "../web/lessons/index.js";

await Promise.all(lessons.map(open));

const whole = ({ id, steps, lab }) => [...steps.map((_, i) => `${id}/${i + 1}`), ...(lab ? [`${id}/lab`] : [])];

export const spread = (word) => (word === "all" ? lessons.flatMap(whole) : (lessons.filter(({ id }) => id === word).map(whole)[0] ?? [word]));

const sceneOf = ({ lesson, lab, index }, values) => (lab ? lesson.lab.step(values) : lesson.steps[index]).scene;

function reel(scene) {
  const [Run] = runOf(scene);
  const run = new Run(scene, { paused: () => true });
  return run.seek && { length: run.length, still: run.still, events: run.events() };
}

const options = ({ options, min, max }) => (options ? `Options: ${options.map(({ id }) => id).join(", ")}` : `From ${min} to ${max}`);

function place(word) {
  const [, path, query = "", second] = word.replace(/^.*#\//, "").match(/^([^?@]+)(?:\?([^@]*))?(?:@(\d+(?:\.\d+)?))?$/) ?? [];
  const hash = `#/${path}${query && `?${query}`}`;
  if (!path || !known(hash, lessons)) throw new Error(`No place "${word}". Lessons: ${lessons.map(({ id }) => id).join(", ")}.`);
  const here = where(hash, lessons);
  const values = here.lab ? (opened(hash, here)?.values ?? fresh(here.lesson.lab)) : {};
  for (const [name, value] of new URLSearchParams(query)) {
    const control = here.lab && here.lesson.lab.controls.find(({ id }) => id === name);
    if (control && String(values[name]) !== value) throw new Error(`No ${name} "${value}" in ${path}. ${options(control)}.`);
  }
  return { word, hash, here, values, second: second && Number(second), loop: here.front ? null : reel(sceneOf(here, values)) };
}

export function shot(word, view) {
  const { hash, here, values, second, loop } = place(word);
  const name = word.replace(/^.*#\//, "").replace(/[^\w.-]+/g, "-");
  if (second === undefined || !loop) return { name, hash, wait: second };
  return { name, hash: address(here, { values, at: tell(loop, Math.min(second, loop.length)), view }) };
}

export function moments(word) {
  const { loop } = place(word);
  if (!loop) return `${word} has no tape`;
  const lines = loop.events.map(({ t }) => `${t.toFixed(2).padStart(6)}  ${tell(loop, t)}`.replace(/\+0$/, ""));
  return [`${word}: ${loop.length} s, still picture at ${loop.still} s`, ...lines].join("\n");
}
