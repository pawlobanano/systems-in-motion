import { agenda, at, within } from "./agenda.js";

export const MODEL = {
  places: 2,
  timeout: 5,
  pause: 6,
  window: 4,
  minimum: 4,
  ratio: 0.5,
  answer: 1,
  drag: 1,
  atOnce: Infinity,
  own: 0.6,
  refusal: 0.6,
  fallback: 0.4,
  opening: 0,
  settle: 0.7,
  walk: 0.6,
  late: 1,
};
const CLOSING = 0.55;
const NEVER = [1e9, 1e9];

export function outage({ price = [], status = [], silent = NEVER, slow = NEVER, copies = ["service"], breaker = true, lost = [], start = {}, length, ...changed }) {
  const model = Object.fromEntries(Object.entries(MODEL).map(([name, value]) => [name, changed[name] ?? value]));
  model.minimum = Math.min(model.minimum, model.window);
  const quiet = (t) => within(t, ...silent);
  const slowed = (t) => within(t, ...slow);
  const asked = [...price.map((t) => ["price", t]), ...status.map((t) => ["status", t])].sort((a, b) => a[1] - b[1]);
  const desks = copies.map((id) => ({ id, places: Array(model.places).fill(null), line: [], row: start.row ?? [], ...(start.open === undefined ? { state: "closed", until: null } : { state: "open", until: start.open }) }));
  const turns = desks.map(({ id, state, row, until }) => ({ t: 0, copy: id, state, row, until, why: "start" }));
  const requests = asked.map(([kind, t], i) => ({ kind, at: t, desk: desks[i % desks.length], copy: copies[i % copies.length], lost: lost.includes(t) }));
  const { plan, drain } = agenda();
  const turn = (desk, t, why, next, more) => {
    Object.assign(desk, next);
    turns.push({ t, copy: desk.id, state: desk.state, row: desk.row, until: desk.until, why, ...more });
  };

  function admit(desk, t) {
    for (let place = desk.places.indexOf(null); place >= 0 && desk.line.length; place = desk.places.indexOf(null)) {
      const request = desk.line.shift();
      desk.places[place] = request;
      Object.assign(request, { place, enter: t });
      if (request.kind === "status") plan(t + model.own, 1, (now) => leave(request, now, "status"));
      else ask(request, desk, t);
    }
  }
  function ask(request, desk, t) {
    if (desk.places.filter((other) => within(t, other?.called, other?.ended)).length >= model.atOnce) {
      Object.assign(request, { refused: t, full: true });
      return plan(t + model.refusal, 1, (now) => leave(request, now, "backup"));
    }
    const trial = breaker && desk.state === "open" && t >= desk.until;
    if (breaker && desk.state !== "closed" && !trial) {
      Object.assign(request, { refused: t, needless: !quiet(t) && !slowed(t) });
      return plan(t + model.refusal, 1, (now) => leave(request, now, "backup"));
    }
    if (trial) turn(desk, t, "trial", { state: "half-open", until: null });
    const takes = slowed(t) ? model.drag : model.answer;
    const answered = !quiet(t) && !request.lost && takes < model.timeout;
    Object.assign(request, { called: t, trial, limit: at(t + model.timeout) });
    plan(t + (answered ? takes : model.timeout), 0, (now) => end(request, desk, now, answered));
  }
  function end(request, desk, t, good) {
    Object.assign(request, { ended: t, good });
    let stays = model.fallback;
    if (breaker && request.trial) turn(desk, t, good ? "closes" : "again", good ? { state: "closed", row: [] } : { state: "open", until: at(t + model.pause) }, { place: request.place });
    else if (breaker && desk.state === "closed") {
      const row = [...desk.row, good].slice(-model.window);
      const opens = row.length >= model.minimum && row.filter((mark) => !mark).length / row.length >= model.ratio;
      const fell = desk.row.length === model.window ? desk.row[0] : null;
      turn(desk, t, opens ? "opens" : "mark", opens ? { row, state: "open", until: at(t + model.pause) } : { row }, { place: request.place, fell });
      request.marked = t;
      if (opens) stays += model.opening;
    }
    if (good && request.trial) plan(t + model.settle, 1, (now) => leave(request, now, "real"));
    else if (good) leave(request, t, "real");
    else plan(t + stays, 1, (now) => leave(request, now, "backup"));
  }
  function leave(request, t, gets) {
    Object.assign(request, { gets, leave: t, got: at(t + model.walk) });
    request.desk.places[request.place] = null;
    admit(request.desk, t);
  }

  for (const request of requests)
    plan(request.at, 2, (t) => {
      request.desk.line.push(request);
      admit(request.desk, t);
    });
  drain();
  requests.filter(({ got }) => got).sort((a, b) => a.got - b.got).forEach((request, i, all) => Object.assign(request, { slot: i % 2, cleared: all[i + 2]?.got ?? Infinity }));
  for (const change of turns) {
    const next = requests.filter(({ copy, called, refused }) => copy === change.copy && (called ?? refused) >= change.t).map(({ called, refused }) => at((called ?? refused) - change.t));
    change.hurry = change.why === "trial" ? Infinity : Math.min(...next);
    if (change.why === "closes") for (const request of requests) if (request.copy === change.copy && within(request.called, change.t, change.t + CLOSING)) request.held = true;
  }
  for (const request of requests) {
    const waited = at(request.enter - request.at);
    if (request.kind === "status" && waited > model.late) request.late = at(request.at + model.late);
    request.waited = waited;
    delete request.desk;
  }
  return { model, length, silent, slow, copies, breaker, requests, turns };
}
