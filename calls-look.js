import * as THREE from "three";
import { Ways } from "./calls-ways.js";
import { paint, repaint } from "./desk-kit.js";
import { COLORS, glow, look } from "./kit.js";
import { card, disc, drum, plate } from "./shape.js";
import { Stage } from "./stage.js";

const { clamp, smoothstep: glide } = THREE.MathUtils;
const span = (v, from, to) => clamp((v - from) / (to - from), 0, 1);
const ease = (k) => glide(k, 0, 1);
const turned = (wide) => (wide < 0 ? Math.min(-0.08, wide) : Math.max(0.08, wide));
const RAMP = 0.25;
const stroll = (k) => (k < RAMP ? k ** 2 / 2 : k > 1 - RAMP ? RAMP * (1 - RAMP) - (1 - k) ** 2 / 2 : RAMP * (k - RAMP / 2)) / RAMP / (1 - RAMP);

const LEAN = -0.32;
const SLOPE = -0.71;
const FLY = 0.3;
const SHIFT = 0.25;
const SEAT = 0.25;
const OWN = 0.6;
const SHOULDER = 0.64;
const TURN = 0.25;

function tag(w, h) {
  const [x, y] = [w / 2, h / 2];
  const shape = new THREE.Shape().moveTo(-x, -y).lineTo(x * SHOULDER, -y).lineTo(x, 0).lineTo(x * SHOULDER, y).lineTo(-x, y);
  return plate(shape.closePath(), w, h, 0.1);
}

const COLLAR = [[0.36, -0.6], [0.36, -0.03], [0.33, 0], [0.27, 0], [0.25, -0.02], [0.25, -0.1]].map((point) => new THREE.Vector2(...point));
const facing = (geometry) => geometry.rotateX(Math.PI / 2);

const SET = {
  cards: {
    price: { geometry: tag(1.5, 1), glow: 0.2 },
    status: { geometry: disc(0.55), glow: 0.2 },
    bar: { geometry: card(1.56, 0.34, 0.06, 0.06), glow: 0.7, flat: true },
    result: { geometry: card(0.6, 0.6, 0.05, 0.05), glow: 0.4, flat: true },
  },
  parts: { dot: new THREE.SphereGeometry(0.19, 20, 14), collar: facing(new THREE.LatheGeometry(COLLAR, 48)), well: facing(drum(0.25, 0.02, -0.09)) },
  signs: ["fail", "rejected", "late"],
  skins: () => ({ dot: glow(COLORS.req), collar: paint("steel"), well: paint("pit") }),
  tint: ({ dot, collar, well }) => {
    repaint(collar, well);
    dot.emissive.set(look.line);
    dot.emissiveIntensity = 1.5;
  },
};

export class CallsLook {
  constructor(scene, model, compile) {
    this.model = model;
    this.compile = compile;
    this.ready = false;
    this.stage = new Stage(scene, SET);
    this.ways = new Ways(model);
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
    this.hide(this.model("carrier").group.rotation.y);
    this.model("carrier").read(pose);
    this.ways.see(pose.copies);
    pose.copies.forEach((copy) => this.copy(copy, pose));
    pose.things.forEach((thing, i) => this.thing(thing, i));
    for (const dot of pose.dots) this.dot(dot);
    for (const { id, free } of pose.copies) if (free !== null) this.socket(id, free && pose.dots.every(({ copy }) => copy !== id));
  }

  copy({ id, guard, places, ...breaker }, { things }) {
    const own = things.filter(({ copy, leg }) => copy === id && leg === "place");
    this.model(id).read({
      taken: places.map(Boolean),
      asked: places.map((_, i) => {
        const { age } = own.find(({ kind, place }) => kind === "status" && place === i) ?? {};
        return age === undefined ? 0 : glide(age, 0, 0.15) * (1 - glide(age, OWN - 0.15, OWN));
      }),
    });
    if (guard) this.breaker(guard, id, breaker);
  }

  bar({ copy: id, place, leg, age = Infinity, k = 0, left, over, sign }) {
    const { stage, ways } = this;
    const at = ways.at(ways.time(id, place), this.spots[1]);
    const fails = sign?.mark === "fail";
    const stays = (fails ? 1 : 1 - glide(over ?? 0, 0, 0.2)) * (leg === "back" ? 1 - span(k, 0, TURN) : 1);
    stage.put(`bar ${id} ${place}`, "bar", { left: Math.round(left * 40) / 40 }, at, { lean: SLOPE, alpha: stays * glide(age, 0, 0.15) });
    if (fails) stage.sign(`fail ${id} ${place}`, "fail", at, { scale: 0.62 * stays * glide(sign.age, 0, 0.12) });
  }

  socket(id, rests) {
    const { stage, ways } = this;
    const [at] = this.spots;
    ways.at(ways.socket(id), at);
    for (const part of ["collar", "well"]) stage.part(part, at, { lean: SLOPE }, `${part} ${id}`);
    if (rests) stage.part("dot", at, {}, `rest ${id}`);
  }

