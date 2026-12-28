import * as THREE from "three";
import { wear } from "./faces.js";
import { furniture } from "./furniture.js";
import { ceramic, dial, finish, look, slate, theme } from "./kit.js";
import { COLUMN } from "./layout.js";
import { once } from "./once.js";
import { base } from "./outbox-models.js";
import { arch, block, box, card, frame, join, rim } from "./shape.js";
import { hang, lightWall } from "./shelf-models.js";

const LANES = [-2.5, -1.5, -0.5, 0.5, 1.5, 2.5];
const ROUND = 3;
const SIDES = [-1, 1];
const GUARD = -COLUMN.barrier[0];
const ASIDE = -3.6;
const RAIL = 0.35;
const WINDOW = { size: [0.92, 1.2], z: -0.42 };
const ARM = { y: 1, root: 0.11, slim: 0.008, cuts: [0, 0.9, 1.3, 1.9, 2.3, 2.9, 3.1], up: 1.536 };
const STRIP = { z: 0.575, deep: 0.85, back: -0.41, long: 3.05, bands: [-0.75, 0.25], swing: 0.17 };
const BAR = { long: 5.7, tall: 0.22 };
export const FLOOR = { dark: { off: 0x262423, lit: 0x65615f, wave: 0x6e6967 }, light: { off: 0x7c8087, lit: 0xffffff, wave: 0xf2efee } };
const BAND = { dark: 0x42454c, light: 0x4f5359 };
const TRACK = { dark: [0x14171d, 0x8fe8ff], light: [0x41444b, 0x8fe8ff] };
const PLINTH = 0.5;
const TALL = 2.6;
const BACK = -0.42;
const NICHES = { 1: [{ x: 0, wide: 2.2 }], 2: [{ x: -1.35, wide: 1.9, round: true }, { x: 1.35, wide: 1.9 }] };
const FADE = 0.4;

const tray = box(0.76, RAIL, 0.62, [0, RAIL / 2, 0], 0.05);
const trayRim = rim(0.8, 0.66, [0, RAIL, 0], 0.05, 0.06);

const swell = (x) => STRIP.swing * Math.sin(2 * Math.PI * x + 0.5 * Math.sin(2 * Math.PI * x));

function band(side, middle) {
  const wide = STRIP.deep / 4;
  const geometry = new THREE.PlaneGeometry(STRIP.long, wide, 90, 1).rotateX(-Math.PI / 2);
  const { position } = geometry.attributes;
  for (let i = 0; i < position.count; i++) {
    const z = position.getZ(i) + (middle * STRIP.deep) / 2 - swell(position.getX(i) + (side * STRIP.long) / 2);
    position.setZ(i, THREE.MathUtils.clamp(z, STRIP.back, STRIP.deep / 2));
  }
  return geometry;
}

const wave = (side) => join(...STRIP.bands.map((middle) => band(side, middle)));

const dots = join(...[-0.32, -0.22, -0.12].map((x) => block(0.05, 0.05, 0.02, [x, WINDOW.size[1] - 0.08, 0.05])));
const back = (round) => lightWall(round ? arch(0.9, 1.18, 0.03).translate(0, 0.6, -0.04) : block(0.88, 1.16, 0.03, [0, 0.6, -0.04]), WINDOW.size[1] - 2.6);
const curved = (tongues, lane) => Boolean(tongues) && lane < ROUND;
const fronts = (tongues) => ({
  frames: join(...LANES.map((x, lane) => frame(...WINDOW.size, 0.08, 0.06, 0.16, curved(tongues, lane)).translate(x, RAIL, WINDOW.z))),
  dots: join(...LANES.filter((_, lane) => !curved(tongues, lane)).map((x) => dots.clone().translate(x, RAIL, WINDOW.z))),
});
const PAGES = once(() => ({
  rail: box(6.1, RAIL, 0.8, [0, RAIL / 2, -0.1], 0.05),
  rim: rim(6.14, 0.84, [0, RAIL, -0.1], 0.05, 0.05),
  tray: tray.clone().translate(ASIDE, 0, 0),
  trayRim: trayRim.clone().translate(ASIDE, 0, 0),
  fronts: { straight: fronts(false), round: fronts(true) },
  backs: { straight: back(false), round: back(true) },
}));

