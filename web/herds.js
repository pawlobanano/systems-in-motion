import { at, within } from "./agenda.js";
import { herd } from "./herd.js";
import { poseAt } from "./herd-moment.js";
import { Replay } from "./replay.js";

const COUNTS = {
  asked: ({ queries }) => queries.filter(({ kind }) => kind === "list").map(({ asked }) => asked),
  stood: ({ requests }) => requests.map(({ misses }) => misses),
  delayed: ({ queries }) => queries.map(({ late }) => late),
  stale: ({ requests }) => requests.filter(({ how }) => how === "old").map(({ got }) => got),
  own: ({ requests }) => requests.filter(({ kind, how }) => kind === "own" && how === "done").map(({ got }) => got),
};
const TIMES = {
  renewed({ shelf, queries }, { hang }) {
    const { t } = shelf.slice(1).find(({ state }) => state === "fresh");
    const value = at(t - queries.find(({ kind }) => kind === "list").asked);
    return { t, value, warn: value > hang };
  },
  last({ requests, breaks: [failure] }) {
    const t = Math.max(...requests.filter(({ lost }) => lost === failure.t).map(({ left }) => left));
    return { t, value: at(t - failure.t), warn: false };
  },
};
const NAMES = { fresh: "stored", old: "aged", empty: "expired" };

export const settings = ({ entities, herd }) => ({ ...herd, places: entities.find(({ kind }) => kind === "db").bays });

function fills({ queries, model }) {
  const taken = (t) => queries.filter(({ enter, ends }) => within(t, enter, ends)).length;
  return queries.some(({ waited }) => waited > 0) ? Math.min(...queries.map(({ enter }) => enter).filter((t) => taken(t) === model.places)) : undefined;
}

export class Herds extends Replay {
  constructor(scene, hooks) {
    super(scene, scene.herd, herd(settings(scene)), hooks);
    this.harm = ["delayed"];
  }

  empty(pose) {
    return { ...pose, things: [], waits: [], stops: [], places: pose.places.map(() => null) };
  }

  pose() {
    return { ...poseAt(this.run, this.now().t), bar: Boolean(this.shapes.cache.bar) };
  }

  found() {
    const { shelf, queries, requests, breaks, model } = this.run;
    const lists = queries.filter(({ kind }) => kind === "list");
    const own = (lost) => requests.map((request, order) => ({ ...request, order })).filter((request) => request.lost === lost);
    return [
      ...breaks.flatMap(({ t, back }) => [{ t, kind: "restarts", id: "db" }, { t: back, kind: "returns", id: "db" }]),
      ...breaks.flatMap(({ t, spread }) => (spread ? own(t).map(({ at, order }) => ({ t: at, kind: "single", order })) : [{ t: own(t)[0].at, kind: "wave", id: "db" }])),
      ...shelf.slice(1).filter(({ state, name }, i) => state !== "fresh" || name !== shelf[i].name).map(({ t, state }) => ({ t, kind: NAMES[state], id: "cache" })),
      ...lists.map((query) => ({ t: query.asked, kind: lists.some((other) => other !== query && within(query.asked, other.asked, other.home)) ? "equal" : "asked", id: "db" })),
      ...lists.filter(({ useless }) => useless !== undefined).map(({ home }) => ({ t: home, kind: "useless", id: "cache" })),
      ...lists.filter(({ hangs }) => hangs).map(({ enter }) => ({ t: enter + model.query, kind: "hangs", id: "db" })),
      ...lists.filter(({ failed }) => failed).map(({ ends }) => ({ t: ends, kind: "stops", id: "db" })),
      { t: fills(this.run), kind: "full", id: "db" },
      ...requests.map(({ waits }) => ({ t: waits, kind: "joins", id: "cache" })),
      ...requests.filter(({ how }) => how === "old").map(({ got }) => ({ t: got, kind: "older", id: "buyers" })),
      ...queries.filter(({ kind, waited }) => kind === "order" && !waited).map(({ at }) => ({ t: at, kind: "passes", id: "db" })),
      ...queries.map(({ late }) => ({ t: late, kind: "delayed", id: "db" })),
    ];
  }

  number(order) {
    return this.run.requests[order]?.name;
  }

  moments(name) {
    return COUNTS[name](this.run);
  }

  total(name) {
    return TIMES[name] ? { name, unit: "s", ...this.span(name) } : super.total(name);
  }

  span(name) {
    const { t, opens } = this.now();
    const { t: end, value, warn } = TIMES[name](this.run, this.data);
    return opens || t >= end ? { value, warn } : { value: null, warn: false };
  }

  read(id) {
    const { kind } = this.shapes[id];
    const { shelf, places, things } = this.pose();
    const standing = (leg) => things.filter((thing) => thing.leg === leg).length;
    if (kind === "clients") return { unserved: this.unserved() };
    if (kind === "db") return { taken: `${places.filter(Boolean).length}/${places.length}`, before: standing("row") };
    const { state, name, left } = shelf;
    return { kept: state === "empty" ? ["none"] : state === "old" ? [name, "old"] : [name], lives: state === "empty" ? "–" : `${state === "old" ? 0 : Math.ceil(left)} s`, queued: standing("ledge") };
  }

  unserved() {
    const { t } = this.now();
    const { requests, model } = this.run;
    return requests.filter(({ at, lost, left }) => within(t, lost ?? at - model.walk, left)).length;
  }

  wire(id) {
    const { from, to } = this.scene.links.find((link) => link.id === id);
    const { t } = this.now();
    const away = this.run.breaks.some((one) => within(t, one.t, one.back));
    return away && [from, to].some((end) => this.shapes[end].kind === "db") ? "rest" : "live";
  }
}
