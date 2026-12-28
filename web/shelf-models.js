import * as THREE from "three";
import { element } from "./dom.js";
import { furniture } from "./furniture.js";
import { COLORS, ceramic, dial, finish, glow, graphite, locate, look, slate } from "./kit.js";
import { local } from "./lessons/index.js";
import { once } from "./once.js";
import { base } from "./outbox-models.js";
import { block, box, drum, join, rim } from "./shape.js";

const SLOTS = [-1.6, -0.53, 0.53, 1.6];
const SPOTS = [-1.3, 0, 1.3];
const RAIL = { z: 2.35, top: 0.45, face: [0.2, 3.03] };
const PLINTH = 0.72;
const GROOVE = [0, 0.41, 0.8];
const BAYS = { 2: { xs: [-0.98, 0.98], wide: 1.62, deep: 1.42, room: 1 }, 4: { xs: [-1.62, -0.54, 0.54, 1.62], wide: 0.94, deep: 1.16, room: 0.72 } };
const DRUM = 1;
const TOP = 0.3;
const FORMS = {
  3: { r: 2.42, z: 3.35, wide: 3.9, deep: 1.1, spots: SPOTS, bays: BAYS, name: [0, 0, 4.05, 0.5, 0], side: [2.1, 0, 3.7, 0, 0.3], print: 8, ports: [[-2.1, 0, -1], [2.1, 0, -1]] },
  5: { r: 1.98, z: 3.6, wide: 4.4, deep: 0.95, spots: [-1.72, -0.86, 0, 0.86, 1.72], bays: { 2: { xs: [-0.84, 0.84], wide: 1.42, deep: 1.3, room: 0.9 } }, name: [0, 0, 4.2, 0.5, 0], side: [0.5, 4.1, 0, 0.35, 1], print: 6.6, stacked: true, ports: [[-1.85, 0, 0.27]], doors: { order: [-1.6, 0, 3.7] } },
};
const GROWS = 5;
const STILL = 0.004;
const FADE = 0.4;
const LIGHT = { fresh: 1, old: 0.12, empty: 0 };
const shade = new THREE.Color();

const rings = (y, z, xs = SPOTS) => join(...xs.map((x) => new THREE.RingGeometry(0.36, 0.42, 40).rotateX(-Math.PI / 2).translate(x, y, z)));

const row = ({ xs, wide, deep }) => ({
  floors: join(...xs.map((x) => block(wide, 0.02, deep, [x, DRUM + 0.002, 0.1]))),
  rims: join(...xs.map((x) => rim(wide + 0.12, deep + 0.12, [x, DRUM + 0.03, 0.1], 0.06, 0.08))),
  led: block(0.26 * wide, 0.1, 0.06, [0, DRUM + 0.1, 0.09 - (deep + 0.16) / 2]),
});

export function lightWall(geometry, foot) {
  const { position } = geometry.attributes;
  const light = Array.from({ length: position.count }, (_, i) => {
    const [x, y] = [position.getX(i) / 1.6, (foot + 2.6 - position.getY(i)) / 2.6];
    return Math.max(0.12, (1 - y * 0.75) * (1 - x * x * 0.7));
  });
  return geometry.setAttribute("color", new THREE.Float32BufferAttribute(light.flatMap((v) => [v, v, v]), 3));
}

