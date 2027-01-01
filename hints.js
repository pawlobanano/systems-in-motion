import { $, element, fill } from "./dom.js";
import { icon } from "./icons.js";

const ICONS = { install: "install", push: "right", onward: "right", line: "eye", turn: "rotate", look: "pointer", menu: "pie" };

export const hints = ({ words, placed, shown, able, press }) =>
  Object.entries(ICONS).map(([name, glyph]) => ({
    name,
    ever: name === "install",
    ready: () => !("loose" in document.documentElement.dataset) && $("hint").checkVisibility({ opacityProperty: true, visibilityProperty: true }) && able(name),
    show(on) {
      fill($("hint"), on && element("span", press[name] && { className: "asks", onclick: press[name] }, icon(glyph), words(name)));
      placed();
      if (on) shown(name);
    },
  }));
