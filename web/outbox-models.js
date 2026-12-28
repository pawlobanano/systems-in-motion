import * as THREE from "three";
import { element } from "./dom.js";
import { wear } from "./faces.js";
import { furniture } from "./furniture.js";
import { GLYPHS } from "./icons.js";
import { COLORS, ceramic, dial, finish, glow, graphite, halo, label, locate, look, slate } from "./kit.js";
import { local } from "./lessons/index.js";
import { once } from "./once.js";
import { block, box, card, drum, join, rim } from "./shape.js";

const TABLE = [2.26, 3.71];
const PITCH = 2.37;
const ROWS = [-0.41, 1.07];
const ASIDE = -0.42;
const RAISED = 0.75;
const PLATE = { home: 2, name: 2.95, lift: 0.9 };
const UNASKED = { last: 0, waits: false, rule: 0, flash: 0 };

const chevron = (z) => [-1, 1].map((side) => new THREE.BoxGeometry(0.42, 0.012, 0.07).rotateY(side * -0.62).translate(side * 0.16, 0.572, z));
const frame = (w, d, [x, y, z], t = 0.035) => [
  ...[-1, 1].map((side) => block(w, 0.012, t, [x, y, z + (side * d) / 2])),
  ...[-1, 1].map((side) => block(t, 0.012, d, [x + (side * w) / 2, y, z])),
];
const lights = (xs, w, h, y, z) => join(...xs.map((x) => block(w, h, 0.05, [x, y, z])));
const ring = (r) => new THREE.TorusGeometry(r, 0.035, 12, 96);

