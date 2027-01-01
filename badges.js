import * as THREE from "three";
import { BOX, paint } from "./signs.js";
import { swapped } from "./swap.js";

const SCALE = 0.85;
const POP = 0.18;
const HOLD = 0.55;
const LIFE = { fail: 1.1, rejected: 1.3 };
const TINTS = { dark: { fail: "#ff4d6a", rejected: "#ffa53d" }, light: { fail: "#e11d48", rejected: "#d97706" } };

const settle = (t) => 1 + 2.4 * Math.pow(t - 1, 3) + 1.4 * Math.pow(t - 1, 2);

export class Badges {
  constructor(scene) {
    this.scene = scene;
    this.live = [];
    this.end = new THREE.Vector3();
    this.maps = {};
    for (const kind of ["fail", "rejected"]) {
      const canvas = document.createElement("canvas");
      canvas.width = canvas.height = BOX;
      const map = new THREE.CanvasTexture(canvas);
      map.colorSpace = THREE.SRGBColorSpace;
      this.maps[kind] = { canvas, map };
    }
    this.setTheme("dark");
  }

  setTheme(theme) {
    this.shade = theme === "dark" ? 0.8 : 1;
    for (const { sprite } of this.live) sprite.material.color.setScalar(this.shade);
    for (const [kind, { canvas, map }] of Object.entries(this.maps)) {
      paint(canvas.getContext("2d"), kind, { tint: (TINTS[theme] ?? TINTS.dark)[kind], edge: "#ffffff", glyph: "#ffffff" });
      map.needsUpdate = true;
    }
  }

  show(kind, key, at, to = null) {
    const same = this.live.find((badge) => badge.key === key);
    if (same && same.age < same.life * HOLD) {
      same.age = Math.min(same.age, POP);
      return;
    }
    if (same) same.key = null;
    const material = new THREE.SpriteMaterial({ map: this.maps[kind].map, transparent: true, depthTest: false, fog: false, toneMapped: false });
    material.color.setScalar(this.shade);
    const sprite = new THREE.Sprite(material);
    sprite.renderOrder = 10;
    sprite.scale.setScalar(0);
    this.scene.add(sprite);
    this.live.push({ key, sprite, at, to, age: 0, life: LIFE[kind] });
  }

  remove(sprite) {
    this.scene.remove(sprite);
    sprite.material.dispose();
  }

  clear() {
    for (const { sprite } of this.live) this.remove(sprite);
    this.live = [];
  }

  lend() {
    return swapped(this, { live: [] });
  }

  meshes() {
    return this.live.map(({ sprite }) => sprite);
  }

  tick(dt) {
    this.live = this.live.filter((badge) => {
      badge.age += dt;
      const t = badge.age / badge.life;
      if (t >= 1) {
        this.remove(badge.sprite);
        return false;
      }
      badge.sprite.scale.setScalar(SCALE * settle(Math.min(1, badge.age / POP)));
      const fade = Math.max(0, (t - HOLD) / (1 - HOLD));
      badge.sprite.material.opacity = 1 - fade;
      const ease = 1 - Math.pow(1 - fade, 3);
      badge.at(badge.sprite.position);
      if (badge.to) badge.sprite.position.lerp(badge.to(this.end), ease);
      else badge.sprite.position.y += 0.3 * ease;
      return true;
    });
  }
}
