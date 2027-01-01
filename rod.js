import { element, fill } from "./dom.js";
import { icon } from "./icons.js";
import { calmed, landing, within } from "./pair.js";
import { track } from "./roll.js";
import { spring } from "./spring.js";

const STEP = 0.05;
const GIVE = 0.3;
const REST = 0.2;
const FAST = 2400;
const EDGE = 24;
const GRIP = 26;
const SEEN = 0.7;
const CLEAR = 0.9;

export function rod({ span, moved, picked, calm }) {
  const place = spring(0, { rest: REST, response: 0.42 });
  const press = spring(0, { rest: 0.005, response: 0.22 });
  const life = spring(0, { rest: 0.005, response: 0.2 });
  const grip = element("div", { className: "split-grip", role: "slider", tabIndex: 0, ariaValueMin: "0", ariaValueMax: "100" }, icon("sides"));
  const names = Object.fromEntries(["a", "b"].map((side) => [side, element("button", { type: "button", className: `split-name ${side}`, onclick: () => picked(side) })]));
  const line = element("div", { className: "split-line" });
  const row = element("div", { className: "split-row" }, names.a, grip, names.b);
  const node = element("div", { className: "split", hidden: true }, line, row);
  let finger = null;
  let words = null;
  let part = 0.5;
  let leaves = false;
  let rolls = false;
  let wide = null;

  const ends = () => span().ends;
  const at = (share) => ends()[0] + share * (ends()[1] - ends()[0]);

  const needs = (side, seen = SEEN) => GRIP * span().scale + seen * names[side].offsetWidth - EDGE;

  const share = (x) => (within(x, ends()) - ends()[0]) / (ends()[1] - ends()[0]);

  function tell() {
    const now = String(Math.round(part * 100));
    if (grip.ariaValueNow !== now) Object.assign(grip, { ariaValueNow: now, ariaValueText: words.value(now) });
  }

  function hold(event) {
    if (event.button || finger) return;
    finger = { id: event.pointerId, off: place.value() - event.clientX, track: track() };
    finger.track.add(event.timeStamp, event.clientX);
    event.currentTarget.setPointerCapture(event.pointerId);
    place.set(place.value());
    press.to(1);
    node.classList.add("held");
    moved();
  }

  function drag(event) {
    if (event.pointerId !== finger?.id) return;
    const goal = event.clientX + finger.off;
    const near = within(goal, ends());
    finger.track.add(event.timeStamp, event.clientX);
    place.set(near + (goal - near) * GIVE);
    moved();
  }

  function drop(event) {
    if (event.pointerId !== finger?.id) return;
    const speed = within(finger.track.speed(event.timeStamp), [-FAST, FAST]);
    finger = null;
    node.classList.remove("held");
    press.to(0);
    const goal = landing(place.value(), calm() ? 0 : speed, ends());
    part = share(goal);
    place.to(goal);
    if (!calm()) place.kick(calmed(speed, Math.abs(goal - place.value())));
    moved();
  }

  function release() {
    finger = null;
    node.classList.remove("held");
    press.set(0);
  }

  for (const zone of [grip, line]) {
    zone.addEventListener("pointerdown", hold);
    zone.addEventListener("pointermove", drag);
    zone.addEventListener("pointerup", drop);
    zone.addEventListener("pointercancel", drop);
  }
  const keys = { ArrowLeft: (now) => now - STEP, ArrowDown: (now) => now - STEP, ArrowRight: (now) => now + STEP, ArrowUp: (now) => now + STEP, Home: () => 0, End: () => 1 };

  function slide(key) {
    part = within(Math.round(keys[key](part) * 20) / 20, [0, 1]);
    if (calm()) place.set(at(part));
    else place.to(at(part));
    moved();
  }

  grip.addEventListener("keydown", (event) => {
    if (!keys[event.key]) return;
    event.preventDefault();
    event.stopPropagation();
    slide(event.key);
  });

  return {
    node,
    say(next, side) {
      words = next;
      wide = null;
      grip.ariaLabel = words.slider;
      for (const key of ["a", "b"]) {
        fill(names[key], element("span", { textContent: words[key] }));
        names[key].title = names[key].ariaLabel = words.pick[key];
        names[key].ariaPressed = String(key === side);
      }
    },
    enter(goal) {
      release();
      leaves = false;
      const hidden = node.hidden;
      node.hidden = false;
      part = share(within(goal, [ends()[0] + needs("a", CLEAR), ends()[1] - needs("b", CLEAR)]));
      if (hidden) {
        life.set(calm() ? 0 : 1);
        place.set(calm() ? at(part) : span().right + 40);
      }
      rolls = !calm();
      place.to(at(part), { response: 0.62 });
      life.to(1);
      moved();
    },
    held: () => Boolean(finger),
    slide,
    focus: () => grip.focus({ preventScroll: true }),
    leave() {
      const led = grip === document.activeElement;
      leaves = true;
      release();
      if (calm()) life.to(0);
      else place.to(span().right + names.a.offsetWidth + 40, { response: 0.45 });
      moved();
      return led;
    },
    fit() {
      if (!finger && !leaves) rolls ? place.to(at(part), { response: 0.62 }) : place.set(at(part));
      moved();
    },
    step(dt) {
      const moving = [place.step(dt), press.step(dt), life.step(dt)].some(Boolean);
      const x = place.value();
      const { y, foot, hangs, scale } = span();
      line.style.transform = `translateX(${x.toFixed(2)}px)`;
      row.style.transform = `translate(${x.toFixed(2)}px, ${y.toFixed(2)}px)`;
      const [from, to] = ends();
      if (!wide && names.a.offsetWidth) wide = { a: needs("a"), b: needs("b") };
      names.a.classList.toggle("gone", x - from < wide?.a);
      names.b.classList.toggle("gone", to - x < wide?.b);
      node.style.opacity = life.value().toFixed(3);
      if (finger) part = share(x);
      rolls = moving;
      if (!leaves && !moving) tell();
      return { x, y, foot, hangs, scale, press: press.value(), life: life.value(), moving, gone: leaves && !moving };
    },
  };
}
