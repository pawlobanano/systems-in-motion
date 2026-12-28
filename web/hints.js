import { $, element, fill } from "./dom.js";
import { icon } from "./icons.js";

const ICONS = { push: "right", onward: "right", line: "eye", turn: "rotate", look: "pointer", menu: "pie" };

export const hints = ({ words, placed, shown, able }) =>
  Object.entries(ICONS).map(([name, glyph]) => ({
    name,
    ready: () => able(name) && !("loose" in document.documentElement.dataset) && $("hint").checkVisibility({ opacityProperty: true, visibilityProperty: true }),
    show(on) {
      fill($("hint"), on && element("span", {}, icon(glyph), words(name)));
      placed();
      if (on) shown(name);
    },
  }));
