import { element, fill } from "./dom.js";
import { emblem } from "./emblem.js";
import { lessons, local } from "./lessons/index.js";
import { href } from "./place.js";

export function catalog(reload) {
  const list = element("ol", { className: "catalog-list" });
  const note = element("div", { className: "catalog-note" });
  note.dataset.nosnippet = "";

  function row(lesson, { lang, tie }) {
    const { id, title, summary, minutes } = lesson;
    const card = element("a", { className: "catalog-row", href: href({ lesson, index: 0 }) }, emblem(id), element("span", {}, element("b", { textContent: tie(local(title, lang)) }), element("small", { textContent: tie(local(summary, lang)) })), element("i", { textContent: `${minutes} min` }));
    card.dataset.lesson = id;
    return element("li", {}, card);
  }

  return {
    node: element("div", { className: "catalog" }, list, note),
    draw(prefs, calm, { text, button }) {
      fill(list, ...lessons.map((lesson) => row(lesson, prefs)));
      fill(note, element("p", { textContent: prefs.tie(`${calm} ${text}`) }), button && element("button", { type: "button", textContent: button, onclick: reload }));
    },
  };
}
