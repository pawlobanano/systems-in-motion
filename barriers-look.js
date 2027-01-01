import * as THREE from "three";
import { BarrierWays } from "./barriers-ways.js";
import { ORDER, STAND, podium } from "./podium.js";
import { arch, card, disc } from "./shape.js";
import { Stage } from "./stage.js";

const { lerp, smoothstep: glide } = THREE.MathUtils;
const ease = (k) => glide(k, 0, 1);
const quick = (k) => Math.round(k * 60) / 60;

const LEAN = -0.3;
const FLAT = -0.9;
const HOP = 0.25;
const FRAME = 0.4;
const TALL = { list: 1.6, order: 1 };
const WIDE = { list: 1.4, order: 1 };
const AWAY = { list: 0.64, order: 0.8 };
const PAGE = 0.49;
const SHELF = [1.3, 1.05];
const BEHIND = -0.42;
const SHOWS = 0.2;
const SINKS = 0.6;
const RISES = 0.1;
const STOOD = [0, 0, 0];
const INK = "#1a1c22";
const UP = THREE.Object3D.DEFAULT_UP;
const SIGN = { late: 0.66, hung: 0.56, fail: 0.6 };

const SET = {
  cards: {
    ask: { geometry: card(1.4, 1.6, 0.07, 0.07), glow: 0.25 },
    PL: { geometry: card(1.4, 1.6, 0.07, 0.07), glow: 0.25, face: "tongue" },
    EN: { geometry: arch(1.4, 1.6, 0.07), glow: 0.25, face: "tongue" },
    podium: { geometry: podium(), glow: 0.2 },
    refusal: { geometry: card(1.4, 1.6, 0.07, 0.07), glow: 0.2 },
    order: { geometry: disc(0.5), glow: 0.2 },
    letter: { geometry: card(1, 0.7, 0.06, 0.05), glow: 0.2 },
    gone: { geometry: new THREE.PlaneGeometry(1.4, 1.6), glow: 0.9, flat: true },
    hold: { geometry: new THREE.PlaneGeometry(0.92, 0.26), glow: 0.35, flat: true },
    plaque: { geometry: card(0.9, 0.56, 0.07, 0.05), glow: 0.2 },
    pair: { geometry: card(1.5, 0.56, 0.07, 0.05), glow: 0.2 },
  },
  parts: {},
  signs: Object.keys(SIGN),
  glyphs: { hung: INK },
  skins: () => ({}),
  tint() {},
};

export class BarriersLook {
  constructor(scene, model, compile) {
    this.model = model;
    this.compile = compile;
    this.ready = false;
    this.stage = new Stage(scene, SET);
    this.ways = new BarrierWays(model);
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
    for (const id of ["db", "pages", "app", "guard"]) this.model(id)?.read(pose);
    pose.shelf.forEach((list, i) => this.shelf(list, i, pose.shelf.length));
    pose.pages.forEach((page, lane) => this.page(page, lane));
    if (pose.message) this.message(pose.message);
    if (pose.patience) this.wait("patience", pose.patience.lane, pose.patience);
    if (this.model("guard")?.plates) this.plates(pose.split);
    for (const thing of pose.things) this.thing(thing);
  }

  at(spot) {
    return this.ways.at(spot, this.spots[0]);
  }

  wait(key, lane, { left }) {
    this.stage.put(key, "hold", { left: quick(Math.max(0, left)) }, this.at(this.ways.bar(lane)), { lean: FLAT });
  }

  plates(split) {
    for (const [word, x] of split ? [["EN", -1.3], ["PL", 1.3]] : [["PL + EN", 0]]) {
      this.stage.put(`plate ${x}`, split ? "plaque" : "pair", { word }, this.at(["guard", [x, 0.26, 1.45]]), { lean: LEAN });
    }
  }

  message({ leg, k, age }) {
    const { stage, ways } = this;
    if (leg === "way") ways.along("notice", ways.notice(), ease(k), this.spots[0]);
    else this.at(ways.tray());
    stage.put("letter", "letter", {}, this.spots[0], { lean: LEAN });
    if (leg !== "lands") return;
    for (let lane = 0; lane < 6; lane++) stage.put(`letter ${lane}`, "letter", {}, this.at(ways.over(lane)), { lean: LEAN, scale: 0.62 * glide(age, 0, SHOWS) });
  }

  page({ face, name, turn, wrong }, lane) {
    const { stage, ways } = this;
    const [at] = this.spots;
    this.solid(`page ${lane}`, { name, old: face === "old" ? turn : 0 }, this.at(ways.window(lane)), { scale: PAGE });
    if (wrong === null) return;
    this.at(ways.window(lane, 0.45));
    stage.sign(`fail ${lane}`, "fail", at, { scale: SIGN.fail * glide(wrong, 0, SHOWS) });
  }

  shelf({ state, name, was, age }, i, all) {
    const { stage, ways } = this;
    const scale = SHELF[all - 1];
    const k = was ? ease(Math.min(1, age / FRAME)) : 1;
    const fresh = state === "fresh";
    const spot = all > 1 ? i + 1 : 0;
    stage.put(`gone ${i}`, "gone", {}, this.at(ways.gone(spot)), { alpha: fresh ? 1 - k : k, scale });
    if (fresh || k < 1) this.solid(`shelf ${i}`, { name }, this.at(ways.shelf(spot)), { scale, tall: fresh ? k : 1 - k / SINKS });
  }

