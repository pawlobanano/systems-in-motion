import { $, element, fill } from "./dom.js";
import { steady } from "./focus.js";
import { icon } from "./icons.js";
import { named, titled } from "./keys.js";
import { local } from "./lessons/index.js";
import { press } from "./pause.js";
import { atStart } from "./place.js";
import { slide } from "./slide.js";
import { PLURALS } from "./words.js";

function arrow(id, sign, name, key, ends) {
  const button = $(id);
  fill(button, icon(sign));
  named(button, name, key);
  button.ariaDisabled = String(ends);
}

const slot = (names) => element("i", { className: "slot", ariaHidden: "true" }, ...names.map((name) => element("i", { textContent: name })));

function numbered(names, i, on, { ui, go }) {
  const name = ui.stepName(i + 1, names[i]);
  return element("button", { type: "button", className: on ? "current" : "", title: name, ariaLabel: name, ariaCurrent: on ? "step" : null, onclick: () => go(i) }, element("b", { textContent: String(i + 1) }), element("span", {}, names[i], on && slot(names)));
}

export function steps(lesson, index, inLab, { ui, lang, go, past, then }) {
  $("steps").hidden = inLab;
  const names = lesson.steps.map(({ short }) => local(short, lang));
  fill($("step-list"), ...names.map((_, i) => numbered(names, i, i === index, { ui, go: (i) => go(lesson, i) })));
  arrow("back", "left", past?.lab ? `${ui.lab}: ${local(past.lesson.title, lang)}` : ui.back, "←", !past);
  arrow("next", then?.lab ? "flask" : "right", then?.lab ? ui.lab : ui.next, "→", !then);
}

export function controls(state, ui) {
  const { sign, name } = press(state);
  fill($("pause"), icon(sign));
  named($("pause"), ui[name], ui.keys.space);
  if (state.ends && document.activeElement === $("replay")) $("pause").focus();
  $("replay").inert = Boolean(state.ends);
  fill($("replay"), icon("replay"));
  named($("replay"), ui.replay, "R");
}

const KINDS = {
  slider({ name, unit, min, max }, value, lang, { slip }) {
    const words = (count) => `${count} ${unit[lang][PLURALS[lang].select(count)]}`;
    const shown = element("b", { textContent: words(value) });
    const input = element("input", {
      type: "range",
      min: String(min),
      max: String(max),
      value: String(value),
      title: local(name, lang),
      oninput: (event) => {
        const next = Number(event.target.value);
        shown.textContent = words(next);
        slip(next);
      },
    });
    slide(input);
    shown.style.width = `${Math.max(...Array.from({ length: max - min + 1 }, (_, i) => words(min + i).length))}ch`;
    return element("label", { className: "control" }, element("span", { textContent: local(name, lang) }), input, shown);
  },
  stepper({ name, glyph, less, more, min, max }, value, lang, { press }) {
    const button = (words, sign, next) => element("button", { type: "button", title: local(words, lang), ariaLabel: local(words, lang), disabled: next < min || next > max, onclick: () => press(next) }, icon(sign));
    const title = local(name, lang);
    return element("div", { className: "control" }, element("span", { textContent: title }), element("div", { className: "stepper", title }, button(less, "minus", value - 1), icon(glyph), element("b", { textContent: String(value) }), button(more, "plus", value + 1)));
  },
  segments({ name, title, options }, value, lang, { press, seat }) {
    const buttons = options.map((option) => {
      const { className = "", at } = seat(option.id) ?? {};
      return element("button", { type: "button", className, value: String(option.id), title: [at, local(option.title, lang)].filter(Boolean).join(": "), ariaPressed: String(Boolean(at) || option.id === value), textContent: local(option.name, lang), onclick: () => press(option.id) });
    });
    const group = element("div", { className: "segments", role: "group", ariaLabel: local(title, lang) }, ...buttons);
    return name ? element("div", { className: "control" }, element("span", { textContent: local(name, lang) }), group) : group;
  },
};

const owner = ({ id, on = id }) => on;

export function knobs(lab, values, { ui, lang, set, reset, versus, toggle }) {
  $("lab").hidden = !lab;
  if (!lab) return;
  const back = element("button", { type: "button", id: "reset", className: "dock-btn", title: ui.resetLab, ariaLabel: ui.resetLab, disabled: atStart(lab, values), onclick: reset }, icon("undo"));
  const acts = ({ id }) => ({
    slip(value) {
      set({ [id]: value }, true);
      back.disabled = atStart(lab, values);
    },
    press: (value) => set({ [id]: value }),
    seat: (option) => versus.seat(id, option),
  });
  const draw = (control) => KINDS[control.kind](control, values[control.id], lang, acts(control));
  const panel = (group, option) => element("div", { className: "panel", inert: values[group[0].of] !== option }, ...group.filter((control) => owner(control) === option).map(draw));
  const split = versus.ready() && element("button", { type: "button", className: "versus", title: titled(versus.on ? ui.compare.stop : ui.compare.title, "C"), ariaPressed: String(versus.on), ariaKeyShortcuts: "c", onclick: toggle }, icon("sides"), element("span", { textContent: ui.compare.button }));
  const place = (control, i, all) => {
    const group = all.filter(({ of }) => of && of === control.of);
    if (group.length && group[0] !== control) return [];
    const options = [...new Set(group.map(owner))];
    return [element("span", { className: "sep" }), group.length ? element("div", { className: "settings" }, split, ...options.map((option) => panel(group, option))) : draw(control)];
  };
  const parts = lab.controls.flatMap(place);
  steady($("lab"), () => fill($("lab"), ...parts, back));
}
