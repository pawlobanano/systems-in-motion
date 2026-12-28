import * as THREE from "three";
import { COLORS } from "./kit.js";
import { swapped } from "./swap.js";

const SIZE = 64;
const SLOTS = 3;
const MARK = 0.36;
const STEP = 0.46;
const PAD = 0.1;
const SLIDE = 0.25;
const LEAVE = 0.2;
const SHOW = 0.4;
const LEAST = 3.5;
const BODY = 1.6;
const REST = 0.95;
const PLACE = { up: 2, out: 0.9 };
const ORDER = 4;
const KINDS = { pass: { scale: 1, alpha: 1 }, fail: { scale: 1.15, alpha: 1 }, none: { scale: 0.6, alpha: 0.45 }, plate: { alpha: 0.85 } };
const TINTS = {
  dark: { pass: [COLORS.ping, 0.86], fail: [COLORS.fail, 1], none: [0xcdd0d5, 1], plate: [0x111317, 1] },
  light: { pass: [0x006f33, 1], fail: [0xb3132f, 1], none: [0x4d5057, 1, 1], plate: [0xffffff, 1] },
};
const ease = (t) => THREE.MathUtils.smoothstep(t, 0, 1);

function paint(canvas, kind) {
  const g = canvas.getContext("2d");
  const c = SIZE / 2;
  g.clearRect(0, 0, SIZE, SIZE);
  g.fillStyle = "#ffffff";
  g.beginPath();
  if (kind === "plate") {
    g.roundRect(0, 0, SIZE, SIZE, SIZE / 2);
  } else if (kind === "fail") {
    g.moveTo(c, 1);
    g.lineTo(SIZE - 1, c);
    g.lineTo(c, SIZE - 1);
    g.lineTo(1, c);
    g.closePath();
  } else {
    g.arc(c, c, c - 4, 0, 2 * Math.PI);
  }
  g.fill();
}

export class Beats {
  constructor(scene) {
    this.scene = scene;
    this.strips = new Map();
    this.leaving = [];
    this.right = new THREE.Vector3();
    this.back = new THREE.Vector3();
    this.up = new THREE.Vector3();
    this.spot = new THREE.Vector3();
    this.edge = new THREE.Vector3();
    this.materials = {};
    for (const kind of Object.keys(KINDS)) {
      const canvas = document.createElement("canvas");
      canvas.width = canvas.height = SIZE;
      paint(canvas, kind);
      const map = new THREE.CanvasTexture(canvas);
      map.colorSpace = THREE.SRGBColorSpace;
      this.materials[kind] = new THREE.SpriteMaterial({ map, transparent: true, opacity: KINDS[kind].alpha, depthTest: false, depthWrite: false, fog: false, toneMapped: false });
    }
    this.setTheme("dark");
  }

  setTheme(theme) {
    for (const [kind, [colour, scale, alpha = KINDS[kind].alpha]] of Object.entries(TINTS[theme] ?? TINTS.dark)) {
      this.materials[kind].color.set(colour).multiplyScalar(scale);
      this.materials[kind].opacity = alpha;
    }
    for (const strip of [...this.strips.values(), ...this.leaving]) for (const [kind, material] of Object.entries(strip.materials)) material.color.copy(this.materials[kind].color);
  }

  mark(kind, strip) {
    const sprite = new THREE.Sprite(strip.materials[kind]);
    sprite.renderOrder = kind === "plate" ? ORDER - 1 : ORDER;
    sprite.scale.setScalar(0);
    this.scene.add(sprite);
    return { sprite, kind };
  }

  sync(servers) {
    for (const [id, strip] of this.strips) {
      if (servers.has(id)) continue;
      this.strips.delete(id);
      this.leaving.push(strip);
    }
    for (const [id, at] of servers) {
      if (this.strips.has(id)) continue;
      const strip = { at, materials: {}, slide: 1, fade: 1, seen: 0, shown: false };
      for (const [kind, material] of Object.entries(this.materials)) strip.materials[kind] = material.clone();
      strip.plate = this.mark("plate", strip).sprite;
      strip.items = Array.from({ length: SLOTS }, () => this.mark("none", strip));
      this.strips.set(id, strip);
    }
  }

