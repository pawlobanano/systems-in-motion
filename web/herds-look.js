import * as THREE from "three";
import { CROSS } from "./herd-moment.js";
import { HerdWays } from "./herds-ways.js";
import { ORDER, STAND, podium } from "./podium.js";
import { card, disc } from "./shape.js";
import { Stage } from "./stage.js";

const { lerp, smoothstep: glide } = THREE.MathUtils;
const ease = (k) => glide(k, 0, 1);

const LEAN = -0.3;
const FACING = Math.PI / 4;
const SLOPE = -0.6;
const HOP = 0.25;
const HOLD = 0.3;
const FRAME = 0.4;
const UNIT = 0.15;
const THIN = 0.08;
const TALL = { list: 1.6, own: 1.15, order: 1 };
const AWAY = { list: 0.64, own: 0.64, order: 1 };
const WIDE = { list: 1.4, own: 1.6, order: 1 };
const LARGE = 1.3;
const BEHIND = -0.42;
const SHOWS = 0.2;
const SINKS = 0.6;
const RISES = 0.1;
const STOOD = [0, 0, 0];
const INK = "#1a1c22";
const UP = THREE.Object3D.DEFAULT_UP;
const SIGN = { same: 0.56, hung: 0.56, expired: 0.7, late: 0.66 };

const SET = {
  cards: {
    ask: { geometry: card(1.4, 1.6, 0.07, 0.07), glow: 0.25 },
    podium: { geometry: podium(), glow: 0.2 },
    gone: { geometry: new THREE.PlaneGeometry(1.4, 1.6), glow: 0.9, flat: true },
    own: { geometry: card(1.6, 1.15, 0.08, 0.07), glow: 0.2 },
    order: { geometry: disc(0.5), glow: 0.2 },
    wait: { geometry: new THREE.PlaneGeometry(1, 0.42), glow: 0.35, flat: true },
    life: { geometry: new THREE.PlaneGeometry(1, 0.42), glow: 0.35, flat: true },
  },
  parts: {},
  signs: Object.keys(SIGN),
  glyphs: { same: INK, hung: INK },
  skins: () => ({}),
  tint() {},
};

const quick = (k) => Math.round(k * 60) / 60;

export class HerdsLook {
  constructor(scene, model, compile) {
    this.model = model;
    this.compile = compile;
    this.ready = false;
    this.stage = new Stage(scene, SET);
    this.ways = new HerdWays(model);
    this.spots = Array.from({ length: 2 }, () => new THREE.Vector3());
  }

  setTheme() {
    this.stage.setTheme();
  }

  hide(turn = 0) {
    this.stage.begin(turn);
  }

  draw(pose) {
    if (!this.ready) {
      this.ready = true;
      this.stage.prepare();
      this.compile();
    }
    this.hide(this.model("db").group.rotation.y);
    this.model("db").read(pose);
    this.model("cache").read(pose.shelf, pose.bar ? UNIT * pose.shelf.long : 0);
    this.shelf(pose.shelf);
    pose.waits.forEach(({ wait, left }, i) => this.stage.put(`wait ${i}`, "wait", { wait: quick(wait), left: quick(left) }, this.ways.at(this.ways.wait(i), this.spots[0]), { lean: SLOPE }));
    for (const thing of pose.things) this.thing(thing);
    pose.stops.forEach(({ place, age }) => this.stop(place, age));
  }

  stop(place, age) {
    const at = this.ways.at(this.ways.bay(place, (TALL.list * this.model("db").room) / 2), this.spots[0]);
    this.stage.sign(`expired ${place}`, "expired", at, { scale: SIGN.expired * glide(age, 0, SHOWS) * glide(CROSS - age, 0, SHOWS) });
  }

  shelf({ state, name, was, age, life, spare, long }) {
    const { stage, ways } = this;
    const [at, from] = this.spots;
    const k = ease(Math.min(1, age / FRAME));
    const { long: wide } = this.model("cache");
    if (wide) stage.put("life", "life", { life: quick(life), spare: spare === null ? null : quick(spare), long }, ways.at(ways.bar(), at), { wide });
    const blank = state === "empty" ? k : was?.state === "empty" ? 1 - k : 0;
    stage.put("gone", "gone", {}, ways.at(ways.gone(), at), { alpha: blank, scale: LARGE });
    const enters = Boolean(was) && state === "fresh";
    if (was?.name && state !== "old") this.solid("shelf before", { name: was.name, old: was.state === "old" ? 1 : 0 }, ways.at(ways.shelf(), at), { scale: LARGE, tall: 1 - k / SINKS });
    if (state === "empty") return;
    if (enters) ways.along("enter", [ways.dock(0), ways.shelf()], k, from);
    this.solid("shelf", { name, old: state === "old" ? k : 0 }, enters ? from : ways.at(ways.shelf(), at), { scale: enters ? lerp(AWAY.list, LARGE, k) : LARGE });
  }