const thick = (x) => ARM.root - ARM.slim * x;
const pole = (from, to) => new THREE.CylinderGeometry(thick(from), thick(to), to - from, 20).rotateZ(Math.PI / 2).translate((from + to) / 2, 0, 0);
const bands = (odd) => ARM.cuts.slice(1).map((to, i) => pole(ARM.cuts[i], to)).filter((_, i) => i % 2 === odd);
const hub = new THREE.CylinderGeometry(0.17, 0.17, 0.4, 32).rotateX(Math.PI / 2);
const GUARDS = once(() => ({
  kerb: join(...SIDES.map((side) => box(2.96, 0.3, 0.3, [side * 1.75, 0.15, 0], 0.04))),
  middle: box(0.5, 0.3, 0.3, [0, 0.15, 0], 0.04),
  posts: join(...SIDES.map((side) => box(0.34, 1.3, 0.4, [side * 3.2, 0.65, 0], 0.06))),
  inner: join(...SIDES.map((side) => box(0.2, 1.3, 0.3, [side * 0.2, 0.65, 0], 0.05))),
  light: join(...bands(0)),
  dark: join(...bands(1), hub),
  strip: new THREE.PlaneGeometry(STRIP.long, STRIP.deep).rotateX(-Math.PI / 2),
  waves: SIDES.map(wave),
  track: block(BAR.long + 0.08, BAR.tall + 0.06, 0.02, [0, 0.16, 0.155]),
  bar: block(BAR.long, BAR.tall, 0.02, [BAR.long / 2, 0.16, 0.165]),
  tally: card(1.1, 0.55, 0.07, 0.06),
}));

const niche = ({ x, wide, round }) => ({
  wall: lightWall((round ? arch(wide, TALL, 0.02) : new THREE.PlaneGeometry(wide, TALL, 12, 12)).translate(0, PLINTH + TALL / 2, BACK), PLINTH).translate(x, 0, 0),
  frame: frame(wide + 0.24, TALL + 0.12, 0.5, 0.12, 0.12, round).translate(x, PLINTH - 0.11, BACK + 0.24),
});
const SIDE = 2.74;
const fill = (from, to) => block(to - from, 2.9, 0.5, [(from + to) / 2, PLINTH + 1.45, -0.25]);
const HATCH = { x: -3.4, wide: 1.14 };
const HOUSE = once(() => ({
  plinth: box(5.8, PLINTH, 1.5, [0, PLINTH / 2, 0], 0.06),
  rim: rim(5.84, 1.54, [0, PLINTH, 0], 0.06, 0.06),
  fills: { 1: join(fill(-SIDE, -1.2), fill(1.2, SIDE)), 2: join(block(5.8, 2.9, 0.04, [0, PLINTH + 1.45, -0.52]), fill(-SIDE, -2.4), fill(-0.3, 0.3), fill(2.4, SIDE)) },
  shell: join(...SIDES.map((side) => box(0.16, 2.9, 1, [side * 2.82, PLINTH + 1.45, -0.1])), box(5.9, 0.18, 1.2, [0, 3.44, -0.1], 0.06)),
  hatch: box(HATCH.wide, RAIL, 0.62, [HATCH.x, RAIL / 2, 0.1], 0.05),
  hatchRim: rim(HATCH.wide + 0.04, 0.66, [HATCH.x, RAIL, 0.1], 0.05, 0.06),
  sign: card(1.5, 0.42, 0.05, 0.05),
  niches: Object.fromEntries(Object.entries(NICHES).map(([count, all]) => [count, all.map(niche)])),
}));

const list = (name, spot) => Object.fromEntries(LANES.map((x, i) => [`${name} ${i}`, spot(x)]));