const SERVICE = once(() => ({
  foot: box(2.65, 0.14, 2.15, [0, 0.07, 0]),
  body: join(box(2.3, 1, 1.8, [0, 0.62, 0], 0.13), rim(2, 1.45, [0, 1.24, -0.42])),
  face: box(1.86, 0.5, 0.05, [0, 0.62, 0.9], 0.02),
  leds: lights([-0.62, -0.36, -0.1], 0.16, 0.12, 0.62, 0.925),
  slot: block(0.62, 0.09, 0.05, [0.42, 0.62, 0.925]),
  tile: box(2, 0.12, 1.45, [0, 1.17, -0.42]),
  tileLight: block(1.8, 0.05, 0.03, [0, 1.17, 0.31]),
  shelf: join(box(1.42, 0.12, 1, [0, 0, 0]), block(0.5, 0.3, 0.12, [-0.48, -0.17, 0])),
  shelfRim: rim(1.42, 1, [0, 0.07, 0]),
  shelfLight: block(1.22, 0.05, 0.03, [0, 0, 0.51]),
  ring: ring(1.95),
}));
const DATABASE = once(() => ({
  core: join(drum(3.12, 0.14, 0.07), drum(2.95, 0.8, 0.54)),
  shell: join(drum(3.04, 0.36, 0.34), drum(3.04, 0.36, 0.78)),
  top: drum(2.86, 0.05, 0.965),
  face: box(0.72, 0.24, 0.05, [0, 0.34, 3.03], 0.02).rotateY(ASIDE),
  leds: lights([-0.2, 0, 0.2], 0.12, 0.1, 0.34, 3.055).rotateY(ASIDE),
  table: card(...TABLE, 0.07, 0.1).rotateX(-Math.PI / 2),
  name: card(2.18, 0.62, 0.07, 0.07).rotateX(-0.6).translate(0, 0.3, -1.47),
}));
const RELAY = once(() => ({
  foot: box(1.3, 0.14, 1.35, [0, 0.07, 0]),
  body: join(box(1, 0.72, 1.05, [0, 0.44, 0], 0.1), ...[-1, 1].map((side) => rim(1.26, 0.95, [side * 1.12, 0.69, 0]))),
  face: box(0.72, 0.3, 0.05, [0, 0.46, 0.525], 0.02),
  leds: lights([-0.18, 0.02], 0.12, 0.1, 0.46, 0.55),
  shelves: join(...[-1, 1].map((side) => box(1.26, 0.12, 0.95, [side * 1.12, 0.62, 0]))),
  light: block(1.08, 0.05, 0.03, [0, 0.62, 0.475]),
  ring: ring(1.12),
  plate: card(2.3, 1.35, 0.1, 0.09),
  legs: join(...[-0.9, -0.1].map((x) => block(0.1, 1.4, 0.1, [x, -1.3, 0]))),
}));
const BROKER = once(() => ({
  foot: box(2.15, 0.14, 5.3, [0, 0.07, 0]),
  bed: box(1.95, 0.42, 5.1, [0, 0.32, 0], 0.06),
  belt: box(1.42, 0.05, 4.7, [0, 0.54, 0], 0.02),
  walls: join(box(0.26, 0.72, 3.7, [-0.88, 0.5, -0.67], 0.1), box(0.26, 0.72, 5, [0.88, 0.5, -0.02], 0.1)),
  lights: join(block(0.06, 0.03, 3.4, [-0.88, 0.865, -0.67]), block(0.06, 0.03, 4.7, [0.88, 0.865, -0.02])),
  arrows: join(...[1.8, 0.65, -0.5, -1.65].flatMap(chevron)),
}));
const WAREHOUSE = once(() => ({
  foot: box(3.3, 0.14, 2.5, [0, 0.07, 0]),
  floor: box(2.94, 0.36, 2.16, [0, 0.32, 0], 0.04),
  shell: join(box(0.16, 1.62, 1.6, [-1.42, 0.95, -0.3]), box(0.16, 1.62, 1.6, [1.42, 0.95, -0.3]), box(3, 1.62, 0.16, [0, 0.95, -1.05]), box(3.14, 0.16, 1.05, [0, 1.8, -0.65], 0.06)),
  back: block(2.68, 1.2, 0.04, [0, 1.1, -0.95]),
  places: join(...[-0.68, 0.68].flatMap((x) => frame(0.98, 0.94, [x, 0.512, 0.26]))),
  face: block(0.72, 0.12, 0.04, [0, 1.8, -0.13]),
  leds: lights([-0.2, 0, 0.2], 0.12, 0.07, 1.8, -0.12),
  board: card(2.9, 1.16, 0.1, 0.09),
  legs: join(...[-0.9, 0.9].map((x) => block(0.1, 0.24, 0.1, [x, -0.68, 0]))),
  ledge: join(box(1.42, 0.09, 1, [0, 0.36, 0], 0.04), block(0.3, 0.3, 0.3, [0, 0.17, 0])),
  ledgeRim: rim(1.42, 1, [0, 0.44, 0]),
  same: new THREE.PlaneGeometry(0.72, 0.72).rotateX(-Math.PI / 2).translate(0, 0.412, 0),
}));

export function base(entity, { name, ports, spots = {}, facts = [] }) {
  const group = new THREE.Group();
  const shell = new THREE.Group();
  group.add(shell);
  const tag = label(entity.label, GLYPHS[entity.kind], ...facts);
  const top = new THREE.Vector3(...name);
  tag.object.position.copy(top);
  group.add(tag.object);
  const model = {
    group,
    shell,
    tag,
    top,
    ports,
    spots,
    pickables: [],
    add(geometry, material, parent = shell) {
      const mesh = new THREE.Mesh(geometry, material);
      mesh.userData.entity = entity.id;
      parent.add(mesh);
      model.pickables.push(mesh);
      return mesh;
    },
    at: ([x, y, z], target) => locate(x, y, z, group.rotation.y, group.position, target),
    setState() {},
    tick: () => false,
  };
  return model;
}

