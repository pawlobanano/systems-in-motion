import { element, fill } from "./dom.js";
import { slip } from "./slip.js";

export function installCard(read, closed) {
  const steps = element("ol", { className: "install-steps" });
  const fresh = element("p", { className: "install-fresh" });
  const card = slip({ look: "install-card", glyph: "install", closed }, steps, fresh);

  function open() {
    if (card.opened()) return;
    const { way, text, tie, close } = read();
    const step = ([act, name, more]) => element("li", {}, element("div", {}, element("p", {}, `${tie(act)} `, element("b", { textContent: tie(name) })), more && element("small", { textContent: tie(more) })));
    fill(steps, ...text.steps[way].map(step));
    fresh.textContent = tie(text.fresh);
    card.open({ title: tie(text.name), where: tie(text.places[way]), close });
  }

  return { ...card, open };
}
