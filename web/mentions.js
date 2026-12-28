import { element } from "./dom.js";
import { point } from "./rings.js";

const BRIEF = 3000;

export function called(step, lesson) {
  const shapes = step.scene.entities.map(({ id }) => id);
  return Object.fromEntries(Object.entries(step.names ?? lesson.names).filter(([id]) => shapes.includes(id)));
}

export function mentions(text, names, lang) {
  const found = [];
  for (const [id, words] of names) {
    const match = text.match(new RegExp(`(?<![\\p{L}\\p{N}-])(?:${words[lang]})(?![\\p{L}\\p{N}-])`, "iu"));
    if (match && !found.some(({ from, to }) => match.index < to && match.index + match[0].length > from)) found.push({ id, from: match.index, to: match.index + match[0].length });
  }
  return found.sort((a, b) => a.from - b.from);
}

export function wordRings({ box, ring, uncover, words }) {
  let timer = 0;

  function press(id) {
    clearTimeout(timer);
    uncover();
    ring("brief", id);
    timer = setTimeout(() => ring("brief"), BRIEF);
  }

  function name(id, text) {
    const button = element("button", { type: "button", className: "called", textContent: text, ariaDescription: words().point, onclick: () => press(id) });
    point(button, id, ring);
    return button;
  }

  function dress(node, names, lang) {
    const { data } = node;
    const found = mentions(data, names, lang);
    if (!found.length) return [];
    const parts = [];
    let at = 0;
    for (const { id, from, to } of found) {
      const start = Math.max(at, data.lastIndexOf(" ", from - 1) + 1);
      const next = data.slice(to).search(/ |$/) + to;
      parts.push(data.slice(at, start), element("span", { className: "whole" }, data.slice(start, from), name(id, data.slice(from, to)), data.slice(to, next)));
      at = next;
    }
    node.replaceWith(...parts, data.slice(at));
    return found.map(({ id }) => id);
  }

  return function arm(names, lang) {
    if (box.querySelector(".called")) return;
    clearTimeout(timer);
    ring("brief");
    ring("over");
    let left = Object.entries(names);
    for (const row of box.querySelectorAll(".body p"))
      for (const node of [...row.childNodes].filter(({ nodeType }) => nodeType === 3)) {
        const done = dress(node, left, lang);
        left = left.filter(([id]) => !done.includes(id));
      }
  };
}
