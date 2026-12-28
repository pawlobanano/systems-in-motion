import * as THREE from "three";
import { RoundedBoxGeometry } from "three/addons/geometries/RoundedBoxGeometry.js";

export const box = (w, h, d, [x, y, z] = [0, 0, 0], r = 0.05) => new RoundedBoxGeometry(w, h, d, 3, Math.min(r, w / 2, h / 2, d / 2)).translate(x, y, z);
export const block = (w, h, d, [x, y, z] = [0, 0, 0]) => new THREE.BoxGeometry(w, h, d).translate(x, y, z);
export const drum = (r, h, y) => new THREE.CylinderGeometry(r, r, h, 72).translate(0, y, 0);

export function join(...parts) {
  const flat = parts.map((part) => (part.index ? part.toNonIndexed() : part));
  const joined = new THREE.BufferGeometry();
  for (const name of ["position", "normal", "uv"]) {
    const arrays = flat.map((part) => part.attributes[name].array);
    const all = new Float32Array(arrays.reduce((sum, array) => sum + array.length, 0));
    let at = 0;
    for (const array of arrays) {
      all.set(array, at);
      at += array.length;
    }
    joined.setAttribute(name, new THREE.BufferAttribute(all, name === "uv" ? 2 : 3));
  }
  return joined;
}

export const rim = (w, d, [x, y, z], t = 0.08, h = 0.09) =>
  join(
    ...[-1, 1].map((side) => box(w, h, t, [x, y, z + side * (d / 2 - t / 2)], 0.03)),
    ...[-1, 1].map((side) => box(t, h, d, [x + side * (w / 2 - t / 2), y, z], 0.03)),
  );

export function plate(shape, w, h, d) {
  const geometry = new THREE.ExtrudeGeometry(shape, { depth: d, bevelEnabled: false, curveSegments: 5 }).translate(0, 0, -d / 2);
  const { position, normal, uv } = geometry.attributes;
  for (let i = 0; i < position.count; i++) {
    if (normal.getZ(i) > 0.9) uv.setXY(i, position.getX(i) / w + 0.5, position.getY(i) / h + 0.5);
    else uv.setXY(i, 0.5, 0.012);
  }
  geometry.clearGroups();
  return geometry;
}

export function card(w, h, d, r) {
  const shape = new THREE.Shape();
  const [x, y] = [w / 2, h / 2];
  shape.moveTo(-x + r, -y).lineTo(x - r, -y).quadraticCurveTo(x, -y, x, -y + r).lineTo(x, y - r).quadraticCurveTo(x, y, x - r, y);
  shape.lineTo(-x + r, y).quadraticCurveTo(-x, y, -x, y - r).lineTo(-x, -y + r).quadraticCurveTo(-x, -y, -x + r, -y);
  return plate(shape, w, h, d);
}

export function disc(r) {
  const points = Array.from({ length: 48 }, (_, i) => new THREE.Vector2(r, 0).rotateAround(new THREE.Vector2(), (i * Math.PI) / 24));
  return plate(new THREE.Shape(points), 2 * r, 2 * r, 0.1);
}

const outline = (w, h, round) => {
  const [x, y] = [w / 2, h / 2];
  const top = round ? Array.from({ length: 33 }, (_, i) => [x * Math.cos((i * Math.PI) / 32), y - x + x * Math.sin((i * Math.PI) / 32)]) : [[x, y], [-x, y]];
  return [[-x, -y], [x, -y], ...top].map((point) => new THREE.Vector2(...point));
};

export const arch = (w, h, d) => plate(new THREE.Shape(outline(w, h, true)), w, h, d);

export function frame(w, h, d, side, top, round) {
  const shape = new THREE.Shape(outline(w, h, round));
  const hole = outline(w - 2 * side, h - side - top, round).map((point) => point.setY(point.y + (side - top) / 2));
  shape.holes.push(new THREE.Path(hole.toReversed()));
  return plate(shape, w, h, d).translate(0, h / 2, 0);
}