  push(id, kind) {
    const strip = this.strips.get(id);
    if (!strip) return;
    this.settle(strip);
    strip.items.push(this.mark(kind, strip));
    strip.slide = 0;
  }

  settle(strip) {
    for (const item of strip.items.splice(0, strip.items.length - SLOTS)) this.scene.remove(item.sprite);
  }

  drop(strip) {
    this.scene.remove(strip.plate);
    for (const item of strip.items) this.scene.remove(item.sprite);
    for (const material of Object.values(strip.materials)) material.dispose();
  }

  clear() {
    for (const strip of [...this.strips.values(), ...this.leaving]) this.drop(strip);
    this.strips.clear();
    this.leaving = [];
  }

  lend() {
    const swap = swapped(this, { strips: new Map(this.strips), leaving: [] });
    let out = null;
    return {
      swap: () => (out = swap()),
      keep: () => {
        const kept = [...this.strips.values(), ...this.leaving];
        for (const strip of [...out.strips.values(), ...out.leaving]) if (!kept.includes(strip)) this.drop(strip);
      },
    };
  }

  tick(dt, camera) {
    this.right.setFromMatrixColumn(camera.matrixWorld, 0);
    this.up.setFromMatrixColumn(camera.matrixWorld, 1);
    this.back.setFromMatrixColumn(camera.matrixWorld, 2).setY(0).normalize();
    this.leaving = this.leaving.filter((strip) => {
      strip.fade -= dt / LEAVE;
      if (strip.fade > 0) return true;
      this.drop(strip);
      return false;
    });
    for (const strip of this.strips.values()) this.place(strip, dt, camera);
    for (const strip of this.leaving) this.place(strip, dt, camera);
  }

  unit(camera) {
    const width = camera.view?.width;
    if (!width) return Infinity;
    const x = this.edge.copy(this.spot).add(this.right).project(camera).x;
    return (Math.abs(x - this.edge.copy(this.spot).project(camera).x) * width) / 2;
  }

  place(strip, dt, camera) {
    strip.slide = Math.min(1, strip.slide + dt / SLIDE);
    const s = ease(strip.slide);
    const extra = strip.items.length - SLOTS;
    this.spot.copy(strip.at).addScaledVector(this.back, PLACE.out).setY(strip.at.y + PLACE.up);
    const mark = Math.max(MARK, LEAST / this.unit(camera));
    const wide = (mark / MARK) * ((SLOTS - 1) * STEP + MARK + PAD * 2);
    strip.shown = wide <= BODY * (strip.shown ? 1 : REST);
    strip.seen = THREE.MathUtils.clamp(strip.seen + ((strip.shown ? 1 : -1) * dt) / SHOW, 0, 1);
    for (const kind in strip.materials) strip.materials[kind].opacity = this.materials[kind].opacity * ease(strip.seen);
    strip.plate.visible = strip.seen > 0;
    const size = mark * ease(strip.at.y + 1) * Math.max(0, strip.fade);
    const k = size / MARK;
    strip.plate.scale.set(k * ((SLOTS - 1) * STEP + MARK + PAD * 2), k * (MARK + PAD * 2), 1);
    this.spot.addScaledVector(this.up, ((MARK - mark) * (MARK + PAD * 2)) / MARK / 2);
    strip.plate.position.copy(this.spot);
    for (let i = 0; i < strip.items.length; i++) {
      const item = strip.items[i];
      const last = i === strip.items.length - 1;
      const slot = extra > 0 && !last ? i - s : Math.min(i, SLOTS - 1);
      const grow = extra > 0 && last ? s : extra > 0 && i === 0 ? 1 - s : 1;
      item.sprite.visible = strip.seen > 0;
      item.sprite.scale.setScalar(size * KINDS[item.kind].scale * grow);
      item.sprite.position.copy(this.spot).addScaledVector(this.right, ((slot - 1) * STEP * mark) / MARK);
    }
    if (strip.slide >= 1 && extra > 0) this.settle(strip);
  }
}
