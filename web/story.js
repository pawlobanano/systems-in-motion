import { HARM, events } from "./events.js";
import { Reel } from "./reel.js";

const LOOK = 0.6;
const RULE = 0.4;
const TOTALS = ["orders", "messages", "parcels", "lost"];
const STOPS = ["messages", "lost", "undone", "numbered", "repeated", "acks"];

const span = (t, from, to) => Math.min(1, Math.max(0, (t - from) / (to - from)));
const since = (t, from, to = Infinity) => (t >= from && t < to ? t - from : null);
const repeats = ({ aside }) => aside !== undefined;
const saves = (what, { sends, deliveries }) => {
  const doors = sends.filter((send) => !repeats(send)).map(({ door }) => door);
  return [...doors, ...deliveries.map((delivery) => delivery[what]?.commit)].filter((moment) => moment !== undefined);
};

const COUNTS = {
  orders: ({ commit }) => [commit],
  messages: ({ sends }) => sends.map(({ land }) => land),
  deliveries: ({ sends, deliveries }) => [...sends, ...deliveries].map(({ door }) => door),
  parcels: (order) => saves("parcel", order),
  doubled: (order) => saves("parcel", order).slice(1),
  listed: (order) => saves("number", order),
  numbered: ({ deliveries }) => deliveries.map(({ number }) => number?.commit),
  acks: ({ ack }) => [ack?.send],
  acked: ({ ack }) => [ack?.land],
  lost: ({ sends }) => sends.map(({ lost }) => lost),
  skipped: ({ sends, missing }) => (sends.length ? [] : [missing]),
  missing: ({ missing }) => [missing],
  stray: ({ gone, sends }) => (gone === undefined ? [] : sends.map(({ door }) => door)),
  undone: ({ gone }) => [gone],
  repeated: ({ sends, deliveries }) => [...sends, ...deliveries].filter(repeats).map(({ aside }) => aside),
  recorded: ({ records = [] }) => records.map(({ land }) => land),
};

const together = ({ deliveries }, moment) => deliveries.some(({ parcel, number }) => parcel?.commit === moment && number?.commit === moment);
const reached = (name, order, t) => COUNTS[name](order).filter((moment) => t - order.at >= Math.max(0, moment)).length;

const legs = ({ take, send, lost, land, out, door, enter, aside, parcel }, end) => [
  [take === undefined ? "hand" : "take", take ?? 0, send ?? lost],
  ["send", send, land],
  ["broker", land, out],
  ["deliver", out, door],
  ["door", door, enter ?? aside],
  ["enter", enter, parcel?.open],
  ["aside", aside, end],
];

function message(sends, deliveries, t, end) {
  const all = [sends, deliveries].flatMap((trips) => trips.flatMap((trip, i) => legs(trip, end).map((leg) => [...leg, i > 0, (trip.enter ?? trip.aside) !== undefined])));
  const found = all.findLast(([, from, to]) => t >= from && t < to);
  if (!found) return null;
  const [leg, from, to, again, waits] = found;
  return { leg, k: span(t, from, to), age: t - from, again, waits };
}

function record(records, t) {
  const found = records.find(({ show, land, gone }) => t >= show && t < (land ?? gone));
  if (!found) return null;
  const { show, land, lost } = found;
  return { k: land === undefined ? 0 : span(t, show, land), age: t - show, lost: since(t, lost) };
}

function lastBreak(times, t) {
  const [from, to] = times.findLast(([start]) => t >= start) ?? times[0];
  return { broke: t - from, back: t - to };
}

function writes(what, deliveries, t) {
  const found = [];
  for (const { [what]: write } of deliveries) {
    if (!(t >= write?.open)) continue;
    const { open, commit = Infinity, gone = Infinity } = write;
    if (found.at(-1)?.gone >= 0) found.pop();
    found.push({ age: t - open, commit: t - commit, gone: t - gone });
  }
  return found;
}

export class Story extends Reel {
  constructor(scene, hooks) {
    super(scene.story, hooks);
    this.scene = scene;
    this.orders = scene.story.orders.map((order, place) => ({ place, slide: Infinity, deliveries: [], ...order }));
    this.breaks = Object.entries(scene.story.breaks).map(([id, times]) => [id, Array.isArray(times[0]) ? times : [times]]);
    this.down = this.broken();
    this.seen = 0;
  }

  tick(run) {
    const ready = super.tick(run);
    const down = this.broken();
    const { t } = this.now();
    const back = t < this.seen;
    for (const id of down) if (!this.down.includes(id)) this.hooks.state(id, "down", back);
    for (const id of this.down) if (!down.includes(id)) this.hooks.state(id, "ok", back);
    Object.assign(this, { down, seen: t });
    this.hooks.pose(ready ? this.pose() : null);
  }

