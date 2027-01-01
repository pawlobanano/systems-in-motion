import { element } from "./dom.js";
import { icon } from "./icons.js";
import { modal } from "./modal.js";

const WIDTH = 420;
const SHARE = 0.25;
const EDGE = 16;

function middle() {
  const width = Math.min(Math.max(WIDTH, innerWidth * SHARE), innerWidth - 2 * EDGE);
  return { left: (innerWidth - width) / 2, top: innerHeight / 2, width, height: innerHeight - 2 * EDGE };
}

export function slip({ look, glyph, closed }, ...content) {
  const title = element("h2", { id: `${look}-title` });
  const where = element("p", { className: "proof-where" });
  const shut = element("button", { type: "button", className: "proof-close", onclick: () => frame.close() }, icon("x"));
  const dialog = element("dialog", { className: `slip ${look}` }, element("header", { className: "proof-head" }, glyph && icon(glyph), element("div", {}, title, where), shut), ...content);
  dialog.setAttribute("aria-labelledby", title.id);
  document.body.append(dialog);
  const frame = modal(dialog, { closed });

  return {
    ...frame,
    open(words) {
      title.textContent = words.title;
      where.textContent = words.where;
      shut.title = shut.ariaLabel = words.close;
      frame.open(middle);
    },
  };
}
