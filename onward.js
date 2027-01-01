import { element } from "./dom.js";
import { emblem } from "./emblem.js";
import { icon } from "./icons.js";
import { onward } from "./place.js";

const ICONS = { lab: "flask", end: "flag" };

const kindOf = ({ front, lab }) => front ?? (lab ? "lab" : "lesson");

export function ahead({ lesson, lab }, lessons, opened) {
  const trial = lesson.lab && { lab: true, lesson, index: 0 };
  const after = onward(trial || { lesson, index: lesson.steps.length - 1 }, lessons, opened);
  return [...(lab || !trial ? [] : [trial]), after].map((place) => ({ ...place, kind: kindOf(place) }));
}

export const ways = (list) => list.map(({ kind, name, title, href, lesson }) => element("a", { className: "way", href }, kind === "lesson" ? emblem(lesson) : icon(ICONS[kind]), element("span", {}, element("small", { textContent: name }), element("b", { textContent: title }))));
