import * as THREE from "three";
import { waiting } from "./traffic.js";

const GAP = 0.5;
const SLIDE = 8;
const ENTER = 4.5;
const FADE = 0.9;
const TURN = 0.2;

function frontOf({ curve, length }, clearance) {
  const end = curve.getPointAt(1);
  for (let along = length; along > 0; along -= 0.02) {
    const p = curve.getPointAt(along / length);
    if (Math.hypot(p.x - end.x, p.z - end.z) >= clearance) return along;
  }
  return 0;
}

export class Queue {
  constructor(scene, linkId, leg, clearance, look) {
    this.scene = scene;
    this.linkId = linkId;
    this.leg = leg;
    this.clearance = clearance;
    this.look = look;
    this.front = frontOf(leg, clearance);
    this.length = 0;
    this.dots = [];
    this.entering = [];
    this.fading = [];
  }

  get idle() {
    return !this.dots.length && !this.entering.length && !this.fading.length;
  }

  slot(i) {
    return Math.max(0, this.front - i * GAP);
  }

  tail() {
    return this.length === 0 ? this.leg.length : this.slot(waiting(this.length));
  }

  refit() {
    const front = frontOf(this.leg, this.clearance);
    for (const dot of [...this.dots, ...this.entering, ...this.fading]) dot.along += front - this.front;
    this.front = front;
  }

  setLength(length) {
    this.length = length;
    const count = waiting(length);
    while (this.dots.length < count) {
      const dot = { mesh: this.add(), along: this.slot(this.dots.length), tone: 0 };
      this.place(dot);
      this.dots.push(dot);
    }
    while (this.dots.length > count) this.entering.push(this.dots.shift());
  }

  lose() {
    this.dots.splice(0).forEach((dot, i) => {
      dot.mesh.material.color.copy(this.look.fail.color);
      this.fading.push({ ...dot, t: -i * 0.06 });
    });
    this.length = 0;
  }

  clear() {
    for (const dot of [...this.dots, ...this.entering, ...this.fading]) this.remove(dot.mesh);
    this.dots = [];
    this.entering = [];
    this.fading = [];
    this.length = 0;
  }

  meshes() {
    return [...this.dots, ...this.entering, ...this.fading].map(({ mesh }) => mesh);
  }

  add() {
    const material = this.look.req.clone();
    material.transparent = true;
    const mesh = new THREE.Mesh(this.look.geometry, material);
    this.scene.add(mesh);
    return mesh;
  }

  remove(mesh) {
    this.scene.remove(mesh);
    mesh.material.dispose();
  }

  point(along, target = new THREE.Vector3()) {
    return this.leg.curve.getPointAt(THREE.MathUtils.clamp(along / this.leg.length, 0, 1), target);
  }

  place(dot) {
    this.point(dot.along, dot.mesh.position);
  }

  tick(dt) {
    const ease = Math.min(1, dt * SLIDE);
    this.dots.forEach((dot, i) => {
      dot.along += (this.slot(i) - dot.along) * ease;
      dot.tone = Math.min(1, dot.tone + dt / TURN);
      dot.mesh.material.color.lerpColors(this.look.req.color, this.look.jam.color, dot.tone);
      this.place(dot);
    });
    this.entering = this.entering.filter((dot) => {
      dot.along += ENTER * dt;
      dot.mesh.material.color.copy(this.look.jam.color);
      this.place(dot);
      if (dot.along < this.leg.length) return true;
      this.remove(dot.mesh);
      return false;
    });
    this.fading = this.fading.filter((dot) => {
      dot.t += dt / FADE;
      if (dot.t >= 1) {
        this.remove(dot.mesh);
        return false;
      }
      this.place(dot);
      if (dot.t <= 0) return true;
      dot.mesh.position.y -= 0.4 * dot.t * dot.t;
      dot.mesh.material.opacity = 1 - dot.t;
      return true;
    });
  }
}
