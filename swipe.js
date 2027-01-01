import { landing } from "./roll.js";
import { inside } from "./ruler.js";
import { spring } from "./spring.js";

const NOTCH = 120;
const PRECISE = 3;
const APART = 100;
const AXIS = 120;
const SEEN = 6;
const [SHORT, LONG] = [0.008, 0.04];
const TOP = 0.7;
const LAG = 0.024;
const CALM = 0.1;
const TAIL = 1;
const COAST = 0.2;
const FIRM = 2;
const NIL = 2e-4;

export function fading() {
  let sizes = [];
  let falls = false;
  return {
    clear: () => (sizes = []),
    next(size) {
      sizes = [...sizes, size].slice(-SEEN);
      falls = sizes.length === SEEN && (falls || sizes[0] > size) && sizes.every((next, i) => !i || next <= sizes[i - 1]);
      return falls;
    },
  };
}

export function fingers(hand, wide) {
  let [was, across, along] = [-Infinity, 0, 0];
  const fades = fading();

  return (event) => {
    if (event.ctrlKey) return;
    event.preventDefault();
    const { deltaMode, deltaX: x, deltaY: y, timeStamp: t } = event;
    const gap = t - was;
    const ticks = Math.abs(event.wheelDeltaX || event.wheelDeltaY);
    was = t;
    if (gap > APART) {
      fades.clear();
      across = along = 0;
    }
    if (deltaMode || (ticks % NOTCH === 0 && Math.abs(ticks - PRECISE * Math.abs(x || y)) > PRECISE)) return hand.step(Math.sign(x || y));
    const fade = Math.exp(-gap / AXIS);
    across = across * fade + Math.abs(x);
    along = along * fade + Math.abs(y);
    const glides = event.momentum ?? fades.next(Math.hypot(x, y));
    if (across > along) hand.scroll(-x / wide(), Math.min(LONG, Math.max(SHORT, gap / 1000)), glides);
  };
}

export function swipe(loop) {
  const { track } = loop;
  let left = 0;
  let still = 0;
  let speed = 0;
  let raw = 0;
  let glides = false;
  let land = null;

  function settle(from) {
    const goal = track.at(landing(loop, track.time(from), track.time(inside(from + speed * COAST))));
    const far = goal - from;
    if (far * speed <= 0) return;
    left = 0;
    land = spring(from, { rest: NIL });
    land.kick(speed);
    land.to(goal, { response: (2 * Math.PI * far) / speed / FIRM });
  }

  function next(dt, from) {
    if (land) {
      if (!land.step(dt)) glides = false;
      return land.value();
    }
    const part = left * (1 - Math.exp(-dt / LAG));
    left = Math.abs(left - part) < NIL ? 0 : left - part;
    return inside(from + part);
  }

  return {
    push(by, dt, inertia) {
      if (inertia && land) return;
      if (!inertia) land = null;
      still = 0;
      glides = inertia;
      raw = by / dt;
      left += by / (1 + Math.abs(raw) / TOP);
    },
    step(dt, time) {
      still += dt;
      const from = track.at(time);
      const to = next(dt, from);
      speed = dt ? (to - from) / dt : speed;
      if (glides && !land && Math.abs(raw) < TAIL) settle(to);
      return track.time(to);
    },
    speed: () => speed * loop.length,
    moves: () => still < CALM || left !== 0 || Boolean(land && glides),
  };
}
