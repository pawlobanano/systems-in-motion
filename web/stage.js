import * as THREE from "three";
import { wear } from "./faces.js";
import { COLORS, glow, look, slate, theme } from "./kit.js";
import { block, box, card, join, rim } from "./shape.js";
import { BOX, paint } from "./signs.js";

export const ENVELOPE = [1.22, 0.86];
export const CHECK = [0.62, 0.62];
const ACK = [0.96, 0.51];
const WHITE = "#ffffff";
const TINTS = { fail: "loss", late: "loss", same: "again", doubled: "harm", hung: "again", expired: "loss", rejected: "again" };

function crate(size) {
  const geometry = box(size, size, size, [0, size / 2, 0], 0.06);
  const { position, normal, uv } = geometry.attributes;
  for (let i = 0; i < position.count; i++) {
    const [x, y, z] = [position.getX(i) / size + 0.5, position.getY(i) / size, position.getZ(i) / size + 0.5];
    if (normal.getZ(i) > 0.8) uv.setXY(i, x * 0.5, y);
    else if (Math.abs(normal.getY(i)) > 0.6) uv.setXY(i, 0.5 + x * 0.5, z);
    else uv.setXY(i, 0.52, y);
  }
  return geometry;
}

function slot([w, h]) {
  const edge = rim(w + 0.14, h + 0.14, [0, 0, 0], 0.06, 0.1).rotateX(Math.PI / 2);
  const { uv } = edge.attributes;
  for (let i = 0; i < uv.count; i++) uv.setXY(i, 0.5, 0.012);
  return join(card(w + 0.1, h + 0.1, 0.04, 0.05).translate(0, 0, -0.04), edge);
}

const jaw = (side, long) => join(block(0.13, 0.12, 1.42, [0, 0.06, 0]), ...[-1, 1].map((end) => block(long, 0.12, 0.09, [side * (long / 2 - 0.02), 0.06, end * 0.665])));

function brace(side, long, ...points) {
  const bars = points.slice(1).map(([y, z], i) => {
    const [low, back] = points[i];
    return block(0.1, Math.hypot(y - low, z - back) + 0.1, 0.1).rotateX(Math.atan2(z - back, y - low)).translate(0, (y + low) / 2, (z + back) / 2);
  });
  const tabs = [points[0], points.at(-1)].map(([y, z]) => block(long, 0.1, 0.1, [side * (long / 2 - 0.02), y, z]));
  return join(...bars, ...tabs);
}

const braces = (kind, ...form) => ({ [`left${kind}`]: brace(1, ...form), [`right${kind}`]: brace(-1, ...form) });

const CARDS = {
  row: { geometry: card(2.02, 1.3, 0.09, 0.09).rotateX(-Math.PI / 2), glow: 0.12 },
  envelope: { geometry: card(...ENVELOPE, 0.09, 0.06), glow: 0.36 },
  kept: { geometry: card(...ENVELOPE, 0.09, 0.06), glow: 0.1, roughness: 1, face: "envelope" },
  slot: { geometry: slot(ACK), glow: 0.3, roughness: 1, flat: true },
  ack: { geometry: card(...ACK, 0.07, 0.06), glow: 0, roughness: 1 },
  twin: { geometry: card(...ENVELOPE, 0.05, 0.06), glow: 0.7, flat: true },
  check: { geometry: card(...CHECK, 0.09, 0.1), glow: 0.2 },
  parcel: { geometry: crate(0.86), glow: 0.16 },
  gap: { geometry: card(0.9, 0.9, 0.02, 0.06), glow: 0.9, flat: true },
};
const TRAY = rim(4.78, 1.68, [0, 0, 0], 0.12, 0.2);
const LIGHT = block(2.02, 0.012, 1.3, [0, 0, 0.65]);

function haze() {
  const geometry = new THREE.PlaneGeometry(2.02, 1.3, 1, 12).rotateX(-Math.PI / 2).translate(0, 0, 0.65);
  const { position } = geometry.attributes;
  const fades = Array.from({ length: position.count }, (_, i) => [1, 1, 1, 1 - THREE.MathUtils.smoothstep(position.getZ(i), 0.2, 1.3)]);
  return geometry.setAttribute("color", new THREE.Float32BufferAttribute(fades.flat(), 4));
}

const PARTS = {
  tray0: TRAY,
  tray1: TRAY,
  left: jaw(1, 0.34),
  right: jaw(-1, 0.34),
  leftBoth: jaw(1, 2.27),
  rightBoth: jaw(-1, 2.27),
  ...braces("Parcel", 0.22, [0.52, 0.8], [1.4, 0.8]),
  ...braces("Number", 0.22, [2.11, -0.95], [2.67, -0.95]),
  ...braces("Tall", 0.42, [0.49, 0.95], [1.95, 0], [2.76, -0.93]),
  line: join(block(2.3, 0.1, 0.11), ...[-1, 1].map((side) => block(0.16, 0.2, 0.26, [side * 1.13, 0, 0]))),
  light0: LIGHT,
  light1: LIGHT,
  empty: haze(),
};

