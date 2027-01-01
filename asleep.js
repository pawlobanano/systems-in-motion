import { element } from "./dom.js";
import { icon } from "./icons.js";

export const chip = (words, mark = icon("moon")) => element("p", { className: "chip" }, mark, element("span", { textContent: words }));

export function asleep(stage) {
  const mark = element("div", { className: "sleep", role: "status" });
  const veil = element("div", { className: "veil" });
  stage.append(veil);
  document.body.append(mark);
  let shown = "";
  return {
    show(text, middle, make = chip) {
      if (text !== shown) mark.replaceChildren(...(text ? [make(text)] : []));
      shown = text;
      veil.classList.toggle("on", Boolean(text));
      if (!text) return;
      const { x, y } = middle();
      const { width, height } = mark.getBoundingClientRect();
      mark.style.translate = `${Math.round(x - width / 2)}px ${Math.round(y - height / 2)}px`;
    },
  };
}
