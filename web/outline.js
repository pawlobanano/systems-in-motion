import { travel } from "./back.js";
import { colophon } from "./colophon.js";
import { element, fill } from "./dom.js";
import { emblem } from "./emblem.js";
import { icon } from "./icons.js";
import { offerButton } from "./offer-button.js";
import { course, local } from "./lessons/index.js";
import { modal } from "./modal.js";
import { href } from "./place.js";
import { find } from "./search.js";

export function outline(read, closed, letters, offer, news) {
  const field = element("input", { type: "text", className: "outline-input", autocomplete: "off", spellcheck: false, role: "combobox", ariaExpanded: "true", ariaAutoComplete: "list" });
  field.setAttribute("aria-controls", "outline-list");
  const shut = element("button", { type: "button", className: "outline-close", hidden: true, onclick: () => frame.close() }, icon("x"));
  const list = element("div", { className: "outline-list", id: "outline-list", role: "listbox", tabIndex: -1 });
  const astray = element("p", { className: "astray", id: "outline-astray" });
  const status = element("p", { className: "outline-status", role: "status" });
  const foot = element("div", { className: "outline-foot" });
  const keys = element("span");
  const state = element("b");
  const names = element("span");
  const toggle = element("button", { type: "button", className: "outline-letters", role: "switch", onclick: () => flip() }, names, state);
  const dialog = element("dialog", { className: "outline" });
  const way = { dialog, shut: () => frame.close(), leaves: () => field.focus() };
  const renewal = offerButton({ look: "offer-row", offer: offer.version, ...way });
  const invitation = offerButton({ look: "offer-link", offer: offer.invitation, ...way });
  const pane = element("div", { className: "outline-pane" }, astray, list, status, foot);
  dialog.append(element("div", { className: "outline-box" }, element("label", { className: "outline-field" }, icon("search"), field), shut, pane, renewal.node, element("footer", { className: "outline-keys" }, keys, toggle)));
  dialog.setAttribute("aria-describedby", "outline-astray");
  document.body.append(dialog);
  let context = null;
  let rows = [];
  let active = -1;

  function point(i, reveal) {
    active = i;
    rows.forEach((row, k) => {
      row.classList.toggle("active", k === i);
      row.ariaSelected = String(k === i);
    });
    if (rows[i]) field.setAttribute("aria-activedescendant", rows[i].id);
    else field.removeAttribute("aria-activedescendant");
    if (reveal) rows[i]?.scrollIntoView({ block: "nearest" });
  }

  function row({ lesson, step }) {
    const { lang, text, here, tie } = context;
    const title = element("span", { textContent: local(lesson.title, lang) });
    if (lesson.soon) {
      return element("div", { className: "outline-row soon", role: "option", ariaDisabled: "true" }, element("div", { className: "outline-title" }, title, element("span", { className: "outline-soon", textContent: text.soon })));
    }
    const to = step >= 0 ? href({ lesson, index: step }) : lesson.id === here.id ? here.href : href({ lesson, index: 0 });
    const read = context.read(lesson);
    const seen = read.filter(Boolean).length;
    const node = element(
      "a",
      { className: "outline-row", id: `lesson-${lesson.id}`, href: to, tabIndex: -1, role: "option" },
      emblem(lesson.id),
      element("div", { className: "outline-title" }, title),
      lesson.summary && element("p", { className: "outline-summary", textContent: tie(local(lesson.summary, lang)) }),
      element(
        "div",
        { className: "outline-meta" },
        lesson.minutes > 0 && element("span", {}, icon("clock"), `${lesson.minutes} min`),
        lesson.level && element("span", {}, icon("level"), local(lesson.level, lang)),
        element("span", {}, icon("steps"), text.steps(lesson.steps.length), element("span", { className: "outline-pips", role: "img", ariaLabel: text.read(seen, read.length) }, ...lesson.steps.map(({ chapter }, i) => element("i", { className: `${chapter} ${read[i] ? "read" : "unread"}` })))),
        lesson.lab && element("span", { className: "outline-lab", role: "img", ariaLabel: text.lab, title: text.lab }, icon("flask")),
      ),
      step >= 0 && element("p", { className: "outline-hit", textContent: tie(text.step(step + 1, local(lesson.steps[step].title, lang))) }),
    );
    node.dataset.lesson = lesson.id;
    if (lesson.id === here.id) node.ariaCurrent = "true";
    node.addEventListener("click", (event) => {
      const stays = event.metaKey || event.ctrlKey || event.shiftKey;
      if (!stays) event.preventDefault();
      if (!stays && to !== here.href) travel(to);
      frame.close();
    });
    node.addEventListener("pointermove", (event) => {
      const i = rows.indexOf(node);
      if ((event.movementX || event.movementY) && i !== active) point(i, false);
    });
    return node;
  }

  function draw() {
    const { lang, text, here, tie } = context;
    const query = field.value.trim();
    const found = find(course, query);
    fill(
      list,
      ...found.map((section) =>
        element("div", { role: "group", ariaLabel: local(section.title, lang) }, element("p", { className: "outline-head", ariaHidden: "true", textContent: local(section.title, lang) }), ...section.hits.map(row)),
      ),
    );
    fill(status, ...(found.length ? [] : [element("b", { textContent: text.empty(query) }), element("span", { textContent: tie(text.scope) }), element("button", { type: "button", tabIndex: -1, textContent: text.all, onclick: all })]));
    rows = [...list.querySelectorAll("a.outline-row")];
    pane.scrollTop = 0;
    const present = query ? 0 : Math.max(0, rows.findIndex((row) => row.id === `lesson-${here.id}`));
    point(rows.length ? present : -1, true);
  }

  function all() {
    field.value = "";
    draw();
  }

  function tell() {
    const { text } = context;
    toggle.ariaChecked = String(letters.on());
    state.textContent = letters.on() ? text.on : text.off;
  }

  function flip() {
    letters.flip();
    tell();
  }

  function open(place, why) {
    if (dialog.open) return;
    context = read();
    dialog.ariaLabel = context.text.title;
    astray.textContent = why === "astray" ? context.tie(context.text.astray) : "";
    field.ariaLabel = context.text.search;
    field.placeholder = context.text.search;
    colophon(foot, context.ui, { tie: context.tie, leave: () => frame.close(), offer: invitation, news });
    renewal.draw();
    invitation.draw();
    keys.textContent = context.text.keys;
    names.textContent = context.text.letters;
    toggle.title = context.text.jobs;
    tell();
    shut.ariaLabel = context.close;
    shut.title = context.close;
    field.value = "";
    draw();
    frame.open(place);
    pane.scrollTop = 0;
    point(active, true);
    if (why === "install" && invitation.call()) invitation.node.scrollIntoView({ block: "center" });
    else field.focus();
  }

  field.addEventListener("input", draw);
  field.addEventListener("blur", (event) => {
    if (dialog.open && !dialog.contains(event.relatedTarget)) field.focus();
  });
  toggle.addEventListener("keydown", (event) => {
    if (event.key !== "Tab" || event.shiftKey) return;
    event.preventDefault();
    field.focus();
  });
  field.addEventListener("keydown", (event) => {
    if (event.key === "/" && event.repeat && !field.value) return event.preventDefault();
    const move = { ArrowDown: 1, ArrowUp: -1 }[event.key];
    if (event.key === "Enter") event.repeat || (rows.length ? rows[active].click() : all());
    else if (move && rows.length) point((active + move + rows.length) % rows.length, true);
    else if (!move) return;
    event.preventDefault();
  });
  const frame = modal(dialog, {
    closed,
    press: (event) => {
      if (event.target !== field) event.preventDefault();
    },
  });

  return { open, close: frame.close, opened: frame.opened, covers: frame.covers };
}