function makePages(entity) {
  const model = base(entity, {
    name: [0, 0, 0],
    ports: [[0.2, 0, -0.3]],
    spots: { ...list("window", (x) => [x, RAIL + 0.07, WINDOW.z + 0.12]), ...list("over", (x) => [x, RAIL + 0.8, WINDOW.z + 0.5]), ...list("stand", (x) => [x, 0.02, GUARD + 0.5]), ...list("bar", (x) => [x, 0.14, GUARD + 1]), tray: [ASIDE, RAIL + 0.32, 0], door: [3.45, 0.05, 0] },
  });
  model.doors = { message: [ASIDE, 0, -0.15], order: [2.9, 0, -0.3] };
  model.hang = hang(model, [0, 0, 0.45, 0.5, 0], [2.6, 0, 0.6, 0.5, 0]);
  model.add(PAGES().rail, slate);
  model.add(PAGES().rim, ceramic);
  const mail = [model.add(PAGES().tray, slate), model.add(PAGES().trayRim, ceramic)];
  const windows = LANES.map((x) => {
    const glass = new THREE.MeshBasicMaterial({ vertexColors: true });
    const pane = model.add(PAGES().backs.straight, glass);
    pane.position.set(x, RAIL, WINDOW.z);
    return { glass, pane };
  });
  const [frames, menus] = [model.add(PAGES().fronts.straight.frames, ceramic), model.add(PAGES().fronts.straight.dots, dial)];
  let faces = [];
  const tone = new THREE.Color();
  model.read = ({ pages }) => {
    faces = pages;
    model.paint();
  };
  model.paint = () => windows.forEach(({ glass }, lane) => {
    const { face, turn } = faces[lane] ?? { face: "old", turn: 1 };
    glass.color.set(look.niche[0]).lerp(tone.set(look.niche[1]), face === "fresh" ? turn : 1 - turn);
  });
  finish(model, ["plinth", 8, 1.6]);
  model.dress = ({ tongues }) => {
    for (const part of mail) part.visible = !tongues;
    const form = tongues ? "round" : "straight";
    [frames.geometry, menus.geometry] = [PAGES().fronts[form].frames, PAGES().fronts[form].dots];
    windows.forEach(({ pane }, lane) => (pane.geometry = PAGES().backs[curved(tongues, lane) ? "round" : "straight"]));
  };
  return model;
}

function makeBarrier(entity) {
  const model = base(entity, { name: [0, 0, 0], ports: [[0.2, 0, 0.05], [0.2, 0, -0.05]] });
  const place = hang(model, [-3.2, 0, 1.05, 0.58, 0], [-3.75, 0.45, 0, 0.86, 0.3]);
  model.hang = (spot) => {
    place(spot);
    model.tag.root.classList.toggle("aside", Boolean(spot.turn));
  };
  const parts = furniture(model);
  const dark = new THREE.MeshStandardMaterial({ roughness: 0.7 });
  model.add(GUARDS().kerb, slate);
  model.add(GUARDS().posts, ceramic);
  const floors = SIDES.map((side, i) => {
    const [strip, band] = [0, 1].map(() => new THREE.MeshBasicMaterial());
    model.add(GUARDS().strip, strip).position.set((side * STRIP.long) / 2, 0.02, STRIP.z);
    model.add(GUARDS().waves[i], band).position.set((side * STRIP.long) / 2, 0.03, STRIP.z);
    return { strip, band };
  });
  const arms = SIDES.map((side) => {
    const arm = new THREE.Group();
    arm.position.set(side * 3.1, ARM.y, 0.12);
    arm.rotation.y = side > 0 ? Math.PI : 0;
    model.shell.add(arm);
    model.add(GUARDS().light, ceramic, arm);
    model.add(GUARDS().dark, dark, arm);
    return arm;
  });
  const part = (hidden) => {
    const node = new THREE.Group();
    model.shell.add(node);
    return [node, parts.add(node, hidden)];
  };
  const [middle, middlePart] = part([0, -0.4, 0]);
  model.add(GUARDS().middle, slate, middle);
  const [inner, innerPart] = part([0, -1.4, 0]);
  model.add(GUARDS().inner, ceramic, inner);
  const [gauge, gaugePart] = part([0, -0.4, 0]);
  const [track, light] = [new THREE.MeshBasicMaterial(), new THREE.MeshBasicMaterial()];
  model.add(GUARDS().track, track, gauge);
  const bar = model.add(GUARDS().bar, light, gauge);
  bar.position.x = -BAR.long / 2;
  const counters = SIDES.map((side) => {
    const [node, stand] = part([0, -2, 0]);
    const face = new THREE.MeshStandardMaterial({ roughness: 0.5, emissive: 0xffffff, emissiveIntensity: 0.3 });
    const plate = model.add(GUARDS().tally, face, node);
    plate.position.set(side * 2.75, 1.6, 0.26);
    return { face, stand };
  });
  let counter = false;
  let state = { arms: [1, 1], lit: [1, 1], rest: 0, counts: [] };
  model.read = (pose) => {
    state = pose;
    model.paint();
  };
  const shade = new THREE.Color();
  model.paint = () => {
    const { off, lit, wave: crest } = FLOOR[theme];
    floors.forEach(({ strip, band }, i) => {
      strip.color.set(off).lerp(shade.set(lit), state.lit[i]);
      band.color.set(off).lerp(shade.set(crest), state.lit[i]);
    });
    arms.forEach((arm, i) => (arm.rotation.z = ARM.up * THREE.MathUtils.smoothstep(state.arms[i], 0, 1)));
    dark.color.set(BAND[theme]);
    track.color.set(TRACK[theme][0]);
    light.color.set(TRACK[theme][1]);
    bar.visible = state.rest > 0;
    bar.scale.x = Math.max(0.001, state.rest);
    if (counter) counters.forEach(({ face }, i) => state.counts[i] && wear(face, "tally", { word: `${state.counts[i].passed}/${state.counts[i].most}` }));
  };
  const chosen = ({ bar: rests, copies = 1, counter }) => [copies > 1 ? innerPart : middlePart, ...(rests ? [gaugePart] : []), ...(counter ? counters.slice(0, copies).map(({ stand }) => stand) : [])];
  parts.arrange(chosen(entity));
  const { outline } = finish(model, ["plinth", 7.6, 1.4]);
  model.settled = parts.settled;
  model.tick = parts.tick;
  model.dress = (next) => {
    counter = Boolean(next.counter);
    parts.arrange(chosen(next));
    Object.assign(model, { outline, plates: next.plates });
  };
  return model;
}

