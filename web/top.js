import { tool } from "./choice.js";
import { $, element, fill } from "./dom.js";
import { emblem } from "./emblem.js";
import { icon } from "./icons.js";
import { named, titled } from "./keys.js";
import { course, local } from "./lessons/index.js";

const SLIP = 0.01;

export function squeeze() {
  const bar = document.querySelector(".top");
  const name = $("where").querySelector("b");
  const words = document.createRange();
  words.selectNodeContents(name);
  bar.classList.remove("crowded");
  bar.classList.toggle("crowded", words.getBoundingClientRect().width - name.getBoundingClientRect().width > SLIP);
}

export function top(lesson, inLab, { ui, lang, touch }) {
  const section = course.find((s) => s.lessons.includes(lesson));
  const title = local(lesson.title, lang);
  fill(
    $("where"),
    emblem(lesson.id),
    element("span", { className: "where-section", textContent: `${local(section.title, lang)} › ` }),
    element("b", { textContent: title }),
    icon("down"),
  );
  $("where").title = `${title} · ${touch ? ui.outline.title : ui.outline.button}`;
  fill($("mode-lesson"), icon("book"), ui.lesson);
  fill($("mode-lab"), icon("flask"), element("span", { className: "long", textContent: ui.lab }), element("span", { className: "short", textContent: ui.labShort }));
  $("mode-lesson").setAttribute("aria-pressed", String(!inLab));
  $("mode-lab").setAttribute("aria-pressed", String(inLab));
  $("mode-lab").disabled = !lesson.lab;
  $("mode-lesson").title = titled(ui.lesson, "L");
  $("mode-lab").title = lesson.lab ? titled(ui.lab, "L") : ui.noLab;
  for (const button of document.querySelectorAll('.tool[data-part="scene"]')) tool(button, "pie", ui.touch.menu);
  if (!touch) $("menu").title = ui.wheel.button;
  for (const button of document.querySelectorAll('.tool[data-part="hints"]')) {
    tool(button, "help", touch ? ui.hints : ui.keys.title);
    if (!touch) named(button, ui.keys.title, "?");
  }
  tool($("more"), "menu", ui.more);
  $("tray").ariaLabel = ui.more;
}
