import { at, share, within } from "./agenda.js";
import { GOOD } from "./barrier.js";
import { ALONE, legAt, legs, stay } from "./legs.js";

export const LIFT = 0.3;
const BEFORE = -100;
const TURN = 0.25;
const CLEAR = 0.25;
const STAYS = 0.5;
const FAILS = 0.6;
const MOVES = new Set(["walk", "on", "past", "down", "up", "back", "home", "off", "way"]);
const LISTS = ["messages", "shelf", "arms", "requests", "queries"];
const TONGUES = ["EN", "PL"];

const answer = (face, from, name, t) => (t >= from ? { face, turn: share(t, from, from + TURN), name } : { face: "ask", turn: 0, name });
const versions = ({ key }) => (key === "language" ? TONGUES : ["all"]);
const minutes = (changes, t) => `12:0${changes.filter((moment) => moment <= t).length}`;

export function present(run, t) {
  const { half } = run;
  if (!half) return { ...run, group: run.groups[0] };
  const round = Number(t >= half);
  return { ...run, group: run.groups[round], ...Object.fromEntries(LISTS.map((name) => [name, run[name].filter((one) => one.round === round)])) };
}

function letter({ messages, requests }, t) {
  const last = messages.findLast(({ sent }) => t >= sent);
  if (!last) return null;
  const { sent, got, read, asks } = last;
  const ends = Math.max(...requests.filter((one) => one.sent === asks).map(({ how, got: home }) => (GOOD.has(how) ? home : Infinity)));
  return legAt([["way", sent, got], ["lands", got, read], ["rests", read, ends]], t, MOVES) ?? null;
}

function armAt({ arms, model }, side, t) {
  const last = arms.findLast((arm) => arm.t <= t && (model.guards > 1 ? arm.guard === side : ["all", TONGUES[side]].includes(arm.group)));
  if (!last) return { arm: 1, lit: 1 };
  const k = share(t, last.t, last.t + LIFT);
  return last.down ? { arm: 1 - k, lit: 1 } : { arm: k, lit: 1 - k + share(t, last.rests, last.rests + LIFT) };
}

function rest({ arms }, t) {
  const last = arms.findLast((arm) => arm.t <= t);
  return last?.rests ? 1 - share(t, last.t, last.rests) : 0;
}

const counted = ({ requests, model }, t) =>
  Array.from({ length: model.guards }, (_, guard) => ({
    passed: requests.filter(({ page, by, passes }) => by === "counted" && passes <= t && Math.floor((page * model.guards) / model.pages) === guard).length,
    most: model.threshold,
  }));

function patience({ requests, model }, t) {
  if (model.timeout === Infinity) return null;
  const one = requests.findLast(({ by, passes, left }) => by === "chosen" && within(t, passes, left));
  return one ? { lane: one.page, left: (one.passes + model.timeout - t) / model.timeout } : null;
}

function niche({ shelf, changes, requests }, key, t) {
  const own = shelf.filter((one) => one.t <= t && (one.key === key || !one.full));
  const last = own.at(-1);
  const fresh = last ? last.full : requests[0].key === "all" && changes[0] > 0;
  const name = (moment) => (key === "all" ? minutes(changes, moment) : key);
  return { key, state: fresh ? "fresh" : "empty", name: name(fresh ? (last?.t ?? 0) : (last?.t ?? 0) - 0.01), was: Boolean(last), age: at(t - (last?.t ?? 0)) };
}

function page({ messages, requests, changes, key, model }, lane, t) {
  const name = (moment) => (key === "language" ? requests.find((one) => one.page === lane).key : minutes(changes, moment));
  const turns = [{ t: BEFORE, face: changes.length ? "fresh" : "old", name: name(0) }];
  for (const { read, sent } of messages) turns.push({ t: read, face: "old", name: name(sent - 1) });
  for (const { page: own, how, got, looked } of requests) if (own === lane && GOOD.has(how)) turns.push({ t: got, face: "fresh", name: name(looked) });
  const last = turns.sort((a, b) => a.t - b.t).findLast((turn) => turn.t <= t);
  const { face, name: shown } = last;
  return { face, name: shown, turn: share(t, last.t, last.t + TURN), wrong: wrong(requests.findLast((one) => one.page === lane && one.sent <= t), model.walk, t) };
}

