import { layer as entry } from "./back.js";
import { buzz } from "./buzz.js";
import { dial } from "./dial.js";
import { element } from "./dom.js";
import { takesSpace, wayBack } from "./focus.js";
import { FORCE } from "./force.js";
import { ghost } from "./ghost.js";
import { liquid } from "./liquid.js";
import { SLOP } from "./tap.js";
import { OUTER, INNER, angleOf, aim, middle, walk } from "./aim.js";

const TAP = 250;
const VEIL = 14;
const NEAR = 24;
const FAR = 90;
const KEY = "q";
const MOTION = matchMedia("(prefers-reduced-motion: no-preference)");

export function preview(menu, lens) {
  const face = dial({ ...menu, items: menu.items.map(({ segment, ...item }) => item) });
  const { n, deep } = face;
  const flow = liquid({ ...FORCE, blur: VEIL });
  const pane = lens.pane();
  const node = element("div", { className: "wheel demo", ariaHidden: "true" }, pane.canvas, face.node);
  const reach = INNER + 16;
  const spot = (i) => ({ x: reach * Math.cos(angleOf(i, n)), y: reach * Math.sin(angleOf(i, n)) });
  function place() {
    const { left, top, width, height } = node.getBoundingClientRect();
    pane.show(flow.state, { x: left + width / 2, y: top + height / 2, scale: 1, n, deep }, flow.step);
  }
  return {
    node,
    count: n,
    spot,
    place,
    show() {
      flow.open({ n, deep, still: true, gentle: !MOTION.matches });
      place();
    },
    hide: pane.hide,
    awake: lens.awake,
    pick(i) {
      const { x, y } = i < 0 ? { x: 0, y: 0 } : spot(i);
      face.turn(x, y, i >= 0);
      face.mark(i, menu.hint.hold);
      flow.aim(i, x, y);
      lens.ask();
    },
  };
}