function working(model, { skin, leds, ring: shape, lamps = {} }) {
  const circle = shape && halo(shape, COLORS.ok, 1.7, 0.03);
  if (circle) model.shell.add(circle.mesh);
  const { clearcoat } = skin;
  const { emissiveIntensity: calm } = leds;
  const steady = circle ? "ok" : "";
  const levels = Object.fromEntries(Object.keys(lamps).map((name) => [name, 0]));
  let down = false;
  let broke = -1;
  let back = -1;
  return Object.assign(model, {
    setState(value) {
      down = value === "down";
      skin.clearcoat = down ? 0.2 : clearcoat;
      model.tag.root.dataset.state = down ? "down" : steady;
      model.paint();
    },
    light(name, level) {
      levels[name] = level;
    },
    shock(ages) {
      broke = ages?.broke ?? -1;
      back = ages?.back ?? -1;
    },
    paint() {
      skin.color.setHex(down ? look.down : look.ceramic[0]);
      leds.emissive.set(down ? COLORS.down : COLORS.ok).multiplyScalar(look.glow);
      circle?.light.emissive.set(down ? COLORS.down : look.healthy).multiplyScalar(look.glow);
      for (const { light, dead } of Object.values(lamps)) {
        light.color.setHex(down && !dead ? look.down : 0x000000);
        light.emissive.set(down ? COLORS.down : COLORS.req).multiplyScalar(look.glow);
      }
    },
    tick(dt, time) {
      const shake = broke >= 0 ? Math.max(0, 1 - broke / 0.5) : 0;
      model.shell.rotation.set(Math.sin(broke * 63) * 0.03 * shake, 0, Math.cos(broke * 51) * 0.03 * shake);
      const flicker = broke >= 0 && broke < 0.7 ? (Math.sin(broke * 45) > 0 ? 2 : -1) : 0;
      const wake = back >= 0 && back < 0.8 ? 1.6 * Math.sin((Math.PI * back) / 0.8) : 0;
      leds.emissiveIntensity = (down ? 1.1 : calm) + flicker + wake;
      if (circle) circle.light.emissiveIntensity = 1.7 + (down ? Math.sin(time * 2.5) * 0.6 - 0.2 : 0) + flicker * 0.5 + wake;
      for (const [name, { light, rest, dead = 0 }] of Object.entries(lamps)) light.emissiveIntensity = down ? dead : rest + levels[name] * 2.2;
      return false;
    },
  });
}

function makeService(entity) {
  const model = base(entity, {
    name: [0, 2.7, 0],
    ports: [[0, 0, -0.8], [1.05, 0, 0.05]],
    spots: { row: [0, 1.23, -0.42], message: [1.78, 1.23, 0.05] },
  });
  const skin = ceramic.clone();
  const leds = glow(COLORS.ok, 1.6);
  const lamps = { order: { light: glow(COLORS.req), rest: 0.9, dead: 0.4 }, row: { light: glow(COLORS.req), rest: 0.12 }, message: { light: glow(COLORS.req), rest: 0.12 } };
  model.add(SERVICE().foot, graphite);
  model.add(SERVICE().body, skin);
  model.add(SERVICE().face, dial);
  model.add(SERVICE().leds, leds);
  model.add(SERVICE().slot, lamps.order.light);
  model.add(SERVICE().tile, slate);
  model.add(SERVICE().tileLight, lamps.row.light);
  const parts = furniture(model);
  model.settled = parts.settled;
  const shelf = new THREE.Group();
  shelf.position.set(1.78, 1.17, 0.05);
  model.shell.add(shelf);
  model.add(SERVICE().shelf, slate, shelf);
  model.add(SERVICE().shelfRim, skin, shelf);
  model.add(SERVICE().shelfLight, lamps.message.light, shelf);
  const side = parts.add(shelf, [-1.35, -0.45, 0]);
  working(model, { skin, leds, ring: SERVICE().ring, lamps });
  const { tick } = model;
  model.dress = ({ shelf: holds }) => parts.arrange(holds ? [side] : []);
  model.tick = (...clock) => {
    tick(...clock);
    return parts.tick(clock[0]);
  };
  return finish(model, ["plinth", 5.4, 4.5]);
}

