import * as THREE from "three";
import { Debris } from "./debris.js";
import { locate } from "./kit.js";
import { Routes } from "./routes.js";
import { CHECK, ENVELOPE, Stage } from "./stage.js";

const { clamp, lerp, smoothstep: glide } = THREE.MathUtils;
const span = (v, from, to) => clamp((v - from) / (to - from), 0, 1);
const ease = (k) => glide(k, 0, 1);

const LEAN = -0.32;
const FLAT = -Math.PI / 2;
const LYING = -1;
const HELD = 0.86;
const PRINT = 0.58;
const TURNING = 0.1;
const PARTING = 0.25;
const AWAY = 0.2;
const LEAVING = 0.55;
const OPEN = 0.84;
const GAP = 0.09;
const FADE = 0.5;
const CRATE = 0.56;
const CELL = 0.52;
const WALL = 1.62;
const SHAPES = ["service", "relay", "warehouse"];

const closing = (commit) => ({ alpha: span(commit, -0.16, -0.04) - span(commit, 0.45, 0.75), gap: 1 - glide(commit, -0.16, 0) + glide(commit, 0.45, 0.75) });
const pulse = (commit) => (commit < 0 ? 0 : 1 - glide(commit, 0.1, 0.4));

const LEGS = {
  hand(routes, at, { age }) {
    routes.at(routes.hand(), at);
    return { alpha: glide(age, 0, 0.35) };
  },
  take(routes, at, { k, age, place }) {
    routes.along(`take${place}`, routes.take(routes.row("outbox", place, -0.1, 0.12)), ease(k), at);
    const up = glide(k, 0, 0.4);
    return { alpha: glide(age, 0, 0.15), scale: lerp(PRINT, 1, up), lean: lerp(FLAT, LEAN, up) };
  },
  send(routes, at, { k }) {
    routes.along("send", routes.send(), ease(k), at);
  },
  broker(routes, at) {
    routes.at(routes.start(), at);
  },
  deliver(routes, at, { k, age, waits, place, kept }) {
    if (waits) routes.along("knock", routes.knock(kept), ease(k), at);
    else routes.along(`deliver${place}`, routes.deliver(place, kept), ease(k), at);
    if (!kept) return null;
    const up = glide(k, 0, 0.3);
    return { alpha: glide(age, 0, 0.15), scale: lerp(0.9, 1, up), lean: lerp(LYING, LEAN, up) };
  },
  door(routes, at) {
    routes.at(routes.door(), at);
  },
  enter(routes, at, { k, next }) {
    routes.along("enter", routes.enter(next), ease(k), at);
  },
  aside(routes, at, { k, age }) {
    routes.along("aside", routes.aside(), glide(age, 0, 0.6), at);
    return { alpha: 1 - glide(k, 0.75, 1) };
  },
};

export class Look {
  constructor(scene, model, compile) {
    this.model = model;
    this.compile = compile;
    this.ready = false;
    this.stage = new Stage(scene);
    this.debris = new Debris(scene);
    this.routes = new Routes(model);
    this.spots = Array.from({ length: 3 }, () => new THREE.Vector3());
  }

  setTheme() {
    this.stage.setTheme();
    this.debris.setTheme();
  }

  prepare() {
    this.ready = true;
    this.stage.prepare();
    this.compile();
  }

  hide(turn = 0) {
    this.stage.begin(turn);
    this.debris.begin();
  }

  draw(pose) {
    if (!this.ready) this.prepare();
    this.hide(this.model("db")?.group.rotation.y);
    this.levels = { order: 0, row: 0, message: 0, left: 0, right: 0 };
    this.breaks = pose?.breaks ?? {};
    this.boxes = pose?.boxes;
    this.waitsFor = pose?.asks?.waitsFor;
    this.numbers = pose?.processed ?? [];
    for (const order of pose?.orders ?? []) this.order(order);
    if (pose?.asks) this.asks(pose);
    for (const id of SHAPES) this.shape(id);
    this.list(pose ?? { orders: [], processed: [] });
  }

