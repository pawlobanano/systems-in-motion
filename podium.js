import * as THREE from "three";
import { box, join } from "./shape.js";

export const WIDE = 1.4;
export const TALL = 1.6;
export const STAND = 0.4;
export const STEPS = [[-0.44, 0.76], [0, 1.16], [0.44, 0.48]];
export const STEP = 0.44;
export const ORDER = [1, 2, 0];

const DEEP = [-0.36, 0.18];
const FOOT = [-0.4, 0.44];
const EDGE = 0.02;

function stand() {
  const [back, front] = FOOT;
  const shape = new THREE.Shape([[back, 0], [front, 0], [front, 0.07], [front - 0.15, STAND], [back, STAND]].map((point) => new THREE.Vector2(...point)));
  return new THREE.ExtrudeGeometry(shape, { depth: WIDE - 2 * EDGE, bevelSize: EDGE, bevelThickness: EDGE, bevelOffset: -EDGE, bevelSegments: 2 }).rotateY(-Math.PI / 2).translate(WIDE / 2 - EDGE, 0, 0);
}

const step = ([x, tall]) => box(STEP - 0.012, tall, DEEP[1] - DEEP[0], [x, STAND + tall / 2, (DEEP[0] + DEEP[1]) / 2], 0.035);

function skin(geometry) {
  const { position, normal, uv } = geometry.attributes;
  for (let i = 0; i < position.count; i++) {
    if (normal.getZ(i) > 0.6) uv.setXY(i, position.getX(i) / WIDE + 0.5, position.getY(i) / TALL);
    else uv.setXY(i, normal.getY(i) > 0.6 ? 0.92 : 0.08, 0.95);
  }
  return geometry;
}

function sinks(parts) {
  const sizes = parts.map((part) => (part.index ?? part.attributes.position).count);
  return STEPS.map(([, tall], i) => {
    const from = sizes.slice(0, i + 1).reduce((sum, size) => sum + size, 0);
    const down = new Float32Array(3 * sizes.reduce((sum, size) => sum + size, 0));
    for (let at = from; at < from + sizes[i + 1]; at++) down[3 * at + 1] = -tall - 0.03;
    return new THREE.BufferAttribute(down, 3);
  });
}

export function podium() {
  const parts = [stand(), ...STEPS.map(step)];
  const geometry = skin(join(...parts)).translate(0, -TALL / 2, 0);
  geometry.morphAttributes.position = sinks(parts);
  geometry.morphTargetsRelative = true;
  return geometry;
}
