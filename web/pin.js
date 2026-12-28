import { element, fill } from "./dom.js";
import { steady } from "./focus.js";
import { ghost } from "./ghost.js";
import { icon } from "./icons.js";

const SLACK = 12;
const [GAP, EDGE] = [12, 8];

const put = (node, key, value) => node[key] !== value && (node[key] = value);

export function pin(content, mark, reach) {
  const glyph = element("span", { className: "pin-glyph" });
  const name = element("b");
  const kind = element("span", { className: "kind" });
  const close = element("button", { type: "button", className: "pin-close" }, icon("x"));
  const facts = element("div", { className: "pin-facts" });
  const actions = element("div", { className: "pin-actions" });
  const card = element("section", { className: "pin", role: "dialog", hidden: true }, element("header", {}, glyph, element("p", {}, name, kind), close), facts, actions);
  document.body.append(card);
  let id = null;
  let runs = [];
  let from = null;

  function refresh() {
    if (id === null) return;
    const about = content(id);
    if (!about) return clear();
    put(card, "ariaLabel", about.name);
    put(close, "ariaLabel", about.close);
    put(name, "textContent", about.name);
    put(kind, "textContent", about.kind);
    if (glyph.dataset.name !== about.glyph) {
      glyph.dataset.name = about.glyph;
      glyph.replaceChildren(icon(about.glyph));
    }
    const key = JSON.stringify([about.rows, about.note]);
    if (facts.dataset.key !== key) {
      facts.dataset.key = key;
      facts.replaceChildren(
        element("dl", {}, ...about.rows.map(([label, value]) => element("div", {}, element("dt", { textContent: label }), element("dd", { textContent: String(value) })))),
        ...(about.note ? [element("p", { className: "note", textContent: about.note })] : []),
      );
    }
    runs = about.actions.map(({ run }) => run);
    const labels = about.actions.map(({ icon, label }) => `${icon} ${label}`).join();
    if (actions.dataset.key === labels) return;
    actions.dataset.key = labels;
    steady(actions, () => fill(actions, ...about.actions.map(({ icon: sign, label }, i) => element("button", { type: "button", className: `pin-action ${sign}`, onclick: (event) => runs[i](event) && refresh() }, icon(sign), element("span", { textContent: label })))));
  }

  const side = (span, frame) => (span.top + span.bottom < frame.top + frame.bottom ? "bottom" : "top");

  function hidden(frame) {
    const span = reach(id);
    if (!span) return null;
    const box = card.getBoundingClientRect();
    const shift = frame.top + frame.bottom - box.top - box.bottom;
    const cover = (top, bottom) => Math.max(0, Math.min(bottom, span.bottom) - Math.max(top, span.top));
    return { here: cover(box.top, box.bottom), there: cover(box.top + shift, box.bottom + shift) };
  }

  function trim(cover) {
    if (cover && Math.min(cover.here, cover.there) > SLACK) card.dataset.short = "";
  }

  function beside() {
    const label = from.getBoundingClientRect();
    const { width, height } = card.getBoundingClientRect();
    const right = label.right + GAP;
    card.style.setProperty("--x", `${Math.max(EDGE, right + width + EDGE <= innerWidth ? right : label.left - GAP - width)}px`);
    card.style.setProperty("--y", `${Math.max(EDGE, Math.min(label.top, innerHeight - EDGE - height))}px`);
  }

  function open(next, frame, at, key = null) {
    id = next;
    from = key;
    refresh();
    if (id === null) return;
    guard.arm(at);
    delete card.dataset.swap;
    delete card.dataset.short;
    if (frame) card.dataset.edge = side(reach(id), frame);
    card.hidden = false;
    card.scrollTop = 0;
    mark(id);
    if (frame) trim(hidden(frame));
    if (!from) return;
    if (!frame) beside();
    (card.querySelector(".pin-actions button") ?? close).focus({ preventScroll: true });
  }

  function settle(frame) {
    if (id === null) return;
    if (from && frame === null) return beside();
    if (card.dataset.swap) {
      card.dataset.edge = card.dataset.swap;
      delete card.dataset.swap;
      return;
    }
    const cover = frame && hidden(frame);
    if (!cover) return;
    trim(cover);
    if (cover.there + SLACK < cover.here) card.dataset.swap = card.dataset.edge === "top" ? "bottom" : "top";
  }

  function clear() {
    if (id === null) return false;
    if (from && card.contains(document.activeElement)) from.focus({ preventScroll: true });
    id = null;
    from = null;
    runs = [];
    delete card.dataset.swap;
    card.hidden = true;
    mark(null);
    return true;
  }

  close.addEventListener("click", clear);
  card.addEventListener("keydown", (event) => {
    if (event.repeat && (event.key === "Enter" || event.key === " ")) event.preventDefault();
    if (event.key !== "Tab" || !from) return;
    const stops = [...card.querySelectorAll("button")];
    const last = event.shiftKey ? stops[0] : stops.at(-1);
    if (event.target !== last) return;
    event.preventDefault();
    stops.at(event.shiftKey ? -1 : 0).focus();
  });
  window.addEventListener("pointerdown", (event) => from && !card.contains(event.target) && clear(), true);
  const guard = ghost(window, { inside: card });

  return { open, refresh, settle, clear, opened: () => id !== null, fits: () => card.scrollHeight <= card.clientHeight };
}
