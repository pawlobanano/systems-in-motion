import { element, fill } from "./dom.js";
import { icon } from "./icons.js";

export function offerButton({ look, dialog, offer, shut, leaves, changed = () => {} }) {
  const tile = element("span", { className: "offer-tile" });
  const name = element("b");
  const line = element("small");
  const heard = element("span", { className: "voice", role: "status" });
  const node = element("button", { type: "button", className: look, hidden: true, onclick: () => offer.press(leave, dialog) }, tile, name, line);

  function leave(then) {
    if (then) dialog.addEventListener("close", then, { once: true });
    shut();
  }

  function draw() {
    const shown = offer.read();
    if (!shown && node === document.activeElement) leaves();
    node.hidden = !shown;
    heard.textContent = shown?.told ? shown.name : "";
    if (!shown) return;
    fill(tile, icon(shown.glyph));
    name.textContent = shown.name;
    line.textContent = shown.line;
    line.hidden = !shown.line;
  }

  function call() {
    if (node.hidden) return false;
    node.classList.add("sought");
    node.focus({ preventScroll: true });
    return true;
  }

  node.addEventListener("blur", () => node.classList.remove("sought"));
  offer.follow(() => {
    draw();
    changed();
  });
  return { node, heard, draw, call };
}