const SHELF = once(() => ({
  body: join(box(4.4, 0.45, 0.9, [0, 0.225, RAIL.z], 0.05), box(4.4, 0.5, 0.12, [0, 0, 0], 0.03).rotateX(-0.6).translate(0, 0.2, RAIL.z + 0.58)),
  rim: rim(4.44, 0.94, [0, RAIL.top, RAIL.z], 0.05, 0.05),
}));
const CACHE = once(() => ({
  plinth: box(3.4, PLINTH, 1.6, [0, PLINTH / 2, 0], 0.06),
  rim: rim(3.44, 1.64, [0, PLINTH, 0], 0.07, 0.07),
  wall: lightWall(new THREE.PlaneGeometry(2.26, 2.6, 12, 12).translate(0, PLINTH + 1.3, -0.5), PLINTH),
  niche: join(...[-1, 1].map((side) => box(0.15, 2.72, 1, [side * 1.2, PLINTH + 1.36, -0.08])), box(2.55, 0.16, 0.86, [0, PLINTH + 2.66, -0.15]), block(2.4, 2.6, 0.06, [0, PLINTH + 1.34, -0.55])),
  lamp: block(1.9, 0.04, 0.12, [0, PLINTH + 2.56, 0.1]),
  groove: block(1, 0.5, 0.02),
  ledge: box(3.9, 0.2, 0.86, [0, 0.1, 1.25], 0.05),
  spots: rings(0.21, 1.25),
}));
const database = ({ r, z, wide, deep, spots, bays }) => ({
  core: join(drum(r + 0.13, 0.14, 0.07), drum(r, 0.86, 0.5)),
  shell: join(drum(r + 0.08, 0.3, 0.32), drum(r + 0.08, 0.3, 0.74)),
  top: drum(r - 0.02, 0.08, DRUM - 0.05),
  bench: box(wide, TOP, deep, [0, TOP / 2, z], 0.05),
  spots: rings(TOP + 0.01, z, spots),
  rows: Object.fromEntries(Object.entries(bays).map(([count, form]) => [count, row(form)])),
});
const DATABASES = Object.fromEntries(Object.entries(FORMS).map(([bench, form]) => [bench, once(() => database(form))]));

const bayAt = (xs) => Object.fromEntries(xs.map((x, i) => [`bay ${i}`, [x, DRUM + 0.03, 0.25]]));

export const hang = (model, front, side) => ({ turn }) => {
  const [x, y, z, across, up] = turn ? front : side;
  model.top.set(x, y, z);
  model.tag.object.position.copy(model.top);
  model.tag.object.center.set(across, up);
  model.across = across;
};

export function longRail(group, id) {
  const pickables = [new THREE.Mesh(SHELF().body, slate), new THREE.Mesh(SHELF().rim, ceramic)];
  for (const mesh of pickables) mesh.userData.entity = id;
  group.add(...pickables);
  return {
    pickables,
    ports: [[0.6, 0, 2.6], [2, 0, 2.1], [0.8, 0, -1.1]],
    spots: { ...Object.fromEntries(SLOTS.flatMap((x, i) => [[`slot ${i}`, [x, RAIL.top + 0.02, RAIL.z]], [`wait ${i}`, [x, ...RAIL.face]]])), door: [2.5, RAIL.top, 1.2] },
    at: ([x, y, z], target) => locate(x, y, z, group.rotation.y, group.position, target),
  };
}

export function makeCache(entity) {
  const model = base(entity, {
    name: [0, 0, 0],
    ports: [[-1.5, 0, 0.4], [0, 0, 0.65], [-1.5, 0, -0.6]],
    spots: { ...Object.fromEntries(SPOTS.map((x, i) => [`ledge ${i}`, [x, 0.21, 1.25]])), front: [-1.85, PLINTH + 0.1, 1.2], dock: [-2.5, PLINTH + 0.1, 1], out: [1.5, PLINTH + 0.1, 1.2], shelf: [0, PLINTH + 0.01, 0.02], gone: [0, PLINTH + 1.05, -0.47], bar: [GROOVE[0], GROOVE[1], GROOVE[2] + 0.035] },
  });
  model.hang = hang(model, [0, 3.85, 0, 0.5, 1], [0, 4.1, 0, 0.5, 1]);
  model.add(CACHE().plinth, slate);
  model.add(CACHE().rim, ceramic);
  model.add(CACHE().niche, ceramic);
  const wall = new THREE.MeshBasicMaterial({ vertexColors: true });
  const lamp = glow(0xffffff, 1);
  model.add(CACHE().wall, wall);
  model.add(CACHE().lamp, lamp);
  const groove = model.add(CACHE().groove, dial);
  groove.position.set(...GROOVE);
  const parts = furniture(model);
  const ledge = model.add(CACHE().ledge, slate);
  model.add(CACHE().spots, ceramic, ledge);
  const part = parts.add(ledge, [0, -0.28, -0.4]);
  parts.arrange([part]);
  const { outline } = model;
  let long = 0;
  model.long = 0;
  let shelf = { state: "empty", was: null, age: Infinity };
  model.read = (next, length) => {
    [shelf, long] = [next, length];
    model.paint();
  };
  model.paint = () => {
    const { state, was, age } = shelf;
    const now = LIGHT[state];
    const lit = now + (LIGHT[was?.state ?? state] - now) * (1 - THREE.MathUtils.smoothstep(age, 0, FADE));
    wall.color.set(look.niche[0]).lerp(shade.set(look.niche[1]), lit);
    lamp.emissive.set(look.niche[2]).multiplyScalar(lit);
  };
  model.settled = parts.settled;
  model.dress = ({ ledge: stands }) => {
    parts.arrange(stands ? [part] : []);
    model.outline = outline;
  };
  model.tick = (dt) => {
    const gap = long - model.long;
    model.long = Math.abs(gap) < STILL ? long : model.long + gap * Math.min(1, dt * GROWS);
    groove.visible = model.long > 0;
    groove.scale.x = model.long + 0.1;
    return parts.tick(dt) || gap !== 0;
  };
  return finish(model, ["plinth", 6.4, 5]);
}

