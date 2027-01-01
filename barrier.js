import { agenda, at } from "./agenda.js";
import { bays } from "./bays.js";

export const MODEL = { pages: 6, places: 2, query: 2, order: 0.6, walk: 0.6, way: 0.4, look: 0.6, lift: 0.3, send: 0.4, call: 0.8, read: 0.5, notice: 1, late: 1, cooldown: 12, threshold: 0, guards: 1, hold: Infinity, again: 0, timeout: Infinity, hang: 40, longer: 0 };
export const GOOD = new Set(["cache", "database"]);
const TURN = { one: [4, 5, 0, 1, 2, 3], language: [4, 1, 2, 0, 3, 5], page: [4, 5, 0, 1, 2, 3] };
const LISTS = ["messages", "shelf", "arms", "requests", "queries"];

export function barrier({ halves, ...settings }) {
  if (!halves) return play(settings);
  const runs = halves.map((own) => play({ ...settings, ...own }));
  return { ...runs[0], groups: runs.map(({ groups }) => groups[0]), ...Object.fromEntries(LISTS.map((name) => [name, runs.flatMap((run, round) => run[name].map((one) => ({ ...one, round })))])) };
}

function play({ changes = [], asks = [], orders = [], group = "none", key = "one", cache = "shared", fault = null, cleanup = false, length, half, ...changed }) {
  const model = Object.fromEntries(Object.entries(MODEL).map(([name, value]) => [name, changed[name] ?? value]));
  const { plan, drain } = agenda();
  const [requests, queries, messages, shelf, arms] = [[], [], [], [], []];
  const tongue = (page) => (page < model.pages / 2 ? "EN" : "PL");
  const names = { none: () => "all", one: () => "all", language: tongue, page: (page) => `page ${page}`, copy: (page) => `copy ${page % 3}` };
  const keyOf = names[cache === "own" ? "copy" : key];
  const posts = new Map();
  const enter = bays({ places: model.places, plan });
  let stored = new Set();
  let trouble = fault;

  function postOf(page) {
    const guard = Math.floor((page * model.guards) / model.pages);
    const id = `${guard} ${names[group](page)}`;
    if (!posts.has(id)) posts.set(id, { guard, group: names[group](page), left: model.threshold, rests: -Infinity, chosen: null, row: [] });
    return posts.get(id);
  }
  function judge(post, t) {
    if (group === "none") return "free";
    if (t < post.rests) return "rests";
    if (post.left > 0) return "counted";
    return post.chosen ? "stops" : "chosen";
  }
  function reach(request, t) {
    request.tries.push(t);
    const post = postOf(request.page);
    const by = judge(post, t);
    if (by !== "stops") return pass(request, t, by, post);
    if (!model.hold) return refuse(request, t);
    request.stops ??= t;
    post.row.push(request);
    if (model.hold < Infinity) plan(t + model.hold, 1, (now) => post.row.includes(request) && refuse(post.row.splice(post.row.indexOf(request), 1)[0], now));
  }
  function refuse(request, t) {
    request.refused.push(t);
    if (model.again) plan(t + 2 * model.walk + model.again, 1, (now) => reach(request, now));
    else Object.assign(request, { how: "503", left: t, got: at(t + model.walk) });
  }

  function move(post, t, more) {
    const { guard, group: name } = post;
    if (arms.findLast((arm) => arm.guard === guard && arm.group === name)?.down !== more.down) arms.push({ t, guard, group: name, ...more });
  }
  function choose(request, t, post) {
    post.chosen = request;
    move(post, t, { down: true });
    if (model.timeout < Infinity) plan(t + model.timeout, 1, (now) => close(request, now, "timeout", post));
    [request.trouble, trouble] = [trouble, null];
  }
  function close(request, t, how, post) {
    if (request.how) return;
    Object.assign(request, { how, left: t, got: at(t + model.walk) });
    if (post.chosen !== request) return;
    post.chosen = null;
    if (how === "timeout" || (how === "500" && cleanup)) {
      const next = post.row.shift();
      return next && pass(next, t, "chosen", post);
    }
    post.rests = at(t + model.cooldown);
    move(post, t, { down: false, rests: post.rests });
    for (const waiting of post.row.splice(0)) plan(t + model.lift, 1, (now) => pass(waiting, now, "rests", post));
  }

  function pass(request, t, by, post) {
    Object.assign(request, { passes: t, by });
    if (by === "counted") post.left -= 1;
    if (by === "chosen") choose(request, t, post);
    plan(t + model.way, 1, (now) => (request.app = now));
    plan(t + model.way + model.look, 1, (now) => look(request, now, post));
  }
  function look(request, t, post) {
    const own = keyOf(request.page);
    Object.assign(request, { looked: t, found: cache !== "none" && stored.has(own) });
    if (request.found) return plan(t + model.way, 1, (now) => close(request, now, "cache", post));
    const hangs = request.trouble === "hang";
    const time = hangs ? model.hang : at(model.query + (own === "EN" ? model.longer : 0));
    const query = { kind: "list", page: request.page, key: own, asked: t, time, hangs };
    query.done = (ends) => plan(ends + model.way, 1, (home) => answer(request, query, own, home, post));
    queries.push(query);
    enter(query, t + model.way);
  }
  function answer(request, query, own, t, post) {
    query.home = t;
    const failed = request.trouble === "error";
    if (!failed && !stored.has(own) && cache !== "none") {
      stored.add(own);
      shelf.push({ t, key: own, full: true });
    }
    plan(t + model.way, 1, (now) => close(request, now, failed ? "500" : "database", post));
  }

  const wave = (t) => {
    for (const page of TURN[key]) {
      const request = { page, key: key === "language" ? tongue(page) : "all", sent: at(t), tries: [], refused: [] };
      requests.push(request);
      plan(t + model.walk, 1, (now) => reach(request, now));
    }
  };
  for (const t of changes) {
    const [sent, got] = [at(t + model.send), at(t + model.send + model.call)];
    plan(t, 1, (now) => {
      stored = new Set();
      shelf.push({ t: now, full: false });
    });
    messages.push({ sent, got, read: at(got + model.read), asks: at(got + model.notice) });
    wave(got + model.notice);
  }
  for (const t of asks) wave(t);
  orders.forEach((sent, n) => {
    const query = { kind: "order", n, sent, asked: at(sent + model.walk + model.way), time: model.order };
    query.done = (ends) => (query.got = at(ends + 2 * model.way + model.walk));
    queries.push(query);
    enter(query, sent + model.walk + 2 * model.way);
  });
  drain();

  for (const query of queries) {
    delete query.done;
    if (query.kind === "order" && query.waited > model.late) query.late = at(query.at + model.late);
  }
  return { model, groups: [group], key, length, half, changes, messages, shelf, arms, requests, queries };
}