function makeApp(entity) {
  const spots = { hatch: [ASIDE, RAIL + 0.32, 0.1], ...list("front", (x) => [x, 0.02, 2.5]) };
  [...NICHES[1], ...NICHES[2]].forEach(({ x }, i) => Object.assign(spots, { [`shelf ${i}`]: [x, PLINTH + 0.02, 0.05], [`gone ${i}`]: [x, PLINTH + 1.1, BACK + 0.05] }));
  const model = base(entity, { name: [0, 0, 0], ports: [[0.2, 0, 0.6], [2.7, 0, 0.3]], spots });
  model.doors = { message: [ASIDE, 0, 0.25] };
  model.hang = hang(model, [0, 3.7, 0, 0.5, 1], [0, 4.1, 0, 0.5, 1]);
  model.add(HOUSE().plinth, slate);
  model.add(HOUSE().rim, ceramic);
  const brick = new THREE.MeshStandardMaterial({ roughness: 0.9 });
  model.add(HOUSE().shell, ceramic);
  const mail = [model.add(HOUSE().hatch, slate), model.add(HOUSE().hatchRim, ceramic)];
  const word = new THREE.MeshStandardMaterial({ roughness: 0.5, emissive: 0xffffff, emissiveIntensity: 0.3 });
  model.add(HOUSE().sign, word).position.set(0, PLINTH / 2, 0.78);
  const rows = Object.fromEntries(Object.entries(HOUSE().niches).map(([count, all]) => {
    const node = new THREE.Group();
    model.shell.add(node);
    model.add(HOUSE().fills[count], brick, node);
    return [count, { node, walls: all.map(({ wall, frame: edge }) => {
      const light = new THREE.MeshBasicMaterial({ vertexColors: true });
      model.add(wall, light, node);
      model.add(edge, ceramic, node);
      return light;
    }) }];
  }));
  let shelf = [];
  const shade = new THREE.Color();
  model.read = (pose) => {
    shelf = pose.shelf;
    model.paint();
  };
  model.paint = () => {
    wear(word, "name", { label: "cache", longest: "cache" });
    brick.color.set(look.slate[0]);
    rows[shelf.length || 1].walls.forEach((wall, i) => {
      const { state, was, age } = shelf[i] ?? { state: "empty" };
      const k = was ? THREE.MathUtils.smoothstep(age, 0, FADE) : 1;
      wall.color.set(look.niche[0]).lerp(shade.set(look.niche[1]), state === "fresh" ? k : 1 - k);
    });
  };
  const show = (count) => Object.entries(rows).forEach(([key, { node }]) => (node.visible = Number(key) === count));
  finish(model, ["plinth", 9, 4]);
  model.dress = ({ niches }) => {
    show(niches);
    for (const part of mail) part.visible = niches < 2;
  };
  return model;
}

export const COLUMN_MODELS = { pages: makePages, barrier: makeBarrier, app: makeApp };
