import * as THREE from "three";
import { raw } from "./film.js";
import { hazed } from "./haze.js";
import { setPrint } from "./kit.js";
import { setCopper } from "./wire.js";

const LASTS = 0.5;
const SPAN = 200;
const MOTION = matchMedia("(prefers-reduced-motion: no-preference)");
const smooth = (t) => t * t * (3 - 2 * t);
const rgb = (colour) => new THREE.Color(colour).toArray();
const blend = (from, to, k) => from.map((value, i) => value + (to[i] - value) * k);

function light() {
  const size = 256;
  const pixels = new Uint8Array(size * size * 4).fill(255);
  for (let i = 0; i < size * size; i++) {
    const r = (Math.hypot((i % size) + 0.5 - size / 2, Math.floor(i / size) + 0.5 - size / 2) * 2) / size;
    const alpha = r < 0.45 ? 1 - (0.65 * r) / 0.45 : (0.35 * (1 - r)) / 0.55;
    pixels[i * 4 + 3] = Math.round(255 * Math.max(0, alpha));
  }
  const texture = new THREE.DataTexture(pixels, size, size);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.magFilter = THREE.LinearFilter;
  texture.minFilter = THREE.LinearMipmapLinearFilter;
  texture.generateMipmaps = true;
  texture.needsUpdate = true;
  return texture;
}

const look = ({ haze, exposure, warmth, bounce: [shade, share] }, { page, floor, grid = 0, pool = 0, wide = 1, print = [0, 0], wire }) => ({
  page: haze ? raw(rgb(page), exposure) : rgb(page),
  floor: rgb(floor),
  grid: rgb(grid),
  pool: rgb(pool),
  bounce: blend(rgb(shade), rgb(pool || floor), share),
  wide: [wide],
  print: rgb(print[0]),
  depth: [print[1]],
  wire: raw(rgb(wire[0]), exposure),
  solid: [wire[1]],
  warmth: [warmth],
});

export class Ground {
  constructor(scene, haze, sky) {
    this.scene = scene;
    this.sky = sky;
    this.tone = null;
    this.move = null;
    this.share = null;
    this.state = null;

    this.floor = new THREE.Mesh(new THREE.PlaneGeometry(500, 500), hazed(new THREE.MeshStandardMaterial(), haze));
    this.floor.rotation.x = -Math.PI / 2;
    this.floor.receiveShadow = true;

    this.grid = new THREE.GridHelper(SPAN, SPAN, "white", "white");
    hazed(this.grid.material, haze);
    this.grid.material.transparent = true;
    this.grid.position.y = 0.003;
    this.grid.renderOrder = -3;

    this.pool = new THREE.Mesh(new THREE.CircleGeometry(18, 64), new THREE.MeshBasicMaterial({ map: light(), transparent: true, depthWrite: false, blending: THREE.AdditiveBlending }));
    this.pool.rotation.x = -Math.PI / 2;
    this.pool.position.y = 0.006;
    this.pool.renderOrder = -4;
    scene.add(this.floor, this.grid, this.pool);
  }

  centre({ x, z }) {
    this.pool.position.set(x, 0.006, z);
  }

  set(theme, tone) {
    const [roughness, metalness] = theme.floor;
    Object.assign(this.floor.material, { roughness, metalness });
    for (const part of ["grid", "pool"]) {
      this[part].visible = theme[part] > 0;
      this[part].material.opacity = theme[part];
    }
    this.tone = tone;
    this.move = null;
    this.draw(look(theme, tone));
  }

  aim(theme, tone) {
    if (tone === this.tone) return;
    this.tone = tone;
    this.move = { from: this.state, to: look(theme, tone), t: 0 };
  }

  step(dt) {
    const { move, share } = this;
    if (!move) return;
    const flows = MOTION.matches;
    if (share === null) move.t = flows ? Math.min(move.t + dt / LASTS, 1) : 1;
    const k = flows ? (share ?? smooth(move.t)) : Math.round(share ?? 1);
    this.draw(Object.fromEntries(Object.entries(move.to).map(([part, to]) => [part, blend(move.from[part], to, k)])));
    if (share === null && move.t === 1) this.move = null;
  }

  steer(share) {
    this.share = share;
    if (share === null) this.finish();
  }

  finish() {
    if (this.move) this.step(Infinity);
  }

  lend() {
    const { tone, move, state } = this;
    return () => {
      Object.assign(this, { tone, move, share: null });
      this.draw(state);
    };
  }

  draw(state) {
    this.state = state;
    const { scene, sky, floor, grid, pool } = this;
    scene.background.setRGB(...state.page);
    scene.fog.color.copy(scene.background);
    floor.material.color.setRGB(...state.floor);
    grid.material.color.setRGB(...state.grid);
    pool.material.color.setRGB(...state.pool);
    pool.scale.setScalar(state.wide[0]);
    sky.groundColor.setRGB(...state.bounce);
    setPrint(state.print, state.depth[0]);
    setCopper(state.wire, state.solid[0], state.warmth[0]);
  }
}
