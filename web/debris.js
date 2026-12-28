import * as THREE from "three";
import { COLORS, glow, locate, look } from "./kit.js";
import { box } from "./shape.js";

const SHARDS = 10;
const SPARKS = 14;
const START = 0.3;

const noise = (i, k) => {
  const v = Math.sin(i * 127.1 + k * 311.7) * 43758.5453;
  return v - Math.floor(v);
};

function swarm(scene, geometry, material, count) {
  const mesh = new THREE.InstancedMesh(geometry, material, count);
  mesh.frustumCulled = false;
  mesh.visible = false;
  scene.add(mesh);
  return mesh;
}

export class Debris {
  constructor(scene) {
    this.red = new THREE.MeshStandardMaterial({ roughness: 0.5, transparent: true });
    this.shards = swarm(scene, box(0.3, 0.36, 0.05, [0, 0, 0], 0.02), this.red, SHARDS);
    this.sparks = swarm(scene, new THREE.BoxGeometry(0.1, 0.1, 0.1), glow(COLORS.hot), SPARKS);
    this.dummy = new THREE.Object3D();
    this.setTheme();
  }

  setTheme() {
    const [hot, power, size] = look.spark;
    this.red.color.set(look.loss);
    this.red.emissive.set(look.loss).multiplyScalar(0.35);
    this.sparks.material.emissive.set(hot);
    this.sparks.material.emissiveIntensity = power;
    this.size = size;
  }

  begin() {
    this.shards.visible = this.sparks.visible = false;
  }

  place(mesh, i) {
    this.dummy.updateMatrix();
    mesh.setMatrixAt(i, this.dummy.matrix);
    mesh.instanceMatrix.needsUpdate = true;
  }

  shatter(at, age, { size: [w, h], floor, lean, turn, alpha }) {
    const { dummy, shards } = this;
    shards.visible = alpha > 0.01;
    this.red.opacity = alpha;
    for (let i = 0; i < SHARDS; i++) {
      const [column, row] = [i % 5, Math.floor(i / 5)];
      const x = ((column + 0.5) / 5 - 0.5) * w;
      const y = ((row + 0.5) / 2 - 0.5) * h;
      const t = Math.max(0, age - (1 - row) * 0.03 - column * 0.025);
      const rest = floor - at.y + 0.03 + noise(i, 5) * 0.05;
      const fall = Math.max(rest, y + 0.5 * t - 5.5 * t * t);
      const flat = THREE.MathUtils.clamp((y - fall) / (y - rest), 0, 1);
      const spread = 1 - 0.14 * flat;
      locate(x * spread + (noise(i, 1) - 0.5) * 0.12 * flat, fall, (noise(i, 2) - 0.5) * 0.62 * flat, turn, at, dummy.position);
      dummy.rotation.set(THREE.MathUtils.lerp(lean, -Math.PI / 2, flat), turn + (noise(i, 3) - 0.5) * 1.4 * flat, 0, "YXZ");
      dummy.scale.setScalar((w / 1.22) * (1 - 0.18 * flat));
      this.place(shards, i);
    }
  }

  burst(at, age) {
    if (age < 0 || age > 0.9) return;
    const { dummy, sparks } = this;
    sparks.visible = true;
    dummy.rotation.set(0, 0, 0);
    for (let i = 0; i < SPARKS; i++) {
      const life = 0.5 + noise(i, 9) * 0.4;
      const t = Math.min(age, life);
      const angle = noise(i, 6) * Math.PI * 2;
      const far = START + (0.8 + noise(i, 7) * 1.6) * t;
      dummy.position.set(at.x + Math.sin(angle) * far, Math.max(0.05, at.y + (1.5 + noise(i, 8) * 2) * t - 4.9 * t * t), at.z + Math.cos(angle) * far);
      dummy.scale.setScalar(this.size * (1 - t / life));
      this.place(sparks, i);
    }
  }
}