  list({ orders, processed, second = false }) {
    const known = orders.find(({ message }) => message?.again && ["door", "aside"].includes(message.leg));
    const { n: open, number } = orders.find((order) => order.number) ?? {};
    const { leg, age, k } = (known?.kept && known.message) || {};
    this.model("warehouse")?.read(processed, known?.n ?? null, {
      open,
      level: number?.commit < 0 ? glide(number.age, 0, 0.25) * (1 - span(number.gone, 0, FADE)) : 0,
      pulse: number ? pulse(number.commit) : 0,
      second,
      asked: leg === "door" ? glide(age, 0, 0.15) * (1 - glide(k, 0.8, 1)) : 0,
    });
  }

  asks({ asks: { last, line, look, rule, waitsFor }, orders }) {
    const flash = look ? glide(look.k, 0, 0.1) - glide(look.k, 0.4, 0.8) : 0;
    this.line(line, flash);
    if (look) this.beam(orders.filter(({ place, slide }) => place >= line.to && !slide), line.to, look.k);
    this.model("relay").read({ last, rule, waits: waitsFor.length > 0, flash });
  }

  line({ from, to, age }, flash) {
    const { stage, routes } = this;
    const leaves = to < from;
    const start = leaves ? 0.8 : 0;
    const place = leaves ? (age < LEAVING ? from : to) : lerp(from, to, glide(age, 0, 0.4));
    const alpha = to > from ? 1 : (leaves ? 1 - glide(age, 0, LEAVING) : 0) + glide(age, start, start + 0.25);
    stage.part("line", routes.at(routes.line(place), this.spots[0]), { alpha, shine: lerp(0.8, 1.2, flash) });
  }

  beam(rows, first, k) {
    const { stage, routes } = this;
    const level = 1 - glide(k, 0.75, 1);
    const front = span(k, 0, 0.4) * Math.max(1, rows.length);
    const lit = rows.length ? rows.filter(({ commit }) => commit >= 0).map(({ place }) => [`light${place}`, place]) : [["empty", first]];
    for (const [name, place] of lit) {
      const long = clamp(front - place + first, 0, 1);
      if (long) stage.part(name, routes.at(routes.line(place, GAP), this.spots[0]), { alpha: 0.8 * level, long });
    }
    this.light("left", glide(k, 0, 0.1) * level);
  }

  shape(id) {
    const shape = this.model(id);
    if (!shape) return;
    const ages = this.breaks[id] ?? null;
    shape.shock(ages);
    for (const [name, level] of Object.entries(this.levels)) shape.light(name, level);
    if (ages) this.debris.burst(shape.at([0, 1.1, 0.4], this.spots[0]), ages.broke);
  }

  light(name, level) {
    this.levels[name] = Math.max(this.levels[name], level);
  }

  order(order) {
    this.leave = glide(order.slide, 0, LEAVING);
    this.lights(order);
    this.rows(order);
    this.clamp(order);
    if (order.kept !== null) this.kept(order);
    const parcels = order.parcel === null ? order.parcels : [{ age: order.parcel, commit: Infinity, gone: -Infinity }];
    this.mail(order, parcels);
    if (order.record) this.record(order);
    if (order.lost !== null) this.hold("service", `mail${order.place}`, "envelope", { n: order.n }, order.lost);
    this.parcels(order, parcels);
    if (order.parcels.length || order.number) this.saves(order);
    if (order.missing !== null) this.gap(order);
    if (order.stray !== null) this.hole(order);
  }

  kept({ n, place, age, kept, ack, acked }) {
    const { stage, routes } = this;
    const [at] = this.spots;
    const alpha = glide(Math.min(age, kept), 0, 0.35) * (1 - glide(acked, 0.2, 0.6));
    stage.put(`kept${place}`, "kept", { n }, routes.at(routes.kept(), at), { alpha, lean: LYING });
    stage.put(`slot${place}`, "slot", {}, routes.at(routes.slot(), at), { alpha, lean: LEAN });
    if (!ack && acked === null) return;
    routes.along("ack", routes.ack(), ease(ack?.k ?? 1), at);
    stage.put(`ack${place}`, "ack", {}, at, { alpha: ack ? glide(ack.age, 0, 0.12) : alpha, lean: LEAN });
  }

