import { rail } from "./follow.js";
import { trips } from "./trips.js";

const MOST = 3;
const APART = 40;
const LEAST = 25;
const NIL = 0.05;
const MARKS = [[0, 0, 0], [9, 0, 0], [0, 9, 0], [0, 0, 9]];

const far = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1]);

function idle({ parts }, t) {
  const waits = parts.filter(({ stay }) => !stay).map(({ from, to }) => Math.max(0, from - t, t - to));
  return waits.length ? Math.min(...waits) : 0;
}

export function onscreen(things, { place, span, room }) {
  const survey = trips(things);
  let table = null;
  let view = "";
  let rails = new Map();

  function parts(trip) {
    const now = MARKS.map(place).join();
    if (now !== view) rails = new Map();
    view = now;
    if (!rails.has(trip)) rails.set(trip, rail(trip, place));
    return rails.get(trip);
  }

  const at = (n, t) => table.findLast((trip) => trip.n === n && t >= trip.from - NIL && t <= trip.end + NIL);

  return {
    length: things.length,
    number: things.number,
    parts,
    at,
    ready: (budget) => Boolean((table ??= survey(budget))),
    passes: (n) => table.filter((trip) => trip.n === n),
    seen(t, own, held) {
      const { left, top, right, bottom } = room();
      const inside = ({ n, spot: [x, y] }) => n === held || (x > left && x < right && y > top && y < bottom);
      const found = things.at(t).flatMap(({ n, count, kind, form, size, at: world }) => {
        const trip = at(n, t);
        return trip ? [{ n, count, kind, form, trip, spot: place(world), wide: Math.max(LEAST, span(world, size)), rank: n === own ? -1 : idle(trip, t) }] : [];
      });
      return found
        .filter(inside)
        .sort((a, b) => a.rank - b.rank || b.n - a.n)
        .reduce((kept, thing) => (kept.length < MOST && kept.every(({ spot }) => far(spot, thing.spot) >= APART) ? [...kept, thing] : kept), []);
    },
  };
}
