import { buzz } from "./buzz.js";
import { float } from "./float.js";
import { ghost } from "./ghost.js";
import { latch } from "./latch.js";
import { pad } from "./pad.js";
import { free, lands, stretched } from "./push.js";
import { track } from "./roll.js";
import { SLOP } from "./tap.js";

const NOD = 44;
const SOFT = { response: 0.5 };

export function pager({ box, next, able, beside, claim, open, share, shut, turn }) {
  const guard = ghost(window);
  let finger = null;
  let page = null;
  let turning = false;
  let first = 0;
  let nodded = false;

  const strip = float((offset) => {
    const stride = page?.stride ?? 0;
    for (const node of box.children) node.style.transform = page ? `translate3d(${offset}px, 0, 0)` : "";
    for (const node of next.children) node.style.transform = `translate3d(${offset + (page?.way ?? 1) * stride}px, 0, 0)`;
    if (page?.place && !page.nods) share(Math.min(1, Math.abs(offset) / stride));
  });

  function leave(done) {
    if (!page) return;
    const { place, nods } = page;
    page = null;
    next.hidden = true;
    box.classList.remove("turning");
    strip.set(0);
    if (place && !nods) shut(done);
  }

  function begin(way, nods) {
    const place = beside(way);
    first ||= way;
    page = { way, place, nods, stride: box.clientWidth };
    box.classList.add("turning");
    next.hidden = !place;
    if (place) open(place, nods);
  }

  function move(to) {
    const way = to < 0 ? 1 : -1;
    if (page && page.way !== way) leave(false);
    if (!page && to) begin(way);
    const { clientWidth } = box;
    strip.set(!page || page.place ? Math.max(-clientWidth, Math.min(clientWidth, to)) : stretched(to, clientWidth / 3));
  }

  const chosen = () => (page?.place && lands(strip.value(), 0, page.stride) ? page.way : 0);

  function drop(speed) {
    if (!page) return;
    const { place, way, stride } = page;
    const flick = way === first ? speed : 0;
    page.lands = Boolean(place) && lands(strip.value(), flick, stride);
    if (!page.lands) return strip.to(0, { speed: place ? speed : 0 }, () => leave(false));
    strip.to(-way * stride, { speed }, land);
  }

  function land() {
    turning = true;
    turn(page.place);
  }

  function hurry() {
    finger.waits = page.way;
    strip.set(-page.way * page.stride);
    land();
  }

  function resume(held) {
    if (finger !== held) return;
    const { waits, last, speed } = held;
    finger = null;
    if (!able()) return;
    first = waits;
    begin(waits);
    if (speed === undefined) return void (finger = Object.assign(held, { waits: 0, x: last, line: latch(0) }));
    strip.set(-waits);
    drop(speed);
  }

  function take(event) {
    finger.on = true;
    first = page?.way ?? 0;
    finger.x = event.clientX - strip.value();
    finger.trail = track();
    finger.trail.add(event.timeStamp, event.clientX);
    strip.set(strip.value());
    finger.line = latch(0, chosen());
    box.setPointerCapture(event.pointerId);
    claim();
  }

  function end(event, lifts) {
    if (finger?.id !== event.pointerId) return;
    const { on, trail, waits } = finger;
    const speed = on && lifts ? trail.speed(event.timeStamp) : 0;
    if (on) guard.arm(event.timeStamp);
    if (waits) return void (finger.speed = speed);
    finger = null;
    if (on) drop(speed);
  }

  box.addEventListener("pointerdown", (event) => {
    if (page?.nods) leave(false);
    if (finger || turning || event.pointerType === "mouse" || !event.isPrimary || !able()) return;
    if (!page && !free(event.clientX, innerWidth)) return;
    finger = { id: event.pointerId, x: event.clientX, y: event.clientY, from: event.clientX, on: false };
    finger.lands = page?.lands;
    if (page) take(event);
  });
  addEventListener("pointermove", (event) => {
    if (finger?.id !== event.pointerId) return;
    if (!finger.on) {
      const [across, along] = [Math.abs(event.clientX - finger.x), Math.abs(event.clientY - finger.y)];
      if (Math.hypot(across, along) < SLOP) return;
      if (across <= along || !able()) return void (finger = null);
      take(event);
    }
    finger.trail.add(event.timeStamp, event.clientX);
    finger.last = event.clientX;
    if (finger.waits) return;
    const by = event.clientX - finger.from;
    if (finger.lands && Math.abs(by) >= SLOP) {
      finger.lands = false;
      if (by * page.way < 0) return hurry();
    }
    move(event.clientX - finger.x);
    buzz(finger.line(chosen(), strip.value()), event);
  });
  const still = pad(box, {
    able: () => !finger && !turning && able(),
    start() {
      claim();
      first = page?.way ?? 0;
      return strip.value();
    },
    push: move,
    drop,
  });
  addEventListener("pointerup", (event) => end(event, true));
  addEventListener("pointercancel", (event) => end(event, false));

  return {
    end(done) {
      const held = done && finger?.waits ? finger : null;
      finger = held;
      still();
      turning = false;
      leave(done);
      if (held) requestAnimationFrame(() => resume(held));
    },
    place: () => (page?.nods ? null : page?.place),
    nod() {
      if (nodded || page || finger || !able() || !beside(1)) return;
      nodded = true;
      begin(1, true);
      strip.to(-NOD, SOFT, () => strip.to(0, SOFT, () => leave(false)));
    },
  };
}
