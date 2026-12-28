import { SLOP } from "./tap.js";

const THUMB = 16;

export function valueAt(x, { left, width }, min, max) {
  const part = (x - left - THUMB / 2) / (width - THUMB);
  return Math.round(min + Math.min(Math.max(part, 0), 1) * (max - min));
}

export function slide(input) {
  let finger = null;
  const follow = (event) => {
    const value = String(valueAt(event.clientX, input.getBoundingClientRect(), Number(input.min), Number(input.max)));
    if (value === input.value) return;
    input.value = value;
    input.dispatchEvent(new Event("input"));
  };
  const drop = () => (finger = null);
  input.addEventListener("pointerdown", (event) => (finger = event.pointerType === "mouse" ? null : { x: event.clientX, y: event.clientY, on: false }));
  input.addEventListener("pointermove", (event) => {
    if (!finger) return;
    const [across, along] = [Math.abs(event.clientX - finger.x), Math.abs(event.clientY - finger.y)];
    if (!finger.on && Math.hypot(across, along) < SLOP) return;
    if (!finger.on && along >= across) return drop();
    finger.on = true;
    follow(event);
  });
  input.addEventListener("pointerup", (event) => {
    if (finger) follow(event);
    drop();
  });
  input.addEventListener("pointercancel", drop);
  input.addEventListener("input", (event) => event.isTrusted && drop());
}
