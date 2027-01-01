import * as THREE from "three";
import { CSS2DObject } from "three/addons/renderers/CSS2DRenderer.js";
import { element } from "./dom.js";
import { icon } from "./icons.js";
import { SNAP, pulser } from "./pulser.js";

export const COLORS = {
  req: 0x5fe3ff,
  ping: 0x7dd774,
  fail: 0xff4d6a,
  ok: 0x3dffb0,
  hot: 0xffa53d,
  down: 0xff4d6a,
  lamp: 0xf3e2cb,
};

export const AWAITED = "#ff8a00";

const SHEET = new THREE.PlaneGeometry(1, 1);

function print(power, edge, [core, tight], [soft, shoulder]) {
  const size = 128;
  const data = new Uint8Array(size * size * 4).fill(255);
  for (let y = 0; y < size; y++)
    for (let x = 0; x < size; x++) {
      const u = Math.abs(((x + 0.5) / size) * 2 - 1);
      const v = Math.abs(((y + 0.5) / size) * 2 - 1);
      const r = (u ** power + v ** power) ** (1 / power);
      const dark = core * (1 - THREE.MathUtils.smoothstep(r, edge, edge + tight));
      const shade = soft * (1 - THREE.MathUtils.smoothstep(r, edge + shoulder, 1));
      data[(y * size + x) * 4 + 3] = Math.round(255 * (dark + shade - dark * shade));
    }
  const texture = new THREE.DataTexture(data, size, size);
  texture.magFilter = texture.minFilter = THREE.LinearFilter;
  texture.needsUpdate = true;
  return texture;
}

const PRINTS = { plinth: print(3, 0.427, [1, 0.07], [0.7, 0.115]), drum: print(2, 0.5, [0.6, 0.1], [0.7, 0.12]), deck: print(2, 0.68, [0.9, 0.1], [0.35, 0.1]) };

const UP = new THREE.Vector3(0, 1, 0);

export const locate = (x, y, z, turn, origin, target = new THREE.Vector3()) => target.set(x, y, z).applyAxisAngle(UP, turn).add(origin);

export const relative = (spot, { position, rotation }) => spot.clone().sub(position).applyAxisAngle(UP, -rotation.y);

export function glow(color, intensity = 3) {
  return new THREE.MeshStandardMaterial({ color: 0x000000, emissive: color, emissiveIntensity: intensity, roughness: 1 });
}

const SHARED = new Set();

export function keep(material) {
  SHARED.add(material);
  return material;
}

export const ceramic = keep(new THREE.MeshPhysicalMaterial({ color: 0xe1e4ea, roughness: 0.34, metalness: 0, clearcoat: 0.7, clearcoatRoughness: 0.25 }));
export const graphite = keep(new THREE.MeshStandardMaterial({ color: 0x191b1f, roughness: 0.42, metalness: 0.75 }));
export const slate = keep(new THREE.MeshStandardMaterial({ color: 0x62656c, roughness: 0.5, metalness: 0.5 }));
export const dial = keep(new THREE.MeshLambertMaterial({ color: 0x23262c }));
export const deck = keep(new THREE.MeshStandardMaterial({ color: 0x191b1f, roughness: 0.42, metalness: 0.75 }));
export const edge = keep(new THREE.MeshStandardMaterial({ color: 0x191b1f, roughness: 0.42, metalness: 0.75 }));
const LOOKS = {
  dark: { ceramic: [0xe1e4ea, 0.34, 0], graphite: [0x191b1f, 0.42, 0.75], slate: [0x62656c, 0.5, 0.5], deck: [0x191b1f, 0.42, 0.75], edge: [0x191b1f, 0.42, 0.75], dial: [0x23262c, 0x000000], down: 0x292b2f, niche: [0x14171c, 0xaea596, 0xfbedd1], loss: "#ff4d6a", harm: "#f03355", again: "#ffa53d", line: "#5fe3ff", spark: [0xffa53d, 4, 1], glow: 1, rim: 1, ring: 1, pulse: SNAP, healthy: 0x3dffb0, cut: 0xff4d6a },
  light: { ceramic: [0xfbfaf6, 0.34, 0], graphite: [0xa1a5ab, 0.8, 0], slate: [0x7d8188, 0.45, 0.3], deck: [0xf4f5f7, 0.75, 0], edge: [0x92959b, 0.7, 0], dial: [0x41454b, 0x24272d], down: 0x797c82, niche: [0x41444b, 0xe8dfd2, 0xffffff], loss: "#e11d48", harm: "#e11d48", again: "#d97706", line: "#1590d6", spark: [0xd97706, 1, 0.7], glow: 0.6, rim: 0.6, ring: 0.75, pulse: [3, 0.04, 8], healthy: 0x066b46, cut: 0xb00d34 },
};
const SIMPLE = { dark: { ...LOOKS.dark, glow: 0.4 }, light: LOOKS.light };
export let theme = "dark";
export let look = LOOKS.dark;
const LIVE = new Set();
const PRINT = { colour: new THREE.Color(), share: 0 };
const DIRECTIONS = [new THREE.Vector3(0, 1, 0), new THREE.Vector3(0, -1, 0)];
for (let lift = -2; lift <= 2; lift++) {
  for (let turn = 0; turn < 24; turn++) DIRECTIONS.push(new THREE.Vector3().setFromSphericalCoords(1, Math.PI / 2 - (lift * Math.PI) / 6, (turn * Math.PI) / 12));
}