function makeRelay(entity) {
  const model = base(entity, {
    name: [0, PLATE.name, 0],
    ports: [[-0.35, 0, -0.4], [0.4, 0, 0]],
    spots: { left: [-1.12, 0.68, 0] },
  });
  const skin = ceramic.clone();
  const leds = glow(COLORS.ok, 1.6);
  const lamps = { left: { light: glow(COLORS.req), rest: 0.12 }, right: { light: glow(COLORS.req), rest: 0.12 } };
  model.add(RELAY().foot, graphite);
  model.add(RELAY().body, skin);
  model.add(RELAY().face, dial);
  model.add(RELAY().leds, leds);
  model.add(RELAY().shelves, slate);
  model.add(RELAY().light, lamps.left.light).position.x = -1.12;
  model.add(RELAY().light, lamps.right.light).position.x = 1.12;
  const parts = furniture(model);
  model.settled = parts.settled;
  const plate = model.add(RELAY().plate, new THREE.MeshStandardMaterial({ roughness: 0.5, emissive: 0xffffff, emissiveIntensity: 0.45 }));
  plate.position.set(0.5, PLATE.home, -0.6);
  model.add(RELAY().legs, graphite, plate);
  const part = parts.add(plate, [0, -PLATE.home, 0]);
  working(model, { skin, leds, ring: RELAY().ring, lamps });
  const { tick, paint } = model;
  let title = "";
  let facts = UNASKED;
  model.read = ({ rule, flash, ...next }) => {
    facts = { ...next, rule: Math.round(16 * rule) / 16, flash: Math.round(8 * flash) / 8 };
    write();
  };
  const write = () => wear(plate.material, "asks", { label: title, ...facts });
  model.dress = ({ asks, tall }, lang) => {
    if (asks && !part.on) facts = UNASKED;
    if (asks) title = local(asks, lang);
    else facts = { ...facts, waits: false, flash: 0 };
    parts.arrange(asks ? [part] : []);
    model.top.y = PLATE.name + (asks || tall ? PLATE.lift : 0);
    model.paint();
  };
  model.paint = () => {
    paint();
    write();
  };
  model.tick = (...clock) => {
    tick(...clock);
    const moving = parts.tick(clock[0]);
    model.tag.object.position.y = PLATE.name + PLATE.lift * plate.position.y / PLATE.home;
    return moving;
  };
  return finish(model, ["plinth", 4.4, 3]);
}

function makeBroker(entity) {
  const model = base(entity, {
    name: [1.3, 1.2, -2.5],
    ports: [[-0.8, 0, 1.85], [0.15, 0, -2.4]],
    spots: { start: [0, 0.57, 1.87] },
  });
  model.add(BROKER().foot, graphite);
  model.add(BROKER().bed, slate);
  model.add(BROKER().belt, dial);
  model.add(BROKER().walls, ceramic);
  model.add(BROKER().lights, glow(COLORS.lamp, 0.85));
  model.add(BROKER().arrows, glow(COLORS.lamp, 0.4));
  return finish(model, ["plinth", 4.4, 7.8]);
}

function makeDatabase(entity) {
  const model = base(entity, { name: [0, 3.6, 0], ports: [[0, 0, 2.8], [1.72, 0, 2.2]] });
  const leds = glow(COLORS.ok, 1.4);
  model.add(DATABASE().core, graphite);
  model.add(DATABASE().shell, ceramic);
  model.add(DATABASE().top, slate);
  model.add(DATABASE().face, dial);
  model.add(DATABASE().leds, leds);
  const parts = furniture(model);
  model.settled = parts.settled;
  const tables = new Map();
  let longest = "";
  const plate = () => new THREE.MeshStandardMaterial({ roughness: 0.55, metalness: 0.1, emissive: 0xffffff, emissiveIntensity: 0.3 });
  const table = (id) => {
    if (!tables.has(id)) {
      const mesh = model.add(DATABASE().table, plate());
      mesh.position.y = 1.02;
      const name = model.add(DATABASE().name, plate(), mesh);
      tables.set(id, { mesh, name, part: parts.add(mesh, [0, -0.85, 0]) });
    }
    return tables.get(id);
  };
  model.row = (id, place) => {
    const { x, y } = table(id).mesh.position;
    return [x, y + 0.035, ROWS[place]];
  };
  model.dress = ({ tables: shown }, lang) => {
    shown.forEach(({ id, label: words }, i) => {
      const { part } = table(id);
      part.home.x = (i - (shown.length - 1) / 2) * PITCH;
      tables.get(id).label = local(words, lang);
    });
    parts.arrange(shown.map(({ id }) => table(id).part));
    longest = shown.map(({ id }) => tables.get(id).label).reduce((a, b) => (b.length > a.length ? b : a));
    model.paint();
  };
  model.paint = () => {
    leds.emissive.set(COLORS.ok).multiplyScalar(look.glow);
    for (const { mesh, name, label: words } of tables.values()) {
      wear(mesh.material, "table");
      wear(name.material, "name", { label: words, longest });
    }
  };
  model.tick = (dt) => parts.tick(dt);
  return finish(model, ["drum", 10.4]);
}

