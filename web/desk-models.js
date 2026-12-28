import * as THREE from "three";
import { makeBreaker } from "./breaker.js";
import { FRONT, PAINTS, TOP, front, hang, paint, plate, repaint, sloped } from "./desk-kit.js";
import { element } from "./dom.js";
import { wear } from "./faces.js";
import { COLORS, ceramic, finish, glow, graphite, locate, look, slate, theme } from "./kit.js";
import { local } from "./lessons/index.js";
import { once } from "./once.js";
import { base } from "./outbox-models.js";
import { block, box, card, drum, join, rim } from "./shape.js";

const FOOT = 0.3;
const PLACES = [-2, -0.15];
const SEAT = 0.2;
const DRUM = [-1.08, TOP, -1.2];
const SOCKET = [0.92, TOP + 0.3, 1.08];
const HATCH = 1.02;
const SILL = 0.94;

const [pad, slot, kraft] = ["pad", "slot", "kraft"].map((key) => paint(key));

function side(points, wide, x) {
  const shape = new THREE.Shape(points.map(([z, y]) => new THREE.Vector2(-z, y)));
  return new THREE.ExtrudeGeometry(shape, { depth: wide, bevelEnabled: false }).rotateY(Math.PI / 2).translate(x - wide / 2, 0, 0);
}

const RAIL = once(() => ({
  shelf: box(3.5, 0.24, 0.72, [0, 0.12, 1.95], 0.06),
  rims: join(...[-0.85, 0.85].map((x) => rim(1.62, 0.6, [x, 0.25, 1.95], 0.05, 0.05))),
}));
const wing = (x) => side([[-0.62, TOP], [-0.62, TOP + 0.42], [0.95, TOP + 0.1], [0.95, TOP]], 0.09, x);
const DESK = once(() => ({
  body: join(
    side([[-1.7, 0], [-1.7, TOP], [FRONT[0], TOP], [FRONT[1], 0]], 7.55, 0.825),
    box(1.72, FOOT, 3.3, [-3.74, FOOT / 2, 0], 0.08),
    block(0.05, 0.13, 2.7, [-4.44, FOOT + 0.5, 0]),
    ...PLACES.flatMap((x) => [0.2, 0.5].map((z) => box(0.9, 0.13, 0.12, [x, TOP + 0.07, z], 0.04))),
  ),
  trim: join(
    ...[FRONT[0], -1.66].map((z) => box(7.6, 0.1, 0.1, [0.82, TOP + 0.01, z], 0.04)),
    ...[-2.95, 4.57].map((x) => box(0.1, 0.1, 2.95, [x, TOP + 0.01, -0.2], 0.04)),
    new THREE.RingGeometry(0.5, 0.62, 48).rotateX(-Math.PI / 2).translate(-3.8, FOOT + 0.012, 0.3),
    ...[-1.35, 1.35].map((z) => new THREE.CylinderGeometry(0.075, 0.09, 0.62, 20).translate(-4.44, FOOT + 0.31, z)),
    ...PLACES.flatMap((x) => [box(1.76, 0.42, 0.09, [x, TOP + 0.21, -0.62], 0.03), wing(x - 0.84), wing(x + 0.84)]),
    ...[0.12, 0.38].map((y) => drum(0.5, 0.2, y).translate(...DRUM)),
  ),
  pads: join(...PLACES.map((x) => block(1.6, 0.02, 1.62, [x, TOP + 0.005, 0.2]))),
  times: join(...PLACES.map((x) => sloped(card(1.72, 0.5, 0.05, 0.08), x, TOP / 2, 0.01))),
  led: block(0.42, 0.09, 0.05, [0, TOP + 0.43, -0.6]),
  core: join(drum(0.46, 0.5, 0.25), drum(0.44, 0.02, 0.5)).translate(...DRUM),
  line: block(0.09, 0.05, 0.62),
}));

const CARRIER = once(() => ({
  plinth: box(3.5, 0.14, 2.9, [0, 0.07, 0.15]),
  body: join(
    box(3, SILL - 0.14, 2.2, [0, (SILL + 0.14) / 2, 0], 0.08),
    ...[-1, 1].map((end) => box(0.4, HATCH + 0.1, 2.2, [end * 1.3, SILL + HATCH / 2, 0], 0.08)),
    box(3, 0.32, 2.2, [0, SILL + HATCH + 0.16, 0], 0.08),
  ),
  room: join(block(2.3, HATCH, 0.05, [0, SILL + HATCH / 2, -0.2]), block(2.3, 0.02, 1.2, [0, SILL + 0.01, 0.4])),
  goods: join(box(0.5, 0.42, 0.44, [-0.68, SILL + 0.22, 0.42]), box(0.62, 0.3, 0.5, [0.6, SILL + 0.16, 0.42])),
  hatch: join(...Array.from({ length: 6 }, (_, i) => box(2.24, HATCH / 6 - 0.02, 0.1, [0, -((i + 0.5) * HATCH) / 6, 0], 0.04))),
  counter: join(
    box(2.7, 0.12, 0.86, [0, 0.9, 1.44]),
    new THREE.CylinderGeometry(0.17, 0.17, 2.5, 24).rotateZ(Math.PI / 2).translate(0, SILL + HATCH + 0.08, 1.12),
    box(0.08, 0.08, 0.4, [1.3, 2.12, 1.22]),
  ),
  lamp: new THREE.SphereGeometry(0.15, 20, 14).translate(1.3, 2, 1.42),
  sign: card(1.9, 1.12, 0.12, 0.1),
  legs: join(...[-0.5, 0.5].map((x) => block(0.1, 0.3, 0.1, [x, -0.66, 0]))),
}));

