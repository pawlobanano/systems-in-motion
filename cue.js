import { $, element, fill } from "./dom.js";
import { icon } from "./icons.js";

const WAIT = 1;
const LATE = 0.5;
const STAY = 4;

export function cue({ words, low }) {
  const note = element("p", { className: "cue-note", ariaHidden: "true", onclick: () => $("pause").click() });
  let since = -1;
  let open = false;
  let way = "cue";
  $("time").append(note);
  return {
    name: "pause",
    once: true,
    ready: () => since >= 0 && since < (open ? STAY : LATE) && !$("time").inert,
    show(on) {
      open = on;
      const { classList } = document.documentElement;
      classList.remove(way);
      if (way === "cue-line") fill($("hint"));
      way = on && low() ? "cue-line" : "cue";
      classList.toggle(way, on);
      if (!on) return;
      if (way === "cue") note.textContent = words();
      else fill($("hint"), element("span", {}, icon("pause"), words()));
    },
    see(loop, view) {
      const harm = loop?.events.find(({ harm }) => harm);
      since = harm && !view.stands ? view.time - harm.seen - WAIT : -1;
    },
  };
}
