import { agenda, at, within } from "./agenda.js";
import { bays } from "./bays.js";

export const MODEL = { places: 2, query: 3, order: 0.6, own: 1.5, way: 0.4, walk: 0.6, late: 1, life: 10, old: 0, base: 2, away: 1.4, apps: 4 };
export const SLOTS = 4;
const CUT = 0.4;
const FIRST = 41;
const HOME = 0.5;

export function dice(seed) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let x = Math.imul(a ^ (a >>> 15), 1 | a);
    x = (x + Math.imul(x ^ (x >>> 7), 61 | x)) ^ x;
    return ((x ^ (x >>> 14)) >>> 0) / 4294967296;
  };
}

export function herd({ lists = [], orders = [], fresh = null, rule = "each", hang = 0, stop = 0, limit = 0, then = "one", breaks = [], length, half, ...changed }) {
  const model = Object.fromEntries(Object.entries(MODEL).map(([name, value]) => [name, changed[name] ?? value]));
  const { plan, drain } = agenda();
  const arrive = bays({ places: model.places, plan });
  const [ledge, requests, queries] = [[], [], []];
  const shelf = [fresh === null ? { t: 0, state: "empty" } : { t: 0, state: "fresh", name: "12:00", until: fresh }];
  const stores = [];
  let asked = null;
  let minute = 0;

  function put(t, state, more) {
    const list = { t, state, ...more };
    shelf.push(list);
    if (state !== "empty") expires(list);
  }
  const expires = (list) =>
    plan(list.until, 1, (t) => {
      if (shelf.at(-1) !== list) return;
      if (list.state === "fresh" && model.old) put(t, "old", { name: list.name, until: at(t + model.old) });
      else put(t, "empty");
    });
  function store(t) {
    if (shelf.at(-1).state !== "fresh") minute += 1;
    stores.push(t);
    asked = null;
    put(t, "fresh", { name: `12:0${minute}`, until: at(t + model.life) });
  }

  const serve = (request, t, how) => Object.assign(request, { how, left: t, got: at(t + model.walk), waited: at(t - request.at) });
  function send(t, request, shared = true) {
    const takes = hang && !queries.some(({ kind }) => kind === "list") ? hang : model.query;
    const time = stop ? Math.min(stop, takes) : takes;
    const query = { kind: "list", asked: t, of: request?.n ?? null, time, hangs: takes > model.query, failed: time < takes };
    queries.push(query);
    if (shared) asked = t;
    query.done = (now) =>
      plan(now + model.way, 0, (home) => {
        query.home = home;
        if (query.failed) return send(home, request, shared);
        if (shared || rule === "each") store(home);
        query.name = shelf.at(-1).name ?? `12:0${minute + 1}`;
        if (request) serve(request, home, "own");
        if (shared) for (const waiting of ledge.splice(0)) serve(waiting, home, "shared");
      });
    arrive(query, t + model.way);
  }
  function ask(request, t) {
    const { state } = shelf.at(-1);
    if (state === "fresh") return serve(request, t, "fresh");
    const first = rule === "each" || asked === null;
    if (state === "old") {
      if (first) send(t, null);
      return serve(request, t, "old");
    }
    request.misses = t;
    if (first) return send(t, request);
    Object.assign(request, { waits: t, spot: ledge.length });
    ledge.push(request);
    if (limit) plan(then === "all" ? t + limit : asked + limit, 3, (now) => leave(request, now));
  }
  function leave(request, t) {
    if (!ledge.includes(request)) return;
    if (then === "one" && t < asked + limit) return plan(asked + limit, 3, (now) => leave(request, now));
    ledge.splice(ledge.indexOf(request), 1);
    request.asks = t;
    send(t, request, then === "one");
  }
  function short(kind, t, more) {
    const request = { kind, n: requests.length, at: at(t), ...more };
    requests.push(request);
    const query = { kind, of: request.n, time: model[kind], done: (now) => serve(request, now, "done") };
    queries.push(query);
    arrive(query, t);
  }

  for (const t of lists) {
    const request = { kind: "list", n: requests.length, at: t };
    requests.push(request);
    plan(t, 2, (now) => ask(request, now));
  }
  for (const t of orders) short("order", t);
  const apps = breaks.length ? Array.from({ length: model.apps }, (_, i) => FIRST + i) : [];
  for (const name of apps) requests.push({ kind: "own", n: requests.length, name, how: "kept", at: 0, left: -1, got: 0, waited: 0 });
  for (const { t, spread = 0, seed = 1 } of breaks) {
    const roll = dice(seed);
    for (const name of apps) {
      const wait = at(model.base + Math.round(roll() * spread * 10) / 10);
      short("own", t + wait + model.walk, { name, lost: t, wait });
    }
  }
  if (fresh !== null) expires(shelf[0]);
  drain();

  for (const query of queries) {
    delete query.done;
    if (query.kind === "order" && query.waited > model.late) query.late = at(query.at + model.late);
    if (query.kind === "list") query.useless = stores.find((t) => within(t, query.asked, query.home));
  }
  const answered = requests.filter(({ kind }) => kind === "list").sort((a, b) => a.got - b.got || a.n - b.n);
  const first = Math.max(0, answered.findIndex(({ how }) => how !== "fresh"));
  answered.forEach((request, i) => Object.assign(request, { slot: (i - first + SLOTS * answered.length) % SLOTS, cleared: answered[i + SLOTS]?.got ?? Infinity }));
  for (const request of requests) {
    if (request.kind === "order") request.cleared = at(Math.min(request.got + HOME, request.got < half ? half - CUT : Infinity));
    if (request.kind === "own") Object.assign(request, { slot: request.name - FIRST, cleared: breaks.find(({ t }) => t > (request.lost ?? 0))?.t ?? Infinity });
  }
  return { model, length, shelf, requests, queries, breaks: breaks.map(({ t, spread = 0 }) => ({ t, spread, back: at(t + model.away) })) };
}
