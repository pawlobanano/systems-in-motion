import { SLOP } from "./tap.js";

const LONG = 220;
const TAP = 480;

export function glimpse(box, { takes, show, hide }) {
  let finger = null;
  let timer = 0;
  let key = null;

  function open(button) {
    button.classList.add("glimpsed");
    show(button);
  }

  function shut(button) {
    button.classList.remove("glimpsed");
    hide();
  }

  function swallow(event) {
    event.preventDefault();
    event.stopPropagation();
  }

  function end(event) {
    if (event.pointerId !== finger?.id) return;
    clearTimeout(timer);
    const { shown, pulled, button, since } = finger;
    finger = null;
    if (!shown) return;
    if (!pulled) shut(button);
    if (event.type !== "pointerup" || (!pulled && event.timeStamp - since < TAP)) return;
    addEventListener("click", swallow, true);
    setTimeout(() => removeEventListener("click", swallow, true), 60);
  }

  function move(event) {
    if (event.pointerId !== finger?.id || finger.pulled) return;
    const [across, up] = [Math.abs(event.clientX - finger.x), finger.y - event.clientY];
    if (Math.hypot(across, up) < SLOP) return;
    if (!finger.shown) return end(event);
    if (finger.mouse || up <= across) return;
    finger.pulled = true;
    shut(finger.button);
  }

  box.addEventListener("pointerdown", (event) => {
    const button = event.target.closest("button");
    if (event.button || finger || !button || !takes(button)) return;
    finger = { id: event.pointerId, x: event.clientX, y: event.clientY, since: event.timeStamp, mouse: event.pointerType === "mouse", shown: false, pulled: false, button };
    timer = setTimeout(() => {
      finger.shown = true;
      open(button);
    }, LONG);
  });
  addEventListener("pointermove", move);
  addEventListener("pointerup", end, true);
  addEventListener("pointercancel", end, true);
  box.addEventListener("contextmenu", (event) => event.target.closest("button") && event.preventDefault());

  box.addEventListener("keydown", (event) => {
    if (event.key !== " " || !event.repeat || key || !takes(event.target)) return;
    key = event.target;
    open(key);
  });
  const lift = (event) => {
    if (!key || (event.type === "keyup" && event.key !== " ")) return;
    event.preventDefault();
    shut(key);
    key = null;
  };
  box.addEventListener("keyup", lift);
  box.addEventListener("focusout", lift);
}