  saves({ n, place, parcels, number }) {
    const { places, cells } = this.model("warehouse").spots;
    const parcel = parcels.at(-1);
    if (parcel?.commit === number?.commit) return this.brace("Tall", parcel.commit, -WALL, WALL);
    if (parcel) {
      const [x] = places[place + parcels.length - 1];
      this.brace("Parcel", parcel.commit, x - CRATE, x + CRATE);
    }
    if (!number) return;
    const cell = cells[this.numbers.includes(n) ? this.numbers.indexOf(n) : this.numbers.length];
    this.brace("Number", number.commit, cell - CELL, cell + CELL);
  }

  brace(kind, commit, left, right) {
    const { alpha, gap } = closing(commit);
    const [at] = this.spots;
    for (const [name, x] of [["left", left - 0.35 * gap], ["right", right + 0.35 * gap]]) this.stage.part(name + kind, this.model("warehouse").at([x, 0, 0], at), { alpha });
  }

  lights({ age, fly, message, record }) {
    const on = (since) => glide(since, 0, 0.2);
    this.light("order", 1 - span(age, 0, 0.6));
    this.light("row", on(age) * (1 - glide(fly, 0, 0.25)));
    if (message?.leg === "hand") this.light("message", on(message.age));
    if (message?.leg === "take") this.light("left", on(message.age));
    if (message?.leg === "send") {
      for (const name of ["left", "message"]) this.light(name, 1 - glide(message.k, 0.1, 0.35));
      this.light("right", glide(message.k, 0.1, 0.3) - glide(message.k, 0.55, 0.8));
    }
    if (record) this.light("left", on(record.age) * (1 - glide(record.k, 0.25, 0.5)));
  }

  rows({ n, place, age, fly, dock, commit, gone, recorded }) {
    const { stage, routes } = this;
    const [at, spot, down] = this.spots;
    const open = commit < 0;
    const alpha = glide(age, 0, 0.35) * (1 - this.leave) * (1 - span(gone ?? 0, 0, FADE));
    const scale = lerp(HELD, 1, ease(fly));
    const fall = glide(dock, 0, 0.16);
    const both = Boolean(this.model("relay"));
    const awaited = Boolean(this.waitsFor?.includes(place));
    const thin = this.waitsFor && !awaited ? lerp(OPEN, 0.5, fall - glide(commit, -0.16, 0)) : OPEN;
    if (open) routes.along(`save${place}`, routes.save(place), ease(fly), at);
    if (open && both) stage.part(`tray${place}`, at, { alpha: alpha * (1 - span(dock, 0.02, 0.2)), scale });
    for (const table of both ? ["orders", "outbox"] : ["orders"]) {
      const sent = table === "outbox" && recorded !== null;
      routes.at(routes.row(table, place, 0, sent ? 0.02 : 0.045), down);
      if (open) locate(this.model("db").row(table, place)[0] * scale, 0, 0, stage.turn, at, spot).lerp(down, fall);
      else locate(0, 0, -AWAY * this.leave, stage.turn, down, spot);
      stage.put(`${table}${place}`, "row", { n, open, awaited, sent, message: table === "outbox", boxed: this.boxes }, spot, { alpha: alpha * (open ? thin : 1), scale });
    }
  }

  clamp({ place, commit }) {
    const { alpha, gap } = closing(commit);
    const [x, , z] = this.model("db").row("orders", place);
    const both = this.model("relay") ? "Both" : "";
    const reach = 1.04 - x + 0.45 * gap;
    const [at] = this.spots;
    for (const [name, side] of [["left", -1], ["right", 1]]) this.stage.part(name + both, this.model("db").at([side * reach, 1.06, z], at), { alpha });
  }

  mail({ n, place, message, kept }, parcels) {
    const { routes } = this;
    const at = this.spots[0];
    const key = `mail${place}`;
    if (!message) {
      const last = parcels.length - 1;
      if (last < 0 || parcels[last].age >= PARTING) return;
      const k = span(parcels[last].age, 0, PARTING);
      routes.at(routes.entry(place + last), at);
      this.envelope(key, { n }, at, { alpha: 1 - k, scale: 1 - 0.5 * k, lean: LEAN, again: last > 0 });
      return;
    }
    const { leg, k, age, again, waits } = message;
    if (leg === "hand" && this.breaks.service?.broke >= TURNING) return this.hold("service", key, "envelope", { n }, null);
    this.envelope(key, { n }, at, { alpha: 1, scale: 1, lean: LEAN, again, ...LEGS[leg](routes, at, { k, age, waits, place, kept: kept !== null, next: place + parcels.length }) });
  }