  solid(key, { name, old = 0, lit = 1 }, foot, { scale, tall = 1, sunk = STOOD }) {
    this.stage.put(key, "podium", { name, old: quick(old), lit: quick(lit) }, foot.setY(foot.y + (TALL.list / 2) * scale * tall), { scale, tall, sunk });
  }

  list({ key, face, turn, name, fill, tongue }, bay, scale, alpha) {
    const { stage } = this;
    const [at, foot] = this.spots;
    const answer = ease(turn);
    if (answer < 1) {
      const tall = 1 - answer;
      foot.set(0, (TALL.list / 2) * scale * (tall - 1), BEHIND * bay).applyAxisAngle(UP, stage.turn).add(at);
      stage.put(`${key} ask`, tongue ?? "ask", tongue ? { tongue } : {}, foot, { lean: lerp(LEAN, 0, bay), scale, tall, alpha });
    }
    if (face === "503" || face === "error") return stage.put(`${key} refusal`, "refusal", { word: face === "503" ? "503" : "✕" }, at, { lean: LEAN, scale, tall: answer, alpha });
    const low = fill ? STAND * (1 - glide(fill, 0, RISES)) : 0;
    this.solid(key, { name: face === "ask" ? null : name, lit: fill ? answer : 1 }, foot.copy(at).setY(at.y - (TALL.list / 2 + low) * scale), { scale, tall: fill ? 1 : answer, sunk: fill ? ORDER.map((turn) => 1 - glide(3 * fill, turn, turn + 1)) : STOOD });
  }

  path({ key, kind, leg, k, age, hops, place, waits, line, lane }) {
    const { ways } = this;
    const small = (TALL[kind] * AWAY[kind]) / 2;
    const half = (TALL[kind] * this.model("db").room) / 2;
    const goal = () => (waits ? ways.row(line, small) : ways.bay(place, half));
    const legs = {
      walk: () => [[ways.window(lane, small), ways.stand(lane, small)], ease(k), 0],
      stand: () => [[ways.stand(lane, small)], 0, 0],
      on: () => [[ways.stand(lane, small), ways.front(lane, small)], ease(k), 0],
      niche: () => [[ways.front(lane, small)], 0, 0],
      past: () => [ways.past(small, goal()), ease(k), waits ? 0 : 1],
      down: () => [ways.down(lane, small, goal(), waits), ease(k), waits ? 0 : 1],
      row: () => [[ways.row(line, small)], 0, 0],
      bay: () => (hops && age < HOP ? [ways.hop(line, place, half), ease(age / HOP), 1] : [[ways.bay(place, half)], 0, 1]),
      up: () => [ways.up(lane, place, half, small), ease(k), -1],
      home: () => [ways.home(lane, small, (TALL.list * PAGE) / 2), ease(k), 0],
      off: () => [[ways.stand(lane, small), ways.window(lane, small)], ease(k), 0],
      back: () => [ways.back(place, half, small), ease(k), -1],
      rail: () => [[ways.door(small)], 0, 0],
    };
    const [points, share, grows] = legs[leg]();
    if (points.length > 1) ways.along(`${key} ${leg}`, points, share, this.spots[0]);
    else ways.at(points[0], this.spots[0]);
    return points.length === 1 ? grows : grows > 0 ? share : grows < 0 ? 1 - share : 0;
  }

  thing(thing) {
    const { key, kind, face, turn, late, hung, hold, leg, k, age, lane, gone = 0 } = thing;
    const { stage } = this;
    const [at, over] = this.spots;
    if (hold) this.wait(`${key} hold`, lane, hold);
    const bay = this.path(thing);
    const scale = leg === "home" ? lerp(AWAY.list, PAGE, ease(k)) : lerp(AWAY[kind], this.model("db").room, bay);
    const alpha = (1 - gone) * (["walk", "past"].includes(leg) ? glide(k, 0, 0.15) : 1);
    const leaves = late !== null && leg === "bay" ? 1 - ease(age / HOP) : 1;
    if (kind === "list") this.list(thing, bay, scale, alpha);
    else stage.put(key, "order", { face: turn < 0.5 ? "ask" : face, late: late === null ? 0 : quick(glide(late, 0, SHOWS) * leaves) }, at, { lean: LEAN, scale, alpha });
    for (const [mark, since] of Object.entries({ late, hung })) {
      if (since === null) continue;
      over.set((mark === "hung" ? -1 : 1) * ((WIDE[kind] * scale) / 2 + 0.05), (TALL[kind] * scale) / 2 + 0.06, 0.1 + (kind === "list" ? BEHIND * bay : 0)).applyAxisAngle(UP, stage.turn).add(at);
      stage.sign(`${mark} ${key}`, mark, over, { scale: SIGN[mark] * glide(since, 0, SHOWS) * leaves });
    }
  }
}