export function rail(group, id) {
  const pickables = [new THREE.Mesh(RAIL().shelf, slate), new THREE.Mesh(RAIL().rims, ceramic)];
  for (const mesh of pickables) mesh.userData.entity = id;
  group.add(...pickables);
  return {
    pickables,
    ports: [[0, 0, 2.1], [1.3, 0, 0.6]],
    spots: { "rail 0": [-0.85, 0.26, 1.95], "rail 1": [0.85, 0.26, 1.95], door: [0, 0.3, 2.6] },
    at: ([x, y, z], target) => locate(x, y, z, group.rotation.y, group.position, target),
  };
}

function makeDesk(entity) {
  const model = base(entity, {
    name: [0, 0, 0],
    ports: [[-4.4, 0, 0], [0.9, 0, 0]],
    spots: {
      step: [-3.8, FOOT, 0.3],
      ...Object.fromEntries(PLACES.flatMap((x, i) => [[`bay ${i}`, [x, TOP, SEAT]], [`time ${i}`, [x, ...front(TOP / 2, 0.08)]]])),
      drum: DRUM,
      socket: SOCKET,
    },
  });
  const leds = PLACES.map(() => glow(COLORS.ok, 1.6));
  const lines = PLACES.map(() => glow(COLORS.req, 0));
  const lamp = glow(COLORS.req, 0);
  model.add(DESK().body, slate);
  model.add(DESK().trim, ceramic);
  model.add(DESK().pads, pad);
  model.add(DESK().times, slot);
  PLACES.forEach((x, i) => {
    model.add(DESK().led, leds[i]).position.x = x;
    const line = model.add(DESK().line, lines[i]);
    line.position.set((x + DRUM[0]) / 2, TOP + 0.04, -0.93);
    line.rotation.y = i ? -0.9 : 0.9;
  });
  model.add(DESK().core, lamp);
  let facts = { taken: [], asked: [] };
  model.rung = 1.55;
  model.read = (next) => {
    facts = next;
    model.paint();
  };
  model.paint = () => {
    repaint(pad, slot);
    leds.forEach((light, i) => {
      light.emissive.set(facts.taken[i] ? 0x000000 : COLORS.ok).multiplyScalar(look.glow);
      light.color.setHex(facts.taken[i] ? look.down : 0x000000);
    });
    lines.forEach((light, i) => {
      light.color.copy(slate.color);
      light.emissive.set(look.line);
      light.emissiveIntensity = 1.6 * (facts.asked[i] ?? 0);
    });
    lamp.color.copy(slate.color);
    lamp.emissive.set(look.line);
    lamp.emissiveIntensity = 1.6 * Math.max(0, ...facts.asked);
  };
  hang(model, { front: [[1, -0.7, 0, 2.1], [1, 0.2, 1.3, -1.75]], side: { alone: [1, 3.7, 0, 2.4], rungs: [[0.75, -2.7, 0, 3.8], [0.75, -3.4, 0, 2.8]] } });
  return finish(model, ["plinth", 13, 6]);
}

function makeCarrier(entity) {
  const state = element("span", { className: "state" });
  const model = base(entity, {
    facts: [state],
    name: [0, 0, 0],
    ports: [[0, 0, 0.9], [-1.3, 0, 0.4]],
    spots: Object.fromEntries([-0.75, -0.25, 0.25, 0.75].map((x, i) => [`counter ${i}`, [x, 1.15, 1.62]])),
  });
  model.hang = ({ turn, aside }) => {
    const over = turn || !aside;
    model.top.set(...(over ? [0, 3.75, 0.6] : [1.75, 0, 1.6]));
    model.tag.object.position.copy(model.top);
    model.tag.object.center.set(turn && !aside ? 0.5 : 0.35, over ? 1 : 0);
  };
  const lamp = glow(0xffffff);
  const room = new THREE.MeshStandardMaterial({ color: 0x0e1014, roughness: 1 });
  model.add(CARRIER().plinth, graphite);
  model.add(CARRIER().body, ceramic);
  model.add(CARRIER().room, room);
  model.add(CARRIER().goods, kraft);
  model.add(CARRIER().counter, slate);
  const hatch = model.add(CARRIER().hatch, slate);
  hatch.position.set(0, SILL + HATCH, 1.04);
  model.add(CARRIER().lamp, lamp);
  const sign = model.add(CARRIER().sign, plate(0.5));
  sign.position.set(0, 3.02, 0.6);
  model.add(CARRIER().legs, graphite, sign);
  let facts = { hatch: 1, light: 1 };
  let words = {};
  model.read = (next) => {
    facts = next;
    const says = facts.slow ? words.lazy : facts.hatch < 0.5 ? words.mute : "";
    if (state.textContent !== says) state.textContent = says;
    model.paint();
  };
  model.paint = () => {
    const { hatch: open, light } = facts;
    repaint(kraft);
    hatch.scale.y = 1 - 0.9 * open;
    room.emissive.setHex(PAINTS[theme].room);
    room.emissiveIntensity = 0.8 * light;
    lamp.emissive.setHex(PAINTS[theme].room);
    lamp.emissiveIntensity = 1.5 * light;
    lamp.color.setHex(look.down).multiplyScalar(1 - light);
    sign.material.emissiveIntensity = 0.1 + 0.4 * light;
    wear(sign.material, "truck");
  };
  return Object.assign(finish(model, ["plinth", 6.4, 5]), { dress: ({ mute, lazy }, lang) => (words = { mute: local(mute, lang), lazy: local(lazy, lang) }) });
}

export const DESKS = { desk: makeDesk, breaker: makeBreaker, carrier: makeCarrier };