function skins() {
  const [grip, line] = [glow(COLORS.lamp, 1.1), glow(COLORS.req)];
  const light = new THREE.MeshBasicMaterial({ depthWrite: false, blending: THREE.MultiplyBlending, premultipliedAlpha: true });
  const empty = new THREE.MeshBasicMaterial({ depthWrite: false, vertexColors: true });
  const jaws = Object.fromEntries(Object.keys(PARTS).filter((kind) => /^(left|right)/.test(kind)).map((kind) => [kind, grip]));
  return { tray0: slate.clone(), tray1: slate.clone(), ...jaws, line, light0: light, light1: light, empty };
}

function tint({ tray0, tray1, left, line, light0, empty }) {
  for (const steel of [tray0, tray1]) {
    steel.color.copy(slate.color);
    Object.assign(steel, { roughness: slate.roughness, metalness: slate.metalness });
  }
  left.emissive.set(COLORS.lamp).multiplyScalar(look.ring);
  line.emissive.set(look.line);
  for (const light of [light0, empty]) light.color.set(look.line);
}

const OUTBOX = { cards: CARDS, parts: PARTS, signs: ["fail", "same", "doubled"], skins, tint };

function sign() {
  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = BOX;
  const map = new THREE.CanvasTexture(canvas);
  map.colorSpace = THREE.SRGBColorSpace;
  return map;
}

export class Stage {
  constructor(scene, set = OUTBOX) {
    this.set = set;
    this.things = new THREE.Group();
    scene.add(this.things);
    this.turn = 0;
    this.signs = Object.fromEntries(set.signs.map((name) => [name, sign()]));
    this.skins = set.skins();
    for (const skin of Object.values(this.skins)) skin.transparent = true;
    this.setTheme();
  }

  setTheme() {
    for (const [name, map] of Object.entries(this.signs)) {
      paint(map.image.getContext("2d"), name, { tint: look[TINTS[name]], edge: WHITE, glyph: this.set.glyphs?.[name] ?? WHITE });
      map.needsUpdate = true;
    }
    this.set.tint(this.skins);
  }

  prepare() {
    const at = new THREE.Vector3();
    for (const kind of Object.keys(this.set.cards)) this.put(kind, kind, { n: 1 }, at, {});
    for (const kind of Object.keys(this.set.parts)) this.part(kind, at, {});
    for (const name of Object.keys(this.signs)) this.sign(name, name, at, {});
  }

  begin(turn) {
    this.turn = turn;
    for (const thing of this.things.children) thing.visible = false;
  }

  fade(level) {
    const seen = new Set(this.things.children.filter(({ visible }) => visible).map(({ material }) => material));
    for (const material of seen) material.opacity *= level;
  }

  thing(key, make, at, { alpha = 1, scale = 1, tall = 1, lean = 0, yaw = 0 } = {}) {
    if (Math.min(alpha, scale, tall) <= 0.01) return null;
    let thing = this.things.children.find(({ name }) => name === key);
    if (!thing) {
      thing = Object.assign(make(), { name: key });
      this.things.add(thing);
    }
    thing.visible = true;
    thing.material.opacity = alpha;
    thing.position.copy(at);
    thing.scale.setScalar(scale);
    if (thing.isMesh) thing.rotation.set(lean, this.turn + yaw, 0, "YXZ");
    return thing;
  }

  put(key, kind, facts, at, pose) {
    const make = () => {
      const { geometry, glow: emissiveIntensity, flat, roughness = 0.45 } = this.set.cards[kind];
      const mesh = new THREE.Mesh(geometry, new THREE.MeshStandardMaterial({ roughness, transparent: true, emissive: 0xffffff, emissiveIntensity }));
      mesh.castShadow = !flat;
      mesh.receiveShadow = true;
      return mesh;
    };
    const thing = this.thing(key, make, at, pose);
    if (!thing) return;
    thing.scale.x *= pose.wide ?? 1;
    thing.scale.y *= pose.tall ?? 1;
    pose.sunk?.forEach((share, i) => (thing.morphTargetInfluences[i] = share));
    wear(thing.material, this.set.cards[kind].face ?? kind, facts);
  }

  part(kind, at, pose, key = kind) {
    const make = () => {
      const mesh = new THREE.Mesh(this.set.parts[kind], this.skins[kind]);
      mesh.castShadow = kind.startsWith("tray");
      mesh.renderOrder = kind.startsWith("light") ? 1 : 0;
      return mesh;
    };
    const thing = this.thing(key, make, at, pose);
    if (!thing) return;
    thing.scale.z *= pose.long ?? 1;
    if (pose.shine) thing.material.emissiveIntensity = pose.shine;
  }

  sign(key, name, at, pose) {
    const make = () => {
      const sprite = new THREE.Sprite(new THREE.SpriteMaterial({ map: this.signs[name], depthTest: false, fog: false, toneMapped: false }));
      sprite.renderOrder = 10;
      return sprite;
    };
    this.thing(key, make, at, pose)?.material.color.setScalar(theme === "dark" ? 0.85 : 1);
  }
}
