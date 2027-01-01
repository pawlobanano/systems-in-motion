import { element } from "./dom.js";
import { icon } from "./icons.js";
import { tour } from "./tour.js";

export function coach(ui, touch, tie, demo) {
  if (!touch) {
    const t = ui.tour;
    return { demo, text: { ...t, lead: tie(t.lead), try: tie(t.try) }, lines: [[icon("mouseRight"), tie(t.mouse)], [element("kbd", { textContent: "Q" }), tie(t.key)], [icon("pointer"), tie(t.aim)], [icon("pie"), tie(t.button)]] };
  }
  const t = ui.touch.tour;
  return { demo: null, text: { title: t.title, lead: tie(t.lead), ok: ui.tour.ok }, lines: ["rotate", "pinch", "scan", "house", "server", "up", "right", "steps", "pie", "eye", "envelope", "tag"].map((glyph, i) => [icon(glyph), element("b", { textContent: tie(t.lines[i][0]) }), tie(t.lines[i][1])]) };
}

export function guide({ allow, close, content, spot, hold, make = tour }) {
  let guided = null;
  const opened = () => guided?.opened() ?? false;
  return {
    opened,
    show() {
      if (opened()) return close();
      if (!allow()) return;
      guided = make({
        ...content(),
        spot,
        open: () => {
          spot().focus();
          spot().click();
        },
        hold,
      });
    },
  };
}