function makeWarehouse(entity) {
  const variant = element("span", { className: "state variant" });
  const model = base(entity, {
    facts: [variant],
    name: [0, 3, 0],
    ports: [[0.15, 0, 0.95]],
    spots: { places: [[-0.68, 0.5, 0.26], [0.68, 0.5, 0.26]], door: [-0.75, 0, 2.05], ledge: [-2.35, 0.405, 0.65], cells: [-0.91, 0, 0.91] },
  });
  const skin = ceramic.clone();
  const leds = glow(COLORS.ok, 1.4);
  model.add(WAREHOUSE().foot, graphite);
  model.add(WAREHOUSE().floor, slate);
  model.add(WAREHOUSE().shell, skin);
  model.add(WAREHOUSE().back, dial);
  model.add(WAREHOUSE().places, new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.75 }));
  model.add(WAREHOUSE().face, dial);
  model.add(WAREHOUSE().leds, leds);
  const parts = furniture(model);
  model.settled = parts.settled;
  const board = model.add(WAREHOUSE().board, new THREE.MeshStandardMaterial({ roughness: 0.5, emissive: 0xffffff, emissiveIntensity: 0.45 }));
  board.position.set(0, 2.6, -1.05);
  model.add(WAREHOUSE().legs, graphite, board);
  const ledge = model.add(WAREHOUSE().ledge, slate);
  ledge.position.set(-2.35, 0, 0.65);
  model.add(WAREHOUSE().ledgeRim, skin, ledge);
  const same = model.add(WAREHOUSE().same, new THREE.MeshBasicMaterial({ transparent: true, depthWrite: false, toneMapped: false }), ledge);
  const list = [parts.add(board, [0, -1.3, 0]), parts.add(ledge, [1.65, -0.02, -0.1])];
  working(model, { skin, leds });
  const { tick, paint } = model;
  let title = "";
  let variants = [];
  let facts = { numbers: [], lit: null };
  const write = () => wear(board.material, "board", { label: title, ...facts });
  model.read = (numbers, lit, { open, second = false, ...levels } = {}) => {
    facts = { numbers, lit, open };
    const says = variants[Number(second)] ?? "";
    if (variant.textContent !== says) variant.textContent = says;
    for (const [name, level] of Object.entries(levels)) facts[name] = Math.round(8 * level) / 8;
    write();
  };
  model.dress = ({ board: words, tall, variants: named = [] }, lang) => {
    variants = named.map((name) => local(name, lang));
    variant.hidden = !named.length;
    model.tag.object.center.y = named.length ? RAISED : 0.5;
    if (words) title = local(words, lang);
    parts.arrange(words ? list : []);
    model.top.y = words || tall ? 4.4 : 3;
    model.paint();
  };
  model.paint = () => {
    paint();
    wear(same.material, "same");
    write();
  };
  model.tick = (...clock) => {
    tick(...clock);
    const moving = parts.tick(clock[0]);
    model.tag.object.position.y = THREE.MathUtils.mapLinear(board.position.y, 1.3, 2.6, 3, 4.4);
    return moving;
  };
  return finish(model, ["plinth", 6, 4.8]);
}

export const OUTBOX = { service: makeService, db: makeDatabase, relay: makeRelay, broker: makeBroker, consumer: makeWarehouse };