export function wheel(stage, read, blocked, lens) {
  const pane = lens.pane();
  const flow = liquid(FORCE);
  const ring = element("div", { className: "wheel" });
  const layer = element("div", { className: "wheel-layer", hidden: true }, ring);
  document.body.append(layer);
  let menu = { items: [] };
  let face = null;
  let centre = null;
  let place = null;
  let chosen = -1;
  let holding = null;
  let opened = 0;
  let finger = null;
  let from = null;
  let pressed = false;
  let back = null;
  let forget = null;
  let pointer = { x: innerWidth / 2, y: innerHeight / 2 };

  function show(i) {
    chosen = i;
    face.mark(i, holding ? menu.hint.hold : menu.hint.click);
  }

  function aimAt(x, y) {
    if (!centre) return;
    const dx = (x - centre.x) / place.scale;
    const dy = (y - centre.y) / place.scale;
    const i = aim(Math.hypot(dx, dy), Math.atan2(dy, dx), face.n, face.deep, Boolean(holding));
    face.turn(dx, dy, i >= 0);
    flow.aim(i, dx, dy);
    lens.ask();
    if (i !== chosen) show(i);
  }

  function steer(event) {
    const { key } = event;
    const run = key === "Enter" || key === " ";
    const i = walk(key, chosen, face.n, face.deep);
    if (!run && i === null) return;
    event.preventDefault();
    if (!run) {
      const { r, a } = middle(i, face.n, face.deep);
      aimAt(centre.x + r * place.scale * Math.cos(a), centre.y + r * place.scale * Math.sin(a));
    } else if (chosen >= 0 && !event.repeat) close(true);
  }

  function step(dt) {
    const moving = flow.step(dt);
    if (flow.gone()) clear();
    else face.fade(flow.state.words);
    return moving;
  }

  function clear() {
    pane.hide();
    layer.hidden = true;
    place = null;
  }

  function open(x, y, how, start = { x, y }) {
    if (blocked() || lens.lost()) return;
    menu = read();
    layer.hidden = false;
    const old = place;
    const scale = ring.offsetWidth / (2 * OUTER);
    face = dial(menu, scale);
    const { n, deep } = face;
    ring.replaceChildren(pane.canvas, face.node);
    const { left, top, right, bottom } = face.box;
    centre = { x: Math.min(Math.max(x, left * scale + 16), innerWidth - right * scale - 16), y: Math.min(Math.max(y, top * scale + 16), innerHeight - bottom * scale - 16) };
    ring.style.left = `${centre.x}px`;
    ring.style.top = `${centre.y}px`;
    layer.classList.add("open");
    place = { ...centre, scale, n, deep };
    const moved = old && { x: (old.x - centre.x) / scale, y: (old.y - centre.y) / scale };
    const near = moved && Math.hypot(moved.x, moved.y) * scale <= NEAR;
    flow.open({ n, deep, gentle: !MOTION.matches, touch: how === "touch", lit: how !== "key" }, { x: (start.x - centre.x) / scale, y: (start.y - centre.y) / scale }, near ? moved : null);
    face.fade(flow.state.words);
    pane.show(flow.state, place, step);
    holding = how;
    pressed = false;
    if (how === "key" || (!how && takesSpace(document.activeElement))) {
      back = wayBack();
      face.node.tabIndex = -1;
      face.node.focus({ preventScroll: true });
    }
    opened = performance.now();
    chosen = -2;
    aimAt(centre.x, centre.y);
    if (!how) stay();
  }

  function close(run) {
    if (!centre) return;
    const item = run ? face.items[chosen] : null;
    layer.classList.remove("open");
    centre = null;
    holding = null;
    forget?.();
    forget = null;
    flow.close(item ? chosen : -1);
    back?.();
    back = null;
    item?.run();
    if (place) pane.show(flow.state, place, step);
  }

  const stay = () => (forget ??= entry(() => close(false)));

  function free() {
    holding = null;
    stay();
    show(-1);
  }

  function release() {
    if (chosen >= 0 || performance.now() - opened >= TAP) close(true);
    else free();
  }

  function lift(event) {
    if (chosen < 0) return free();
    guard.arm(event.timeStamp);
    close(true);
  }

  function press(event) {
    if (blocked() || lens.lost()) return false;
    open(event.clientX, event.clientY, "touch");
    finger = event.pointerId;
    from = { x: event.clientX, y: event.clientY };
    layer.setPointerCapture(finger);
    buzz("open", event);
    return true;
  }

  const mine = (event) => holding === "touch" && event.pointerId === finger;

  stage.addEventListener(
    "pointerdown",
    (event) => {
      if (event.button !== 2) return;
      event.preventDefault();
      event.stopPropagation();
      open(event.clientX, event.clientY, "mouse");
    },
    true,
  );
  stage.addEventListener("contextmenu", (event) => event.preventDefault());
  layer.addEventListener("contextmenu", (event) => event.preventDefault());
  layer.addEventListener("pointermove", (event) => {
    if (holding === "touch") {
      if (!mine(event) || (from && Math.hypot(event.clientX - from.x, event.clientY - from.y) <= SLOP)) return;
      from = null;
    }
    const was = chosen;
    aimAt(event.clientX, event.clientY);
    if (chosen !== was && chosen >= 0) buzz("tick", event);
  });
  layer.addEventListener("pointerdown", (event) => {
    pressed = event.button === 0;
    if (!holding && event.button === 2) close(false);
  });
  layer.addEventListener("pointerup", (event) => {
    if (holding === "touch") mine(event) && lift(event);
    else if (holding === "mouse" && event.button === 2) release();
    else if (centre && !holding && pressed && event.button === 0) {
      aimAt(event.clientX, event.clientY);
      guard.arm(event.timeStamp);
      close(true);
    }
  });
  layer.addEventListener("pointercancel", (event) => mine(event) && free());
  const guard = ghost(window, { press: true });
  window.addEventListener("pointermove", (event) => (pointer = { x: event.clientX, y: event.clientY }), { passive: true });
  window.addEventListener(
    "keydown",
    (event) => {
      if (blocked()) return;
      const trigger = event.key.toLowerCase() === KEY && !event.metaKey && !event.ctrlKey && !event.altKey && !event.target.matches?.("input");
      if (centre) {
        event.stopImmediatePropagation();
        if (event.key === "Escape") event.preventDefault();
        if (["Escape", "Tab"].includes(event.key) || (trigger && !holding)) close(false);
        else if (!event.metaKey && !event.ctrlKey && !event.altKey) steer(event);
        return;
      }
      if (trigger && !event.repeat) open(pointer.x, pointer.y, "key");
    },
    true,
  );
  window.addEventListener("keyup", (event) => {
    if (holding === "key" && event.key.toLowerCase() === KEY) release();
  });
  window.addEventListener("blur", () => close(false));

  function button(x, y, spot) {
    const far = Math.hypot(spot.x - x, spot.y - y);
    const part = far ? Math.min(FAR / far, 1) : 0;
    open(x, y, null, { x: x + (spot.x - x) * part, y: y + (spot.y - y) * part });
  }

  function stop() {
    close(false);
    if (place) clear();
  }

  return { open: button, hold: (x, y) => open(x, y, "mouse"), press, close: stop, opened: () => Boolean(centre) };
}
