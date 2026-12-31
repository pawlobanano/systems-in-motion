import { element, fill } from "./dom.js";
import { icon } from "./icons.js";
import { modal } from "./modal.js";

const WIDTH = 420;
const SHARE = 0.25;
const EDGE = 16;

export function installCard(read, closed) {
  const title = element("h2", { id: "install-title" });
  const where = element("p", { className: "proof-where" });
  const shut = element("button", { type: "button", className: "proof-close", onclick: () => frame.close() }, icon("x"));
  const steps = element("ol", { className: "install-steps" });
  const fresh = element("p", { className: "install-fresh" });
  const dialog = element("dialog", { className: "install-card" }, element("header", { className: "proof-head" }, icon("install"), element("div", {}, title, where), shut), steps, fresh);
  dialog.setAttribute("aria-labelledby", title.id);
  document.body.append(dialog);
  const frame = modal(dialog, { closed });

  function open() {
    if (dialog.open) return;
    const { way, text, tie, close } = read();
    const step = ([act, name, more]) => element("li", {}, element("div", {}, element("p", {}, `${tie(act)} `, element("b", { textContent: tie(name) })), more && element("small", { textContent: tie(more) })));
    title.textContent = tie(text.name);
    where.textContent = tie(text.places[way]);
    shut.title = shut.ariaLabel = close;
    fill(steps, ...text.steps[way].map(step));
    fresh.textContent = tie(text.fresh);
    frame.open(() => {
      const width = Math.min(Math.max(WIDTH, innerWidth * SHARE), innerWidth - 2 * EDGE);
      return { left: (innerWidth - width) / 2, top: innerHeight / 2, width, height: innerHeight - 2 * EDGE };
    });
  }

  return { open, close: frame.close, opened: frame.opened, covers: frame.covers };
}