  solid(key, { name, old = 0, lit = 1 }, foot, { scale, tall = 1, alpha = 1, sunk = STOOD }) {
    this.stage.put(key, "podium", { name, old: quick(old), lit: quick(lit) }, foot.setY(foot.y + (TALL.list / 2) * scale * tall), { scale, tall, alpha, sunk });
  }

  list({ key, face, turn, name, fill }, bay, scale, alpha) {
    const { stage, ways } = this;
    const [at, foot] = this.spots;
    const answer = ease(turn);
    if (answer < 1) {
      const tall = 1 - answer;
      foot.set(0, (TALL.list / 2) * scale * (tall - 1), BEHIND * bay).applyAxisAngle(UP, stage.turn).add(at);
      stage.put(`${key} ask`, "ask", {}, foot, { lean: lerp(LEAN, 0, bay), scale, tall, alpha });
    }
    const low = fill ? STAND * (1 - glide(fill, 0, RISES)) : 0;
    this.solid(key, { name: face === "ask" ? null : name, old: face === "old" ? 1 : 0, lit: fill ? answer : 1 }, foot.copy(at).setY(at.y - (TALL.list / 2 + low) * scale), { scale, tall: fill ? 1 : answer, alpha, sunk: fill ? ORDER.map((turn) => 1 - glide(3 * fill, turn, turn + 1)) : STOOD });
  }

  path({ key, kind, leg, k, age, hops, place, waits, line, spot, slot }) {
    const { ways } = this;
    const small = (TALL[kind] * AWAY[kind]) / 2;
    const half = (TALL[kind] * this.model("db").room) / 2;
    const home = kind === "order" ? () => ways.door(small) : () => ways.slot(slot, small);
    const desk = kind === "list" ? () => (slot === undefined ? ways.out(small) : spot === undefined ? ways.front(small) : ways.ledge(spot, small)) : home;
    const side = kind === "list" ? 1 : -1;
    const goal = () => (waits ? ways.row(line, small) : ways.bay(place, half));
    const down = () => [ways.down(desk(), side, goal(), waits), ease(k), waits ? 0 : 1];
    const legs = {
      rest: () => [[home()], 0, 0],
      walk: () => (kind === "list" ? [ways.ask(small, desk()), ease(k), 0] : down()),
      ledge: () => [[desk()], 0, 0],
      down,
      row: () => [[ways.row(line, small)], 0, 0],
      bay: () => (hops && age < HOP ? [ways.hop(line, place, half), ease(age / HOP), 1] : [[ways.bay(place, half)], 0, 1]),
      up: () => [ways.up(place, half, 1, ways.dock(small)), ease(k), -1],
      back: () => (kind === "list" ? [ways.serve(place === undefined ? desk() : ways.dock(small), slot, small), glide(k, spot === undefined && place === undefined ? 0 : HOLD, 1), 0] : [ways.up(place, half, -1, home()), ease(k), -1]),
      rail: () => [[home()], 0, 0],
    };
    const [points, share, grows] = legs[leg]();
    if (points.length > 1) ways.along(`${key} ${leg}`, points, share, this.spots[0]);
    else ways.at(points[0], this.spots[0]);
    return points.length === 1 ? grows : grows > 0 ? share : grows < 0 ? 1 - share : 0;
  }

  thing(thing) {
    const { key, kind, face, turn, name, late, same, hung, gone, leg, k, age, slot } = thing;
    const { stage } = this;
    const [at, over] = this.spots;
    const bay = this.path(thing);
    const { room } = this.model("db");
    const scale = lerp(AWAY[kind], room, bay);
    const alpha = (1 - gone) * (leg === "walk" && kind !== "own" ? glide(k, 0, 0.15) : slot === undefined && leg === "down" ? glide(k, 0, 0.3) : 1);
    const leaves = leg === "up" ? 1 - glide(k, 0.6, 1) : late !== null && leg === "bay" ? 1 - ease(age / HOP) : 1;
    if (kind === "list") this.list(thing, bay, scale, alpha);
    else {
      const shown = turn < 0.5 ? "ask" : face;
      const wide = Math.max(THIN, Math.abs(Math.cos(Math.PI * turn)));
      stage.put(key, kind, { face: shown, ...(kind === "own" ? { name } : { late: late === null ? 0 : quick(glide(late, 0, SHOWS) * leaves) }) }, at, { lean: LEAN, yaw: kind === "order" ? (FACING - stage.turn) / 2 : 0, wide, scale, alpha });
    }
    for (const [mark, since] of Object.entries({ same, late, hung })) {
      if (since === null) continue;
      const [aside, above] = stage.turn || mark === "hung" ? [0.05, 0.06] : [0.2, 0.26];
      over.set((mark === "hung" ? -1 : 1) * ((WIDE[kind] * scale) / 2 + aside), (TALL[kind] * scale) / 2 + above, 0.1 + (kind === "list" ? BEHIND * bay : 0)).applyAxisAngle(UP, stage.turn).add(at);
      stage.sign(`${mark} ${key}`, mark, over, { scale: SIGN[mark] * glide(since, 0, SHOWS) * (mark === "hung" && leg === "up" ? 1 - glide(k, 0, 0.3) : leaves) });
    }
  }
}
