import * as THREE from "three";
import { COLORS } from "./kit.js";
import { Probe } from "./probe.js";
import { swapped } from "./swap.js";

const SPEED = 4.5;
const TRAIL = [0.3, 0.6];
const ECHO = 0.75;

const TINTS = {
  dark: { req: [COLORS.req, 1.8], fail: [COLORS.fail, 1.8], jam: [COLORS.hot, 1.6] },
  light: { req: [0x1d4ed8, 1], fail: [0xe11d48, 1], jam: [0xd97706, 1] },
};
const SIMPLE = { dark: { req: [COLORS.req, 1], fail: [COLORS.fail, 1], jam: [COLORS.hot, 1] }, light: TINTS.light };

export class Packets {
  constructor(scene) {
    this.scene = scene;
    this.probe = new Probe();
    this.flying = [];
    this.effects = [];
    this.headGeometry = new THREE.SphereGeometry(0.13, 16, 12);
    this.ringGeometry = new THREE.TorusGeometry(0.6, 0.03, 8, 64);
    this.materials = {};
    for (const kind of Object.keys(TINTS.dark)) this.materials[kind] = new THREE.MeshBasicMaterial({ toneMapped: false });
    this.trail = TRAIL.map((_, i) => new THREE.MeshBasicMaterial({ toneMapped: false, transparent: true, depthWrite: false, opacity: 0.28 - i * 0.12 }));
    this.setTheme("dark");
  }

  setTheme(theme, simple) {
    const tints = simple ? SIMPLE : TINTS;
    for (const [kind, [colour, scale]] of Object.entries(tints[theme] ?? tints.dark)) this.materials[kind].color.set(colour).multiplyScalar(scale);
    for (const material of this.trail) material.color.copy(this.materials.req.color);
    this.probe.setTheme(theme);
  }

  get inFlight() {
    return this.flying.filter((packet) => packet.kind === "req").length;
  }

  launch(leg, kind, land, stop) {
    const parts = [0, ...(kind === "ping" ? [] : TRAIL)].map((offset, i) => {
      const mesh = this.part(kind, i);
      mesh.visible = false;
      this.scene.add(mesh);
      return { mesh, offset };
    });
    this.flying.push({ leg, kind, land, stop, parts, along: 0 });
  }

  part(kind, i) {
    if (kind === "ping") return this.probe.head();
    const mesh = new THREE.Mesh(this.headGeometry, i ? this.trail[i - 1] : this.materials.req);
    mesh.scale.setScalar(1 - i * 0.17);
    mesh.renderOrder = i ? -2 : 0;
    return mesh;
  }

  ring(position, kind, size) {
    if (kind === "ping") {
      const { width, grow } = this.probe;
      const mesh = this.probe.echo();
      this.scene.add(mesh);
      this.effects.push({ mesh, at: position, age: 0, life: 0.7, y: ECHO, from: width, to: width * grow, alpha: 1 });
      return;
    }
    const material = this.materials[kind].clone();
    material.transparent = true;
    const mesh = new THREE.Mesh(this.ringGeometry, material);
    mesh.rotation.x = Math.PI / 2;
    this.scene.add(mesh);
    this.effects.push({ mesh, at: position, age: 0, life: 0.7, y: 0.05, from: size * 0.6, to: size * 1.7, alpha: 0.6 });
  }

  look() {
    return {
      geometry: this.headGeometry,
      req: this.materials.req,
      jam: this.materials.jam,
      fail: this.materials.fail,
    };
  }

  lose(leg) {
    const lost = this.flying.filter((packet) => packet.leg === leg);
    this.flying = this.flying.filter((packet) => packet.leg !== leg);
    for (const { kind, land, parts } of lost) {
      for (const { mesh } of parts) this.scene.remove(mesh);
      const [{ mesh: head }] = parts;
      if (kind === "req" && head.visible) {
        const material = this.materials.fail.clone();
        material.transparent = true;
        const mesh = new THREE.Mesh(this.headGeometry, material);
        this.scene.add(mesh);
        this.effects.push({ mesh, at: head.position, age: 0, life: 0.9, y: head.position.y, from: 1, to: 1, alpha: 1 });
      }
      land();
    }
  }

  clear() {
    for (const packet of this.flying) for (const part of packet.parts) this.scene.remove(part.mesh);
    for (const effect of this.effects) this.dropRing(effect.mesh);
    this.flying = [];
    this.effects = [];
  }

  dropRing(mesh) {
    this.scene.remove(mesh);
    mesh.material.dispose();
  }

  lend() {
    return swapped(this, { flying: [], effects: [] });
  }

  meshes() {
    return [...this.flying.flatMap(({ parts }) => parts), ...this.effects].map(({ mesh }) => mesh);
  }

  tick(dt) {
    const landed = [];
    this.flying = this.flying.filter((packet) => {
      packet.along += SPEED * dt;
      const { curve, length } = packet.leg;
      const end = Math.min(length, packet.stop?.() ?? length);
      if (dt > 0 && packet.along >= end) {
        for (const part of packet.parts) this.scene.remove(part.mesh);
        landed.push(packet);
        return false;
      }
      for (const part of packet.parts) {
        const distance = Math.min(packet.along, end) - part.offset;
        part.mesh.visible = distance > 0;
        if (distance > 0) curve.getPointAt(distance / length, part.mesh.position);
      }
      return true;
    });
    for (const packet of landed) packet.land();

    this.effects = this.effects.filter((effect) => {
      effect.age += dt;
      const t = effect.age / effect.life;
      if (t >= 1) {
        this.dropRing(effect.mesh);
        return false;
      }
      effect.mesh.position.set(effect.at.x, effect.y, effect.at.z);
      effect.mesh.scale.setScalar(effect.from + (effect.to - effect.from) * t);
      effect.mesh.material.opacity = effect.alpha * (1 - t);
      return true;
    });
  }
}
