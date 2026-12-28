import { ghost } from "./ghost.js";
import { SLOP } from "./tap.js";

export function lift(bar, { able, pull }) {
  const guard = ghost(window, { inside: bar });
  let finger = null;

  bar.addEventListener("pointerdown", (event) => {
    if (event.pointerType === "mouse" || !event.isPrimary || !able() || event.target.closest(".time")) return;
    finger = { id: event.pointerId, x: event.clientX, y: event.clientY, pulls: false };
  });
  addEventListener("pointermove", (event) => {
    if (finger?.id !== event.pointerId || finger.pulls) return;
    const [across, up] = [Math.abs(event.clientX - finger.x), finger.y - event.clientY];
    if (Math.hypot(across, up) < SLOP) return;
    if (up <= across) return void (finger = null);
    finger.pulls = true;
    pull(event);
  });
  addEventListener("pointerup", (event) => {
    if (finger?.id !== event.pointerId) return;
    if (finger.pulls) guard.arm(event.timeStamp);
    finger = null;
  });
  addEventListener("pointercancel", () => (finger = null));
}