  events() {
    const { totals = TOTALS, looks = [], waits = Infinity, length, half } = this.scene.story;
    const counted = this.orders.flatMap((order, i) =>
      [...totals, ...STOPS].flatMap((kind) => COUNTS[kind](order).map((moment) => ({ t: order.at + Math.max(0, moment), kind: kind === "parcels" && together(order, moment) ? "both" : kind, order: i }))),
    );
    const turns = this.breaks.flatMap(([id, times]) => times.flatMap(([from, to]) => [{ t: from, kind: "down", id }, { t: to, kind: "back", id }]));
    const wait = looks.filter((t) => t >= waits).flatMap((t) => this.held(t).map((order) => ({ t, kind: "waits", order: this.orders.indexOf(order) })))[0];
    return events([...counted, ...turns, ...(wait ? [wait] : []), ...(half ? [{ t: half, kind: "half" }] : [])], length);
  }

  held(t) {
    return this.orders.filter(({ at, dock, commit }) => t - at >= dock && t - at < commit);
  }

  broken() {
    const { t } = this.now();
    return this.breaks.filter(([, times]) => times.some(([from, to]) => t >= from && t < to)).map(([id]) => id);
  }

  count(name) {
    const { t } = this.now();
    const { half } = this.scene.story;
    const counted = half && name !== "listed" ? this.orders.filter(({ at }) => at >= half === t >= half) : this.orders;
    return counted.reduce((sum, order) => sum + reached(name, order, t), 0);
  }

  number(i) {
    return i + 1;
  }

  numbers(name) {
    const { t } = this.now();
    return this.orders.flatMap((order, i) => (reached(name, order, t) ? [this.number(i)] : []));
  }

  last() {
    return Math.max(0, ...this.numbers("messages"));
  }

  standing(t) {
    return this.orders.filter((order) => order === this.orders.findLast(({ at, place }) => place === order.place && t >= at));
  }

  pose() {
    const { t } = this.now();
    const { orders } = this;
    return {
      orders: this.standing(t).map((order) => ({ n: this.number(orders.indexOf(order)), ...this.order(order, t - order.at) })),
      boxes: orders.some(({ records }) => records),
      asks: this.scene.story.looks ? this.asks(t) : null,
      breaks: Object.fromEntries(this.breaks.map(([id, times]) => [id, lastBreak(times, t)])),
      processed: this.numbers("listed"),
      second: t >= this.scene.story.half,
    };
  }

  order({ place, leave, dock, commit = Infinity, gone, sends, deliveries, ack, records = [], missing, slide }, t) {
    return {
      place,
      age: t,
      fly: span(t, leave, dock),
      dock: t - dock,
      commit: t - commit,
      gone: since(t, gone),
      message: message(sends, deliveries, t, slide),
      lost: since(t, sends[0]?.lost, sends[0]?.gone),
      record: record(records, t),
      recorded: since(t, records.at(-1)?.land),
      parcel: since(t, sends[0]?.door),
      missing: since(t, missing),
      stray: since(t, COUNTS.stray({ gone, sends })[0]),
      kept: deliveries.length ? since(t, sends[0].land) : null,
      parcels: writes("parcel", deliveries, t),
      number: writes("number", deliveries, t).at(-1) ?? null,
      ack: t >= ack?.send && t < ack.land ? { k: span(t, ack.send, ack.land), age: t - ack.send } : null,
      acked: since(t, ack?.land),
      slide: Math.max(0, t - slide),
    };
  }

  asks(t) {
    const { looks, waits = Infinity } = this.scene.story;
    const start = looks.findLast((time) => t >= time);
    const open = start >= waits ? this.held(start) : [];
    return {
      last: this.last(),
      line: this.line(t),
      look: !open.length && t < start + LOOK ? { k: span(t, start, start + LOOK) } : null,
      rule: waits === 0 ? 1 : waits > t ? 0 : span(t, waits, waits + RULE),
      waitsFor: open.filter(({ at, commit }) => t - at < commit).map(({ place }) => place),
    };
  }

  line(t) {
    const moves = this.orders.flatMap(({ at, place, sends, slide }) => [...sends.map(({ land }) => ({ age: t - at - land, to: place + 1 })), { age: t - at - slide, to: 0 }]);
    const [{ age, to }, ...older] = [...moves.filter((move) => move.age >= 0).sort((a, b) => a.age - b.age), { age: t, to: 0 }];
    return { from: older.find((move) => move.to !== to)?.to ?? to, to, age };
  }

  totals() {
    const { totals = TOTALS } = this.scene.story;
    return totals.map((name) => {
      const value = this.count(name);
      return HARM.includes(name) ? { name, value, warn: value > 0 } : { name, value };
    });
  }

  legend() {
    return this.scene.story.legend;
  }

  read(id) {
    const down = this.broken().includes(id);
    const counts = Object.fromEntries(["orders", "messages", "parcels", "listed", "repeated"].map((name) => [name, this.count(name)]));
    return { down, state: [down ? "broken" : "running"], ...counts, unsent: counts.orders - this.count("recorded"), held: counts.messages - this.count("acked"), last: this.last() };
  }

  wire(id) {
    const { from, to } = this.scene.links.find((link) => link.id === id);
    return this.broken().some((end) => end === from || end === to) ? "rest" : "live";
  }
}