const REACHES = new Map();

export function outline(group) {
  group.updateMatrixWorld(true);
  const home = group.matrixWorld.clone().invert();
  const parts = [];
  group.traverseVisible((child) => child.isMesh && parts.push(child.geometry.uuid, ...home.clone().multiply(child.matrixWorld).elements.map((value) => value.toFixed(3))));
  const key = parts.join();
  if (!REACHES.has(key)) REACHES.set(key, reaches(group, home));
  return REACHES.get(key);
}

function reaches(group, home) {
  const reach = DIRECTIONS.map(() => -Infinity);
  const points = DIRECTIONS.map(() => new THREE.Vector3());
  const vertex = new THREE.Vector3();
  group.traverseVisible((child) => {
    if (!child.isMesh) return;
    const positions = child.geometry.attributes.position;
    for (let i = 0; i < positions.count; i++) {
      vertex.fromBufferAttribute(positions, i).applyMatrix4(child.matrixWorld).applyMatrix4(home);
      for (let d = 0; d < DIRECTIONS.length; d++) {
        const far = vertex.dot(DIRECTIONS[d]);
        if (far <= reach[d]) continue;
        reach[d] = far;
        points[d].copy(vertex);
      }
    }
  });
  return points;
}

function contact(group, [shape, width, depth = width]) {
  const material = new THREE.MeshBasicMaterial({ map: PRINTS[shape], transparent: true, depthWrite: false });
  material.color = PRINT.colour;
  const mesh = new THREE.Mesh(SHEET, material);
  mesh.renderOrder = -3;
  mesh.scale.set(width, depth, 1);
  group.add(mesh);
  const level = new THREE.Euler();
  const flat = new THREE.Quaternion();
  const undo = new THREE.Quaternion();
  return () => {
    mesh.visible = PRINT.share > 0;
    if (!mesh.visible) return;
    const y = group.position.y;
    material.opacity = PRINT.share * THREE.MathUtils.smoothstep(y, -2.4, 0);
    undo.copy(group.quaternion).invert();
    flat.setFromEuler(level.set(-Math.PI / 2, 0, group.rotation.y));
    mesh.quaternion.multiplyQuaternions(undo, flat);
    mesh.position.set(0, 0.012 - y, 0).applyQuaternion(undo);
  };
}

export function setPrint(colour, share) {
  PRINT.colour.setRGB(...colour);
  PRINT.share = share;
  for (const model of LIVE) model.ground();
}

export function finish(model, footprint) {
  if (!model.dress) model.outline = outline(model.group);
  model.group.traverse((child) => {
    if (child.isMesh) child.castShadow = child.receiveShadow = true;
  });
  const restyle = model.paint;
  model.ground = contact(model.group, footprint);
  model.paint = () => {
    restyle?.();
    model.ground();
  };
  model.paint();
  LIVE.add(model);
  model.dispose = () => {
    LIVE.delete(model);
    model.group.traverse((child) => {
      if (child.isMesh) for (const material of [child.material].flat()) if (!SHARED.has(material)) material.dispose();
    });
    model.tag.root.remove();
  };
  return model;
}

export function label(text, glyph, ...more) {
  const name = element("b", { textContent: text });
  const info = element("span", { className: "info" });
  const root = element("div", { className: "label" }, element("div", {}, icon(glyph), name, ...more), info);
  return { object: new CSS2DObject(root), root, name, info };
}

export function halo(shape, color, intensity, y) {
  const light = glow(color, intensity);
  const mesh = new THREE.Mesh(shape, light);
  mesh.rotation.x = Math.PI / 2;
  mesh.position.y = y;
  return { mesh, light, pulse: pulser(light, intensity) };
}

export function setTheme(name, simple) {
  theme = name;
  look = (simple ? SIMPLE : LOOKS)[name];
  for (const model of LIVE) model.paint();
  for (const [material, [colour, roughness, metalness]] of [[ceramic, look.ceramic], [graphite, look.graphite], [slate, look.slate], [deck, look.deck], [edge, look.edge]]) {
    material.color.set(colour);
    Object.assign(material, { roughness, metalness });
  }
  dial.color.set(look.dial[0]);
  dial.emissive.set(look.dial[1]);
}
