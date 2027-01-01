import { element } from "./dom.js";

export function range({ hand, words }) {
  const node = element("input", { type: "range", min: "0", step: "0.01" });
  let length = 0;
  let t = 0;
  let all = 0;
  const keys = {
    ArrowRight: () => hand.step(1),
    ArrowUp: () => hand.step(1),
    ArrowLeft: () => hand.step(-1),
    ArrowDown: () => hand.step(-1),
    Home: () => hand.tap(0),
    End: () => hand.tap(length),
  };
  node.addEventListener("keydown", (event) => {
    if (!keys[event.key]) return;
    event.preventDefault();
    keys[event.key]();
  });
  node.addEventListener("input", () => hand.step(Number(node.value) > t ? 1 : -1));

  return {
    node,
    draw(loop, view) {
      if (!view) {
        ({ length } = loop);
        all = loop.events.length;
        node.max = String(length);
        node.ariaLabel = words().name;
        return;
      }
      t = view.time;
      node.value = String(t);
      node.ariaValueText = `${view.name}, ${words().count(view.count, all)}`;
    },
  };
}
