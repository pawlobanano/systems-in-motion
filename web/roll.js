import { bounds } from "./events.js";

const RECENT = 80;
const RESTED = 60;
const SPAN = 5;
const LEAST = 1.2;
const USUAL = 23;
const LASTS = 1.04;
const GROWS = 0.74;
const SOFT = 4;
const NIL = 0.01;

const mean = (list) => list.reduce((sum, value) => sum + value, 0) / list.length;

export function track() {
  let trail = [];
  let shown = 0;
  const last = () => trail.at(-1).t;
  return {
    show: () => (shown = last()),
    fresh: () => last() - shown,
    add(t, place) {
      trail = [...trail.filter((point) => t - point.t <= RECENT), { t, place }];
    },
    speed(now) {
      if (now - last() > RESTED || last() - trail[0].t < SPAN) return 0;
      const [t, place] = [mean(trail.map((point) => point.t)), mean(trail.map((point) => point.place))];
      const spread = mean(trail.map((point) => (point.t - t) ** 2));
      return (1000 * mean(trail.map((point) => (point.t - t) * (point.place - place)))) / spread;
    },
  };
}

function roll(from, speed, end) {
  const lasts = (SOFT * (end - from)) / speed;
  let age = 0;
  return {
    step(dt) {
      age = Math.min(lasts, age + dt);
      return end - (end - from) * (1 - age / lasts) ** SOFT;
    },
    speed: () => speed * (1 - age / lasts) ** (SOFT - 1),
    moves: () => age < lasts,
  };
}

export function landing({ events }, from, goal) {
  const far = goal - from;
  const good = events.map(({ seen }) => seen).filter((stop) => (stop - from) / far >= 0.5 && (stop - from) / far <= 2);
  return good.sort((a, b) => Math.abs(a - goal) - Math.abs(b - goal))[0] ?? goal;
}

export function fling(from, speed, loop) {
  if (Math.abs(speed) < LEAST) return null;
  const lasts = LASTS * (Math.abs(speed) / USUAL) ** GROWS;
  const [first, last] = bounds(loop);
  const goal = Math.min(last, Math.max(first, landing(loop, from, from + (speed * lasts) / SOFT)));
  return Math.abs(goal - from) < NIL ? null : roll(from, speed, goal);
}
