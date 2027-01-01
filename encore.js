import { element, fill } from "./dom.js";
import { icon } from "./icons.js";
import { SLOP, slides, tap } from "./tap.js";

const SHARP = 1000;
const LEAVES = 300;
const LEAST = 140;
const ROOMY = 200;

const low = ({ top, bottom }) => bottom - top < LEAST;

export function encore({ stage, words, clearing, allow, act, zoom, take }) {
  const circle = element("button", { type: "button", tabIndex: -1, onclick: () => up && !given && act() });
  const layer = element("div", { className: "encore", ariaHidden: "true", hidden: true }, circle);
  const fingers = new Map();
  const lift = ({ pointerId }) => fingers.delete(pointerId);
  let up = false;
  let hushed = false;
  let given = false;
  let comes = 0;
  let goes = 0;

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
    if (low(free) || stage.contains(document.activeElement) || !allow()) return;
    clearTimeout(goes);
    draw();
    place(free);
    layer.hidden = false;
    void layer.offsetWidth;
    layer.classList.add("on");
    up = true;
  }

  function leave() {
    clearTimeout(comes);
    if (!up) return;
    up = false;
    layer.classList.remove("on");
    goes = setTimeout(() => (layer.hidden = true), LEAVES);
  }

  function fit() {
    if (!up) return;
    const free = clearing();
    if (low(free)) leave();
    else place(free);
  }

  function give(event) {
    fingers.delete(event.pointerId);
    given = true;
    take(event);
  }

  function press(event) {
    given = false;
    if (slides(event)) return give(event);
    circle.setPointerCapture(event.pointerId);
    fingers.set(event.pointerId, event);
    if (fingers.size > 1) for (const finger of fingers.values()) give(finger);
  }

  function drag({ pointerId, pointerType, isPrimary, buttons, clientX, clientY }) {
    if (!buttons) fingers.delete(pointerId);
    const finger = fingers.get(pointerId);
    if (!finger || Math.hypot(clientX - finger.clientX, clientY - finger.clientY) <= SLOP) return;
    const { type, button } = finger;
    give({ type, bubbles: true, cancelable: true, button, buttons, pointerId, pointerType, isPrimary, clientX, clientY });
  }

  stage.append(layer);
  stage.addEventListener(
    "pointerdown",
    ({ target }) => {
      if (!layer.contains(target)) hushed = up;
    },
    true,
  );
  tap(stage, () => true, leave, () => {});
  stage.addEventListener("focusin", leave);
  for (const [type, run] of Object.entries({ pointerdown: press, pointermove: drag, pointerup: lift, pointercancel: lift })) circle.addEventListener(type, run);
  for (const type of ["pointerdown", "pointerup", "click", "dblclick"]) circle.addEventListener(type, (event) => event.stopPropagation());
  circle.addEventListener("mousedown", (event) => event.preventDefault());
  circle.addEventListener("wheel", zoom, { passive: false });

  return {
    up: () => up,
    hushed: () => hushed,
    leave,
    fit,
    soon() {
      clearTimeout(comes);
      comes = setTimeout(come, SHARP);
    },
    draw: () => up && draw(),
  };
}
