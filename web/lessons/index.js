import { heads } from "./heads.js";

const FILES = {
  "load-balancing": () => import("./load-balancing.js"),
  "circuit-breaker": () => import("./circuit-breaker.js"),
  "thundering-herd": () => import("./thundering-herd.js"),
  guard: () => import("./guard.js"),
  "transactional-outbox": () => import("./transactional-outbox.js"),
};

const [balancing, breaker, herd, guard, outbox] = heads.map(({ lab, ...head }) => ({ ...head, lab: { controls: [], step: () => ({ title: lab }) } }));

export const course = [
  { title: { pl: "Skalowanie", en: "Scaling" }, lessons: [balancing] },
  { title: { pl: "Niezawodność", en: "Reliability" }, lessons: [breaker, herd, guard] },
  { title: { pl: "Dane i zdarzenia", en: "Data and events" }, lessons: [outbox] },
];

export const lessons = course.flatMap((section) => section.lessons).filter((lesson) => !lesson.soon);

const whole = new Set();

export const ready = (lesson) => whole.has(lesson);

export async function open(lesson) {
  if (ready(lesson)) return;
  Object.assign(lesson, (await FILES[lesson.id]()).default);
  whole.add(lesson);
}

export const local = (value, lang) => (typeof value === "string" ? value : value[lang]);