export function makeBays(entity) {
  const { bench = 3 } = entity;
  const { z, spots, bays, name, side, print, ports, doors, stacked = false } = FORMS[bench];
  const shapes = DATABASES[bench]();
  const state = element("span", { className: "state" });
  const model = base(entity, {
    facts: [state],
    name: [0, 0, 0],
    ports,
    spots: { ...Object.fromEntries(spots.map((x, i) => [`row ${i}`, [x, TOP + 0.02, z]])) },
  });
  const place = hang(model, name, side);
  model.hang = (spot) => {
    place(spot);
    model.tag.root.classList.toggle("under", Boolean(spot.turn));
  };
  model.doors = doors;
  model.tag.root.classList.toggle("stacked", stacked);
  const skin = ceramic.clone();
  const parts = furniture(model);
  const rows = Object.fromEntries(
    Object.entries(bays).map(([count, { xs, room }]) => {
      const set = new THREE.Group();
      model.shell.add(set);
      model.add(shapes.rows[count].floors, dial, set);
      model.add(shapes.rows[count].rims, skin, set);
      const leds = xs.map((x) => {
        const light = glow(COLORS.ok, 1.6);
        model.add(shapes.rows[count].led, light, set).position.x = x;
        return light;
      });
      return [count, { xs, room, leds, part: parts.add(set, [0, -0.5, 0]) }];
    }),
  );
  model.add(shapes.core, graphite);
  model.add(shapes.shell, skin);
  const top = model.add(shapes.top, slate.clone()).material;
  model.add(shapes.bench, slate);
  model.add(shapes.spots, skin);
  let facts = { places: [], away: 0 };
  let words = {};
  model.read = (next) => {
    facts = next;
    const says = facts.away > 0.5 ? words.mute : facts.stuck ? words.stuck : "";
    if (state.textContent !== says) state.textContent = says;
    model.tag.object.center.x = words.stuck ? 0.5 : model.across;
    model.paint();
  };
  model.paint = () => {
    const { places, away } = facts;
    const dark = new THREE.Color(look.down);
    const [steel, roughness, metalness] = look.slate;
    skin.color.set(look.ceramic[0]).lerp(dark, away);
    Object.assign(top, { roughness, metalness }).color.set(steel).lerp(dark, 0.8 * away);
    for (const { leds } of Object.values(rows))
      leds.forEach((light, i) => {
        const off = Boolean(places[i]) || away > 0;
        light.emissive.set(off ? 0x000000 : COLORS.ok).multiplyScalar(look.glow);
        light.color.setHex(off ? look.down : 0x000000);
      });
  };
  model.settled = parts.settled;
  model.tick = parts.tick;
  parts.arrange([rows[2].part]);
  const { outline } = finish(model, ["drum", print]);
  model.dress = ({ bays, mute = "", stuck = "" }, lang) => {
    const { xs, room, part } = rows[bays];
    parts.arrange([part]);
    Object.assign(model, { outline, room });
    Object.assign(model.spots, bayAt(xs));
    words = { mute: local(mute, lang), stuck: local(stuck, lang) };
  };
  return model;
}
