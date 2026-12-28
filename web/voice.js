import { $, fill } from "./dom.js";
import { local } from "./lessons/index.js";
import { written } from "./live.js";

export const say = (...parts) => fill($("voice"), parts.filter(Boolean).join(". "));

export const arrival = ({ lesson, index, lab, step }, moved, ui, lang) => [moved && local(lesson.title, lang), lab ? ui.lab : ui.step(index + 1, lesson.steps.length), local(step.title, lang)];

export function sums(totals, rivals, { stats, compare: { at } }, number) {
  const sides = (total, other) => (other ? `${at.a} ${written(total, number)}, ${at.b} ${written(other, number)}` : written(total, number));
  return totals.map((total) => `${stats[total.name]}: ${sides(total, rivals.find(({ name }) => name === total.name))}`).join("; ");
}

export function outcome({ lesson, step }, values, adopted, lang) {
  if (!adopted) return local(step.alt ?? step.title, lang);
  const [id, value] = Object.entries(values)[0];
  const { kind, name } = lesson.lab.controls.find((control) => control.id === id);
  return kind === "stepper" && `${local(name, lang)}: ${value}`;
}