function wrong(request, walk, t) {
  if (!request) return null;
  const { tries, refused, how, got } = request;
  const since = refused.map((moment, i) => [moment + walk, (tries[i + 1] ?? Infinity) - walk]).find(([from, to]) => within(t, from, to))?.[0] ?? (["500", "timeout"].includes(how) && t >= got ? got : null);
  return since === null ? null : at(t - since);
}

function sheets(request, t, run) {
  const { page: lane, key, sent, tries, stops, refused, passes, app, looked, found, how, left, got } = request;
  const { model, queries, changes } = run;
  const { walk } = model;
  const own = queries.find(({ asked, page: of }) => of === lane && asked === looked);
  const back = found ? looked : own?.home;
  const way = [
    ...tries.flatMap((moment, i) => [["walk", i ? moment - walk : sent, moment], ["off", refused[i], refused[i] + walk]]),
    ["stand", stops, refused[0] ?? passes ?? left],
    ["on", passes, app],
    ["niche", app, looked],
    ...(own ? legs(own) : []),
    ["home", how === "timeout" ? undefined : back, got],
  ];
  const card = {
    key: `list ${lane}`,
    kind: "list",
    lane,
    tongue: key === "all" ? null : key,
    hold: stops !== undefined && model.hold < Infinity && within(t, stops, stops + model.hold) && !(t >= passes) ? { left: (stops + model.hold - t) / model.hold } : null,
  };
  const name = key === "all" ? minutes(changes, looked ?? t) : key;
  const shown = legAt(way, t, MOVES);
  const face = shown?.leg === "off" ? { face: "503", turn: 1 } : answer(how === "500" ? "error" : "fresh", own ? own.ends : looked, name, t);
  const fill = own && t >= own.asked ? stay(own, t, run, own.time) : ALONE;
  const things = [shown && { ...card, ...shown, ...fill, ...(request.trouble === "error" ? { fill: fill.fill && FAILS * fill.fill } : {}), ...face, name }];
  if (how === "timeout" && within(t, left, got)) things.push({ ...card, key: `answer ${lane}`, ...ALONE, leg: "off", k: share(t, left, got), age: at(t - left), face: "error", turn: 1, name, hold: null });
  return things.filter(Boolean);
}

function order(one, t, run) {
  const { n, sent, at: arrives, ends, got } = one;
  const leg = legAt([...legs({ ...one, home: ends }), ["past", sent, arrives], ["back", ends, got], ["rail", got, got + STAYS]], t, MOVES);
  return leg && { key: `order ${n}`, kind: "order", ...leg, ...stay(one, t, run), ...answer("done", got, null, t), hold: null, gone: 1 - share(got + STAYS - t, 0, CLEAR) };
}

export function poseAt(whole, t) {
  const run = present(whole, t);
  const { model, queries, requests } = run;
  const sides = TONGUES.map((_, side) => armAt(run, side, t));
  return {
    message: letter(run, t),
    arms: sides.map(({ arm }) => arm),
    lit: sides.map(({ lit }) => lit),
    rest: rest(run, t),
    counts: counted(run, t),
    patience: patience(run, t),
    split: run.group === "language",
    shelf: versions(run).map((key) => niche(run, key, t)),
    pages: Array.from({ length: model.pages }, (_, lane) => page(run, lane, t)),
    away: 0,
    stuck: queries.some(({ hangs, enter, ends }) => hangs && within(t, enter + model.query, ends)),
    places: Array.from({ length: model.places }, (_, place) => queries.find((one) => one.place === place && within(t, one.enter, one.ends))?.kind ?? null),
    things: [...requests.flatMap((request) => sheets(request, t, run)), ...queries.filter(({ kind }) => kind === "order").map((one) => order(one, t, run))].filter(Boolean),
  };
}
