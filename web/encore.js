import { element, fill } from "./dom.js";
import { icon } from "./icons.js";
import { SLOP, slides } from "./tap.js";

const SHARP = 1000;
const LEAVES = 300;
const LEAST = 140;
const ROOMY = 200;

export function encore({ stage, words, clearing, allow, act, zoom, take, watch }) {
  const circle = element("button", { type: "button", tabIndex: -1, onclick: () => up && act() });
  const layer = element("div", { className: "encore", ariaHidden: "true", hidden: true }, circle);
  let up = false;
  let hushed = false;
  let finger = null;
  let comes = 0;
  let goes = 0;
  let quit = null;

  function place({ left, top, right, bottom }) {
    const sizes = { x: left + right, y: top + bottom, wide: right - left, high: bottom - top };
    for (const [name, size] of Object.entries(sizes)) layer.style.setProperty(`--${name}`, `${Math.round(size / 2)}px`);
    layer.classList.toggle("small", bottom - top < ROOMY);
  }

  function draw() {
    fill(circle, icon("replay"), element("span", { textContent: words().again }));
  }

  function come() {
    const free = clearing();
    if (free.bottom - free.top < LEAST || stage.contains(document.activeElement) || !allow()) return;
    clearTimeout(goes);
    draw();
    place(free);
    layer.hidden = false;
    void layer.offsetWidth;
    layer.classList.add("on");
    quit = watch(leave);
    up = true;
  }

  function leave() {
    clearTimeout(comes);
    if (!up) return;
    up = false;
    quit();
    layer.classList.remove("on");
    goes = setTimeout(() => (layer.hidden = true), LEAVES);
  }

  function press(event) {
    if (slides(event)) return take(event);
    const { pointerId, clientX, clientY, button, buttons } = event;
    finger = { pointerId, clientX, clientY, hand: { button, buttons } };
  }

  function drag({ pointerId, pointerType, isPrimary, buttons, clientX, clientY }) {
    if (!buttons) finger = null;
    if (finger?.pointerId !== pointerId || Math.hypot(clientX - finger.clientX, clientY - finger.clientY) <= SLOP) return;
    const { hand } = finger;
    finger = null;
    take({ type: "pointerdown", bubbles: true, cancelable: true, ...hand, pointerId, pointerType, isPrimary, clientX, clientY });
  }

  stage.append(layer);
  stage.addEventListener(
    "pointerdown",
    ({ target }) => {
      if (layer.contains(target)) return;
      hushed = up;
      leave();
    },
    true,
  );
  stage.addEventListener("wheel", leave, { capture: true, passive: true });
  stage.addEventListener("focusin", leave);
  for (const [type, run] of Object.entries({ pointerdown: press, pointermove: drag, pointerup: () => (finger = null) })) circle.addEventListener(type, run);
  for (const type of ["pointerdown", "pointerup", "click", "dblclick"]) circle.addEventListener(type, (event) => event.stopPropagation());
  circle.addEventListener("mousedown", (event) => event.preventDefault());
  circle.addEventListener("wheel", zoom, { passive: false });

  return {
    up: () => up,
    hushed: () => hushed,
    leave,
    soon() {
      clearTimeout(comes);
      comes = setTimeout(come, SHARP);
    },
    draw: () => up && draw(),
  };
}
