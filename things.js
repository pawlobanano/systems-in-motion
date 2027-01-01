import * as THREE from "three";
import { Look } from "./look.js";
import { Routes } from "./routes.js";

const SEEN = 0.12;
const HALF = 0.43;
const SIZES = { message: 0.95, order: 1.2 };

const idle = () => {};
const quiet = { read: idle, light: idle, shock: idle };
const nothing = { begin: idle, burst: idle, shatter: idle };

function recorder() {
  const found = new Map();
  const keep = (key, at, { alpha = 1, scale = 1 } = {}) => {
    if (Math.min(alpha, scale) > SEEN) found.set(key, { key, at: at.toArray() });
  };
  return {
    turn: 0,
    found,
    begin(turn) {
      this.turn = turn;
      found.clear();
    },
    put: (key, kind, facts, at, pose) => keep(key, at, pose),
    part: (kind, at, pose, key = kind) => keep(key, at, pose),
    sign: idle,
  };
}

function shade(model) {
  const stage = recorder();
  const twins = new Map();
  const twin = (id) => {
    const real = model(id);
    if (real && twins.get(id)?.real !== real) twins.set(id, { real, copy: Object.assign(Object.create(real), quiet) });
    return real && twins.get(id).copy;
  };
  const spots = Array.from({ length: 3 }, () => new THREE.Vector3());
  return Object.assign(Object.create(Look.prototype), { model: twin, ready: true, stage, spots, debris: nothing, routes: new Routes(twin) });
}

const raised = (found) => found && { ...found, at: [found.at[0], found.at[1] + HALF, found.at[2]] };

function orders(model) {
  const look = shade(model);
  return (pose) => {
    look.draw(pose);
    const { found } = look.stage;
    const boxed = Boolean(model("relay"));
    return pose.orders.flatMap(({ n, place, parcels }) => {
      const mail = found.get(`mail${place}`);
      const row = found.get(`outbox${place}`) ?? found.get(`orders${place}`);
      const sent = mail ?? raised(found.get(`parcel${place + Math.max(0, parcels.length - 1)}`));
      const message = { n: 2 * n, count: n, kind: "message", form: mail ? "message" : sent ? "parcel" : "row", size: SIZES.message, moves: Boolean(mail), ...(sent ?? (boxed ? row : null)) };
      return boxed ? [message] : [message, { n: 2 * n - 1, count: n, kind: "order", form: "order", size: SIZES.order, ...row }];
    });
  };
}

export function things(run, model) {
  if (!run.scene?.story) return null;
  const find = orders(model);
  const moment = Object.assign(Object.create(run), { opening: false });
  return {
    length: run.length,
    number: (count) => run.number(count - 1),
    at(t) {
      moment.time = t;
      return find(moment.pose()).filter(({ at }) => at);
    },
  };
}
