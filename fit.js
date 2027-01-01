import { element } from "./dom.js";
import { icon } from "./icons.js";

const ICONS = { fit: "scan", home: "house" };

export function fit({ words, acts, spot, back, watch }) {
  const name = element("span", { className: "fit-word" });
  const button = element("button", { type: "button", className: "fit" }, name);
  document.body.append(button);
  let on = "";

  function set(visible) {
    if (!visible && document.activeElement === button) back().focus({ preventScroll: true });
    button.classList.toggle("on", visible);
  }

  function place() {
    if (!on) return set(false);
    const { x, y, top } = spot();
    const room = y - button.offsetHeight >= top;
    button.style.left = `${x}px`;
    button.style.top = `${y}px`;
    set(room);
  }

  function refresh() {
    if (!on) return;
    const { short, long } = words(on);
    name.textContent = short;
    button.ariaLabel = long;
    button.title = long;
    button.replaceChildren(icon(ICONS[on]), name);
  }

  button.addEventListener("click", () => acts[on]?.());
  const sizes = new ResizeObserver(() => on && place());
  for (const node of watch) sizes.observe(node);

  return {
    show(next) {
      on = next;
      document.documentElement.toggleAttribute("data-loose", Boolean(on));
      refresh();
      place();
    },
    refresh,
  };
}
