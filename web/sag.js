import { float } from "./float.js";
import { ghost } from "./ghost.js";
import { rises } from "./push.js";
import { track } from "./roll.js";
import { SLOP } from "./tap.js";

export function sag(dialog, { box, list, close }) {
  const guard = ghost(window, { inside: dialog });
  let finger = null;
  const full = () => dialog.dataset.fit === "screen";
  const drop = float((shift) => {
    box.style.transform = shift ? `translate3d(0, ${shift}px, 0)` : "";
    document.documentElement.classList.toggle("sags", shift !== 0);
  });

  function end(event, lifts) {
    if (finger?.id !== event.pointerId) return;
    const { trail } = finger;
    finger = null;
    if (!trail) return;
    guard.arm(event.timeStamp);
    const speed = lifts ? trail.speed(event.timeStamp) : 0;
    const tall = box.offsetHeight;
    if (rises(tall, tall - drop.value(), -speed, tall)) return drop.to(0, { speed });
    drop.to(tall, { speed }, () => {
      close();
      drop.set(0);
    });
  }

  dialog.addEventListener("pointerdown", (event) => {
    if (finger || !full() || event.pointerType === "mouse" || !event.isPrimary) return;
    if (!drop.moves() && list.contains(event.target) && list.scrollTop > 0) return;
    finger = { id: event.pointerId, x: event.clientX, y: event.clientY - drop.value() };
    if (drop.moves()) drop.set(drop.value());
  });
  addEventListener("pointermove", (event) => {
    if (finger?.id !== event.pointerId) return;
    const down = event.clientY - finger.y;
    if (!finger.trail) {
      const across = Math.abs(event.clientX - finger.x);
      if (Math.hypot(across, down) < SLOP) return;
      if (down <= across) return void (finger = null);
      finger.trail = track();
      finger.y = event.clientY - drop.value();
      dialog.setPointerCapture(event.pointerId);
    }
    drop.set(Math.max(0, event.clientY - finger.y));
    finger.trail.add(event.timeStamp, drop.value());
  });
  addEventListener("pointerup", (event) => end(event, true));
  addEventListener("pointercancel", (event) => end(event, false));
  dialog.addEventListener("touchmove", (event) => event.cancelable && finger && (finger.trail || event.touches[0].clientY > finger.y) && event.preventDefault(), { passive: false });
}