  envelope(key, facts, at, { again, ...pose }) {
    const { stage } = this;
    const corner = this.spots[1];
    stage.put(key, "envelope", facts, at, pose);
    if (!again) return;
    const { alpha, scale } = pose;
    stage.put(`${key}twin`, "twin", {}, locate(0.15 * scale, 0.13 * scale, -0.16 * scale, stage.turn, at, corner), pose);
    stage.sign(`${key}same`, "same", locate(0.63 * scale, 0.45 * scale, 0.1, stage.turn, at, corner), { alpha, scale: 0.62 * scale });
  }

  hold(id, key, kind, facts, lost) {
    const { stage, routes } = this;
    const [at, corner] = this.spots;
    const [size, from] = kind === "envelope" ? [ENVELOPE, routes.hand()] : [CHECK, routes.note()];
    const { broke, back } = this.breaks[id];
    const alpha = span(-back, 0, 0.4);
    const down = glide(lost ?? 0, 0.2, 0.7);
    const grow = span(broke, TURNING, TURNING + 0.18);
    routes.at(from, at);
    if (lost === null || lost < TURNING) stage.put(key, kind, { ...facts, lost: true }, at, { lean: LEAN });
    else this.debris.shatter(at, lost - TURNING, { size, floor: at.y - size[1] / 2, lean: LEAN, turn: stage.turn, alpha });
    locate(lerp(size[0] / 2, 0, down), lerp(size[1] / 2, 0.25, down), 0.1, stage.turn, at, corner);
    stage.sign(`${key}cross`, "fail", corner, { alpha, scale: (0.35 + size[0] * 0.3) * (1 + 0.25 * Math.sin(Math.PI * grow)) * grow });
  }

  record({ place, record }) {
    const { stage, routes } = this;
    const { k, age, lost } = record;
    const key = `record${place}`;
    if (k === 0 && this.breaks.relay?.broke >= TURNING) return this.hold("relay", key, "check", {}, lost);
    const fly = ease(k);
    routes.along(key, routes.record(routes.row("outbox", place, 0.63, 0.1)), fly, this.spots[0]);
    stage.put(key, "check", {}, this.spots[0], { alpha: glide(age, 0, 0.15), scale: lerp(0.6, 1, glide(age, 0, 0.15)) * lerp(1, 0.85, glide(fly, 0.7, 1)), lean: lerp(LEAN, FLAT, glide(fly, 0.7, 1)) });
  }

  parcels({ n, place }, parcels) {
    const { stage, routes } = this;
    const [floor, at] = this.spots;
    const back = -AWAY * this.leave;
    for (const [i, { age, commit, gone }] of parcels.entries()) {
      const key = `parcel${place + i}`;
      const open = commit < 0;
      const k = span(age, 0, 0.35);
      const pop = 1 + 0.12 * Math.sin(Math.PI * k) * (1 - k);
      const alpha = Math.min(1, k * 2) * (1 - this.leave) * (1 - span(gone, 0, FADE));
      routes.at(routes.place(place + i), floor);
      stage.put(key, "parcel", { n, open, pulse: Math.round(8 * pulse(commit)) / 8 }, locate(0, 0, back, stage.turn, floor, at), { alpha, scale: lerp(0.6, 1, ease(k)) * pop });
      if (i) stage.sign(`${key}same`, "doubled", locate(0.4, 0.86, 0.46 + back, stage.turn, floor, at), { alpha, scale: 0.5 });
    }
  }

  gap({ n, place, missing }) {
    const { stage, routes } = this;
    const [floor, at] = this.spots;
    routes.at(routes.place(place), floor);
    stage.put(`gap${place}`, "gap", { n }, locate(0, 0.48, 0.46 - AWAY * this.leave, stage.turn, floor, at), { alpha: glide(missing, 0, 0.5) * (1 - this.leave) });
  }

  hole({ n, place, stray }) {
    const { stage, routes } = this;
    const [at] = this.spots;
    stage.put(`hole${place}`, "gap", { n }, routes.at(routes.row("orders", place, 0, 0.03), at), { alpha: glide(stray, 0.1, 0.6) * (1 - this.leave), scale: 1.35, lean: FLAT });
  }
}
