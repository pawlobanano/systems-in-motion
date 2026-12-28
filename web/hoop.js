import * as THREE from "three";
import { raw } from "./film.js";

const DRAW = 0.25;
const GAP = 0.3;
const WIDTH = 0.07;
const LINE = 0.12;
const SEGMENTS = 96;
const MOTION = matchMedia("(prefers-reduced-motion: no-preference)");
const LONG = 1.7;
const ASIDE = 0.9;
const CORNER = 6;
const CIRCLE = new THREE.RingGeometry(1, 1 + WIDTH, SEGMENTS, 1, Math.PI / 2);
const out = (t) => 1 - (1 - t) ** 3;

function ring() {
  const mesh = new THREE.Mesh(CIRCLE, new THREE.MeshBasicMaterial({ transparent: true, depthWrite: false }));
  mesh.rotation.x = -Math.PI / 2;
  mesh.renderOrder = 1;
  return { mesh, model: null, level: 0, age: 0 };
}

function frame(across, deep, corner = CORNER) {
  const geometry = CIRCLE.clone();
  const { position } = geometry.attributes;
  for (let i = 0; i < position.count; i++) {
    const [x, y] = [position.getX(i), position.getY(i)];
    const size = Math.hypot(x, y);
    const line = size > 1 + WIDTH / 2 ? LINE : 0;
    const reach = ((Math.abs(x) / size / (across + line)) ** corner + (Math.abs(y) / size / (deep + line)) ** corner) ** (-1 / corner);
    position.setXY(i, (x / size) * reach, (y / size) * reach);
  }
  return geometry;
}

function wrap(mesh, { outline, floor = 0 }) {
  const spans = ["x", "z"].map((axis) => outline.map((point) => point[axis])).map((all) => [Math.min(...all), Math.max(...all)]);
  const [across, deep] = spans.map(([from, to]) => (to - from) / 2);
  const long = floor > 0 || Math.max(across, deep) > LONG * Math.min(across, deep) || spans.some(([from, to]) => Math.abs(from + to) / 2 > ASIDE);
  const [x, z] = long ? spans.map(([from, to]) => (from + to) / 2) : [0, 0];
  if (mesh.geometry !== CIRCLE) mesh.geometry.dispose();
  const reach = Math.max(...outline.map((point) => Math.hypot(point.x, point.z))) + GAP;
  const round = !long && reach * WIDTH <= LINE;
  mesh.geometry = round ? CIRCLE : long ? frame(across + GAP, deep + GAP) : frame(reach, reach, 2);
  mesh.scale.setScalar(round ? reach : 1);
  mesh.position.set(x, floor + 0.02, z);
}

export class Hoop {
  constructor(bloom) {
    this.rings = [ring(), ring()];
    for (const { mesh } of this.rings) bloom.shield(mesh);
  }

  set(model) {
    const [now, old] = this.rings;
    if (now.model === model) return;
    this.rings.reverse();
    if (old.model === model) return;
    old.mesh.removeFromParent();
    old.model = model;
    old.level = MOTION.matches ? 0 : 1;
    old.age = 0;
    if (!model) return;
    wrap(old.mesh, model);
    model.group.add(old.mesh);
  }

  setTheme(exposure) {
    const pick = new THREE.Color().setStyle(getComputedStyle(document.documentElement).getPropertyValue("--pick").trim());
    pick.setRGB(...raw(pick.toArray(), exposure));
    for (const { mesh } of this.rings) mesh.material.color.copy(pick);
  }

  tick(dt) {
    const step = MOTION.matches ? dt / DRAW : 1;
    let moving = false;
    for (let i = 0; i < this.rings.length; i++) {
      const ring = this.rings[i];
      if (!ring.model) continue;
      ring.level = i === 0 ? Math.min(1, ring.level + step) : Math.max(0, ring.level - step);
      ring.age += dt;
      const drawn = i === 0 && MOTION.matches ? out(Math.min(1, ring.age / DRAW)) : 1;
      ring.mesh.material.opacity = ring.level;
      ring.mesh.geometry.setDrawRange(0, Math.ceil(SEGMENTS * drawn) * 6);
      moving ||= i === 0 ? ring.level < 1 || drawn < 1 : ring.level > 0;
      if (i === 1 && ring.level === 0) {
        ring.mesh.removeFromParent();
        ring.model = null;
      }
    }
    return moving;
  }
}
