import { SLOP } from "./tap.js";

const CONTROLS = 'button:not(:disabled, [aria-disabled="true"], #grip), a[href]';
const BACK = 160;

export function press(target) {
  const listen = (type, heard) => target.addEventListener(type, (event) => event.isPrimary && heard(event), { capture: true, passive: true });
  const backs = new WeakMap();
  let held = null;

  function drop() {
    if (!held) return;
    const { node } = held;
    held = null;
    const back = node.animate([{ "--press": 1, scale: getComputedStyle(node).scale }, { "--press": 0, scale: "1" }], { duration: BACK, easing: "ease-out" });
    back.onfinish = () => node.classList.remove("pressed");
    backs.set(node, back);
  }

  listen("pointerdown", (event) => {
    drop();
    const node = event.button === 0 && event.target.closest?.(CONTROLS);
    if (!node) return;
    backs.get(node)?.cancel();
    node.classList.add("pressed");
    held = { node, x: event.clientX, y: event.clientY };
  });
  listen("pointermove", (event) => held && Math.hypot(event.clientX - held.x, event.clientY - held.y) > SLOP && drop());
  listen("pointerup", drop);
  listen("pointercancel", drop);
}
