import { at, share, within } from "./agenda.js";

const HOP = 0.25;

export const ALONE = { waits: false, line: 0, late: null, same: null, hung: null, fill: null };

export const legs = ({ asked, at: arrives, enter, ends, home, waited }) => [
  ["down", asked, arrives],
  ["row", arrives, enter],
  ["bay", enter, ends, { hops: waited > 0 }],
  ["up", ends, home],
];

export function legAt(list, t, moves) {
  const [leg, from, to, more] = list.findLast(([, from, to]) => within(t, from, to)) ?? [];
  return leg && { leg, k: moves.has(leg) ? share(t, from, to) : null, age: at(t - from), ...more };
}

const line = (turn, t, queries) => queries.filter((other) => other.turn < turn && other.waited > 0 && t >= other.at).reduce((sum, { enter }) => sum + 1 - share(t, enter, enter + HOP), 0);

export const stay = ({ kind, at: arrives, enter, ends, place, waited, turn, late, useless, hangs, home }, t, { model, queries }, full = model.query) => ({
  place,
  waits: waited > 0,
  line: line(turn, Math.min(enter, Math.max(arrives, t)), queries),
  late: within(t, late, enter + HOP) ? at(t - late) : null,
  same: within(t, useless, home) ? at(t - useless) : null,
  hung: hangs && within(t, enter + model.query, home) ? at(t - enter - model.query) : null,
  fill: kind !== "list" ? null : hangs ? 0 : share(Math.min(t, ends), enter + (waited > 0 ? HOP : 0), enter + full),
});