  breaker(guard, id, { lift, says, state, row, was, fell, from, why, age, clock }) {
    const { stage, ways } = this;
    const flies = ["mark", "opens"].includes(why) && age < FLY;
    const ends = ["again", "closes"].includes(why) && age < FLY;
    this.model(guard).read({
      lift,
      says,
      row: flies || ends ? was : row,
      shift: flies && fell !== null ? Math.round(12 * glide(age, 0, SHIFT)) / 12 : 0,
      flash: why === "opens" ? Math.round(6 * (glide(age, 0.28, 0.36) - glide(age, 0.46, 0.6))) / 6 : 0,
      clock: state === "open" && lift === 1 ? Math.ceil(48 * clock) / 48 : null,
      trial: state === "half-open",
      sign: ends ? why === "closes" : null,
    });
    if (!flies) return;
    ways.along(`mark ${id}`, ways.mark(id, from, ways.cell(guard, row.length - 1)), ease(age / FLY), this.spots[0]);
    stage.put(`mark ${id}`, "result", { good: row.at(-1) }, this.spots[0], { lean: SLOPE, alpha: glide(age, 0, 0.06) });
  }

  thing(thing, i) {
    const { kind, copy: id, place, slot, waits, line, leg, k, age, face, sign, late, trial, left, gone = 0 } = thing;
    const { stage, ways } = this;
    const [at] = this.spots;
    const half = kind === "price" ? 0.55 : 0.6;
    const key = `${kind} ${i}`;
    const pose = { lean: LEAN };
    const legs = {
      walk: () => {
        ways.along(key, ways.come(id, half, line, waits ? [ways.step(id, half, line)] : ways.sit(id, place, half)), stroll(k), at);
        pose.alpha = glide(k, 0, 0.12);
      },
      outside: () => ways.at(ways.step(id, half, line), at),
      place: () => {
        if (waits && age < SEAT) ways.along(`${key} in`, [ways.step(id, half, line), ...ways.sit(id, place, half)], ease(age / SEAT), at);
        else ways.at(ways.bay(id, place, half), at);
      },
      back: () => {
        ways.along(`${key} back`, ways.leave(id, place, slot, half), stroll(k), at);
        pose.wide = turned(Math.cos(Math.PI * span(k, 0, TURN)));
      },
      buyer: () => {
        ways.at(ways.rail(slot, half), at);
        pose.alpha = 1 - gone;
        pose.wide = -1;
      },
    };
    legs[leg]();
    const shown = leg === "back" && k < TURN / 2 ? "ask" : face;
    stage.put(key, kind, kind === "status" ? { face: shown } : { face: shown, trial }, at, pose);
    if (late !== null) this.late(key, at, half, glide(late, 0, 0.15) * (leg === "place" ? 1 - glide(age, 0, 0.15) : 1));
    if (left !== null && ["place", "back"].includes(leg)) this.bar(thing);
    if (sign?.mark === "refused") this.refusal(id, key, at, half, sign, leg === "back" ? 1 - span(k, 0, TURN) : 1);
  }

  late(key, at, half, share) {
    const over = this.spots[1].copy(at);
    over.y += half;
    this.stage.sign(`late ${key}`, "late", over, { scale: 0.66 * share });
  }

  refusal(id, key, at, half, { full, age }, stays) {
    const { stage, ways } = this;
    const [stop, size] = full ? [ways.socket(id), 0.5] : [ways.posts(id)[0], 0.7];
    const over = this.spots[1].copy(at);
    over.y += half + 0.1;
    stage.sign(`refused ${key}`, "rejected", over, { scale: 0.62 * stays * glide(age, 0.05, 0.2) });
    if (age < 0.35) stage.sign(`gap ${key}`, "rejected", ways.at(stop, this.spots[1]), { scale: size * glide(age, 0, 0.1) * (1 - glide(age, 0.25, 0.35)) });
  }

  dot({ copy: id, place, leg, k, gone = 0 }) {
    const { stage, ways } = this;
    const [at] = this.spots;
    const name = `dot ${id} ${place}`;
    const { from, left, right, away, limited } = ways.call(id, place);
    const along = (points, share = ease(k)) => ways.along(`${name} ${leg}`, points, share, at);
    const legs = {
      out: () => along([from, left, right, ...away]),
      home: () => along([from, left, right, ...away].toReversed()),
      rest: () => ways.at(away.at(-1), at),
      gap: () => along([from, left], ease(span(k, 0, 0.4)) - ease(span(k, 0.6, 1))),
      hold: () => along([from, left], ease(span(k, 0, 0.7))),
      cross: () => along([left, right, ...away]),
      return: () => along([right, ...away].toReversed()),
      wait: () => ways.at(right, at),
      enter: () => along([right, left, from]),
    };
    legs[leg]();
    const leaves = !limited && ["out", "hold", "gap"].includes(leg) ? glide(k, 0, 0.3) : 1;
    const comes = !limited && ["home", "enter", "gap"].includes(leg) ? 1 - glide(k, 0.7, 1) : 1;
    stage.part("dot", at, { scale: (1 - gone) * leaves * comes }, name);
  }
}
