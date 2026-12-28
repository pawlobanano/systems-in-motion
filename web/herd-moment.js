import { at, share, within } from "./agenda.js";
import { ALONE, legAt, legs, stay } from "./legs.js";

export const CROSS = 0.8;
const TURN = 0.25;
const CLEAR = 0.25;
const DARK = 0.4;
const LONGEST = 7;
const MOVES = new Set(["walk", "down", "up", "back"]);

const find = (list, t) => legAt(list, t, MOVES);

const answer = (face, from, name, t) => ({ face: t >= from ? face : "ask", turn: share(t, from, from + TURN), name });

function sheet(request, t, run) {
  const { n, how, at: arrives, waits, asks, spot, left, got, slot, cleared } = request;
  const { model, shelf, queries } = run;
  if (!within(t, arrives - model.walk, cleared)) return null;
  const own = queries.filter(({ kind, of }) => kind === "list" && of === n);
  const now = own.findLast(({ asked }) => t >= asked);
  const last = own.at(-1);
  const good = own.length && how === "own";
  const { name } = good ? last : shelf.findLast((list) => list.t <= left);
  const found = find([["walk", arrives - model.walk, arrives], ["ledge", waits, asks ?? left], ...own.flatMap(legs), ["back", left, got], ["rail", got, cleared]], t);
  return {
    key: `list ${n}`,
    kind: "list",
    spot,
    slot,
    ...found,
    ...(now ? stay(now, t, run) : ALONE),
    ...answer(how === "old" ? "old" : "fresh", good ? last.ends : left, name, t),
    gone: 1 - share(cleared - t, 0, CLEAR),
  };
}

function refresh(one, i, t, run) {
  const found = find(legs(one), t);
  return found && { key: `refresh ${i}`, kind: "list", ...found, ...stay(one, t, run), ...answer("fresh", one.ends, one.name, t), gone: 0 };
}

function short(request, t, run) {
  const { kind, n, name, how, at: arrives, lost, left, got, slot, cleared } = request;
  const { model, queries } = run;
  if (!within(t, lost ?? (how === "kept" ? 0 : arrives - model.walk), cleared)) return null;
  const own = queries.find(({ of }) => of === n);
  const found = find([["rest", lost, arrives - model.walk], ["walk", arrives - model.walk, arrives], ...(own ? legs(own) : []), ["back", left, got], ["rail", got, cleared]], t);
  return {
    key: kind === "own" ? `own ${name}` : `order ${n}`,
    kind,
    slot,
    ...found,
    ...(own ? stay(own, t, run) : ALONE),
    ...(t < lost + TURN ? { face: "done", turn: 1 - share(t, lost, lost + TURN), name } : answer("done", left, name, t)),
    gone: kind === "order" ? 1 - share(cleared - t, 0, CLEAR) : 0,
  };
}

function shelfAt({ shelf, model }, t) {
  const now = shelf.findLast((list) => list.t <= t);
  const i = shelf.findLastIndex((list, i) => list.t <= t && (list.state !== shelf[i - 1]?.state || list.name !== shelf[i - 1]?.name));
  const { state, name, until } = now;
  return {
    state,
    name: name ?? null,
    was: shelf[i - 1] ?? null,
    age: at(t - shelf[i].t),
    left: state === "empty" ? 0 : at(until - t),
    life: state === "fresh" ? share(until - t, 0, model.life) : 0,
    long: model.life + model.old,
    spare: model.old ? (state === "fresh" ? 1 : state === "old" ? share(until - t, 0, model.old) : 0) : null,
  };
}

export function poseAt(run, t) {
  const { model, requests, queries, breaks } = run;
  const lost = breaks.findLast((one) => t >= one.t);
  const grown = (wait) => (share(t, lost.t, lost.t + TURN) * wait) / LONGEST;
  return {
    stuck: queries.some(({ hangs, enter, ends }) => hangs && within(t, enter + model.query, ends)),
    away: lost ? share(t, lost.t, lost.t + DARK) - share(t, lost.back, lost.back + DARK) : 0,
    shelf: shelfAt(run, t),
    stops: queries.filter(({ failed, ends }) => failed && within(t, ends, ends + CROSS)).map(({ place, ends }) => ({ place, age: at(t - ends) })),
    places: Array.from({ length: model.places }, (_, place) => queries.find((one) => one.place === place && within(t, one.enter, one.ends))?.kind ?? null),
    waits: lost ? requests.filter((request) => request.lost === lost.t).map(({ wait }) => ({ wait: grown(wait), left: grown(Math.max(0, lost.t + wait - t)) })) : [],
    things: [...requests.map((request) => (request.kind === "list" ? sheet : short)(request, t, run)), ...queries.filter(({ kind, of }) => kind === "list" && of === null).map((one, i) => refresh(one, i, t, run))].filter(Boolean),
  };
}
