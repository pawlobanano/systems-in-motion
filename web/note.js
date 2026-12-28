import { element, fill, link, scroller } from "./dom.js";
import { icon } from "./icons.js";
import { local } from "./lessons/index.js";

const ORDER = ["model", "sign", "real", "risk"];
const SHORT = 48;

export function note(box, { form, allow, frame, changed, left }) {
  const word = element("span", { className: "model-word" });
  const chip = element("button", { type: "button", className: "model-chip", ariaExpanded: "false", onclick: () => press() }, icon("info"), word);
  chip.setAttribute("aria-controls", "model-note");
  const name = element("b");
  const shut = element("button", { type: "button", className: "note-close", onclick: (event) => event.detail < 2 && leave() }, icon("x"));
  const body = element("div", { className: "note-body" });
  const card = element("div", { className: "model-note", id: "model-note", role: "region" }, element("header", { className: "note-head" }, icon("info"), name, shut), body);
  fill(box, chip, card);
  const field = frame(box, card, leave);

  const opened = () => box.classList.contains("open");
  const floating = () => card.dataset.form === "field";
  const floats = () => opened() && floating();
  const focus = () => text.focus({ preventScroll: true });
  let text = null;

  function show(on) {
    if (on === opened()) return;
    if (on) card.dataset.form = form();
    if (floating()) field[on ? "open" : "close"]();
    box.classList.toggle("open", on);
    chip.ariaExpanded = String(on);
    if (floats()) focus();
    changed();
  }

  function leave() {
    if (!opened()) return;
    show(false);
    left();
  }

  const press = () => (opened() ? leave() : allow() && show(true));

  function draw(...content) {
    const held = floats() && card.contains(document.activeElement);
    const swap = () => {
      text = scroller(...content);
      text.tabIndex = -1;
      fill(body, text);
      if (held) focus();
    };
    if (floats()) field.turn(swap);
    else swap();
  }

  function render(parts, { ui, lang, tie, asOf }) {
    word.textContent = ui.model;
    chip.title = ui.model;
    name.textContent = ui.model;
    card.ariaLabel = ui.model;
    shut.ariaLabel = ui.proof.close;
    shut.title = ui.proof.close;
    if (!parts) return;
    const { items, links } = parts;
    const say = (value) => tie(local(value, lang));
    const rich = (value) => say(value).split("**").map((part, i) => (i % 2 ? element("strong", { textContent: part }) : part));
    const beside = (rows) => rows.every(({ value }) => say(value).length <= SHORT);
    const kindOf = (kind, tag) => element(tag, { className: "kind" }, icon(kind), ui.kinds[kind]);
    const cell = (term, value) => element("div", {}, term, element("dd", {}, ...rich(value)));
    const row = ({ label, value }) => cell(element("dt", { textContent: say(label) }), value);
    const fact = ({ head, text, real, rows }) =>
      element(
        "li",
        {},
        element("h3", { textContent: say(head) }),
        text && element("p", {}, ...rich(text)),
        real && element("dl", {}, cell(kindOf("real", "dt"), real)),
        rows && element("dl", { className: beside(rows) ? "beside" : "" }, ...rows.map(row)),
      );
    const group = (kind) => {
      const facts = items.filter((item) => item.kind === kind);
      return facts.length > 0 && element("section", {}, kindOf(kind, "h2"), element("ul", {}, ...facts.map(fact)));
    };
    const further = ({ title, source, url }) => {
      const to = link(url, "");
      to.append(element("span", { textContent: say(title) }), element("small", { textContent: source }));
      return element("li", {}, to);
    };
    draw(...ORDER.map(group), links.length > 0 && element("ul", { className: "further", ariaLabel: ui.further }, ...links.map(further)), element("p", { className: "as-of", textContent: tie(ui.asOf(asOf)) }));
  }

  const escape = () => {
    const on = floats();
    if (on) leave();
    return on;
  };

  const fit = () => floats() && field.fit();

  return { draw, render, press, opened, escape, fit, close: () => show(false) };
}
