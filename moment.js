import { at, share, within } from "./agenda.js";

const DOT = 0.4;
const FLY = 0.3;
const HOLD = 0.25;
const CROSS = 0.35;
const RETURN = 0.3;
const ENTER = 0.15;
const BLADE = 0.25;
const HATCH = 0.4;
const HALF = 0.5;
const CLEAR = 0.25;
const CLOSER = 0.25;
const AJAR = 25 / 55;
const MOVES = { opens: [[0.55, 0, 1]], again: [[0.3, AJAR, 1]], closes: [[0.3, AJAR, 0]], trial: [[0, 1, 0], [0.45, 0, AJAR]] };

const line = ({ copy, at: arrives }, t, requests) => requests.filter((other) => other.copy === copy && other.at < arrives && other.waited > 0).reduce((sum, { enter }) => sum + 1 - share(t, enter, enter + CLOSER), 0);

function thing(request, t, { model, requests }) {
  const { kind, copy, waited, at: arrives, enter, place, leave, got, gets, late, refused, full, called, limit, ended, good, trial, slot, cleared } = request;
  if (!within(t, arrives - model.walk, cleared)) return null;
  const base = { kind, copy, place, slot, waits: waited > 0, line: line(request, Math.min(enter, Math.max(arrives, t)), requests), trial: Boolean(trial) && within(t, enter, ended + FLY), late: within(t, late, enter + FLY) ? at(t - late) : null, left: t >= called ? 1 - share(Math.min(t, ended), called, limit) : null, over: t >= ended ? at(t - ended) : null };
  const told = refused + (full ? 0 : DOT / 2);
  const sign = good === false && t >= ended ? { mark: "fail", age: at(t - ended) } : t >= told ? { mark: "refused", full, age: at(t - told) } : null;
  if (t < arrives) return { ...base, leg: "walk", k: share(t, arrives - model.walk, arrives), face: "ask" };
  if (t < enter) return { ...base, leg: "outside", age: at(t - arrives), face: "ask" };
  if (t < leave) return { ...base, leg: "place", age: at(t - enter), face: "ask", sign };
  if (t < got) return { ...base, leg: "back", k: share(t, leave, got), face: gets, sign };
  return { ...base, leg: "buyer", age: at(t - got), face: gets, gone: 1 - share(cleared - t, 0, CLEAR) };
}

function dot({ kind, copy, place, called, refused, full, ended, good, trial, held, leave }, t) {
  if (kind !== "price") return null;
  if (full) return null;
  if (within(t, refused, refused + DOT)) return { copy, place, leg: "gap", k: share(t, refused, refused + DOT) };
  if (!within(t, called, good ? leave : ended + FLY)) return null;
  const out = trial || held ? [["hold", called, HOLD], ["cross", called + HOLD, CROSS]] : [["out", called, DOT]];
  const home = trial ? [["return", ended - RETURN, RETURN], ["wait", ended, leave - ENTER - ended], ["enter", leave - ENTER, ENTER]] : [["home", ended - DOT, DOT]];
  const [, last, lasts] = out.at(-1);
  const [leg, from, length] = [...out, ["rest", last + lasts], ...(good ? home : [])].findLast(([, from]) => at(t) >= at(from));
  return leg === "rest" ? { copy, place, leg, age: at(t - from), gone: t >= ended ? share(t, ended, ended + FLY) : 0 } : { copy, place, leg, k: share(t, from, from + length) };
}

const movesOf = ({ why, hurry }) => MOVES[why]?.map(([start, from, to]) => [Math.min(start, Math.max(0, hurry - to * BLADE)), from, to]);

function lift(turn, age) {
  const moves = movesOf(turn);
  if (!moves) return turn.state === "open" ? 1 : 0;
  const [start, from, to] = moves.findLast(([start]) => age >= start) ?? moves[0];
  return from + (to - from) * share(age, start, start + BLADE);
}

const shut = ([from, to], t) => (t >= to ? 1 - share(t, to, to + HATCH) : from > 0 ? share(t, from, from + HATCH) : 1);

function copy(run, id, t) {
  const { model, requests, turns } = run;
  const own = turns.filter((turn) => turn.copy === id && t >= turn.t);
  const now = own.at(-1);
  const age = at(t - now.t);
  const before = own.at(-2) ?? now;
  const places = Array.from({ length: model.places }, (_, place) => {
    const held = requests.find((request) => request.copy === id && request.place === place && within(t, request.enter, request.leave));
    return held ? { kind: held.kind, left: within(t, held.called, held.ended) ? 1 - share(t, held.called, held.limit) : null } : null;
  });
  return {
    id,
    state: now.state,
    says: age < (movesOf(now)?.[0][0] ?? 0) ? before.state : now.state,
    row: now.row,
    was: before.row,
    fell: now.fell ?? null,
    from: now.place,
    why: now.why,
    age,
    lift: lift(now, t - now.t),
    clock: now.until === null ? null : Math.max(0, (now.until - t) / model.pause),
    places,
    free: model.atOnce === Infinity ? null : model.atOnce - requests.filter((request) => request.copy === id && within(t, request.called, request.ended)).length,
  };
}

export function poseAt(run, t) {
  const { requests, silent, slow, copies } = run;
  return {
    silent: within(t, ...silent),
    slow: within(t, ...slow),
    light: 1 - shut(silent, t),
    hatch: 1 - Math.max(shut(silent, t), HALF * shut(slow, t)),
    copies: copies.map((id) => copy(run, id, t)),
    things: requests.map((request) => thing(request, t, run)).filter(Boolean),
    dots: requests.map((request) => dot(request, t)).filter(Boolean),
  };
}
