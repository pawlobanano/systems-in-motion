import * as THREE from "three";
import { OrbitControls } from "three/addons/controls/OrbitControls.js";
import { RoomEnvironment } from "three/addons/environments/RoomEnvironment.js";
import { OutputPass } from "three/addons/postprocessing/OutputPass.js";
import { CSS2DRenderer } from "three/addons/renderers/CSS2DRenderer.js";
import { Afterglow } from "./afterglow.js";
import { Bloom } from "./bloom.js";
import { flicker } from "./flicker.js";
import { blank, gpu, refusal, shadows } from "./gpu.js";
import { Ground } from "./ground.js";
import { Haze, fogRange } from "./haze.js";
import { early, loop } from "./loop.js";
import { nearest } from "./nearest.js";
import { damping, orbit, swing } from "./orbit.js";
import { pinch } from "./pinch.js";
import { Smooth } from "./smooth.js";
import { Split } from "./split.js";
import { slide } from "./spread.js";
import { SLOP } from "./tap.js";
import { tiltShiftPass } from "./tiltshift.js";

const THEMES = {
  dark: {
    fog: [-2, 53],
    haze: 0,
    floor: [1, 0.25],
    grid: 0,
    pool: 0.22,
    warmth: 0.6,
    sky: [0xb5bdd5, 0.6],
    bounce: [0x060709, 0.25],
    key: 2.2,
    rim: 1.3,
    shadow: 1,
    tilt: [2.2, 1],
    bloom: [0.35, 0.95],
    exposure: 0.95,
    environment: 0.22,
  },
  light: {
    fog: null,
    haze: 1,
    floor: [0.85, 0],
    grid: 0.5,
    pool: 0,
    warmth: 0.25,
    sky: [0xffffff, 0.95],
    bounce: [0xa29e98, 0.5],
    key: 2.3,
    rim: 0.45,
    shadow: 0.25,
    tilt: [2.2, 1.5],
    bloom: [0, 1],
    exposure: 0.95,
    environment: 0.32,
  },
};
const VIEW = new THREE.Vector3(1, 0.92, 1).normalize();
const SIDE = Math.atan2(VIEW.x, VIEW.z);
const TILT = Math.acos(VIEW.y);
const LENS = 26;
const REACH = [16, 90];
const TURNED = THREE.MathUtils.degToRad(25);
const CALM = 1;
const MARGIN = 24;
const CLEAR = 16;
const BUDGET = 1.5e6;
const DRIFT = 1e-14;
const COARSE = matchMedia("(pointer: coarse)");
const MOTION = matchMedia("(prefers-reduced-motion: no-preference)");
const widen = (fov, by) => THREE.MathUtils.radToDeg(2 * Math.atan(Math.tan(THREE.MathUtils.degToRad(fov) / 2) * by));
const pixelsPerUnit = (height, lens) => height / 2 / Math.tan(THREE.MathUtils.degToRad(lens / 2));
const ease = (t) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);
const settle = (t) => 1 - (1 - t) ** 2;

export class World {
  constructor(container, hue, simple) {
    this.container = container;
    this.hue = hue;
    this.simple = simple;
    this.tickers = new Set();
    this.after = new Set();
    this.move = null;
    this.orbit = orbit();
    this.loose = false;
    this.calm = 0;
    this.way = "";
    this.landed = null;
    this.loosened = null;
    this.slept = null;
    this.time = () => 0;
    this.awake = false;
    this.stale = true;
    this.kept = 0;
    this.held = false;
    this.stirred = false;
    this.then = null;
    this.frames = 0;
    this.refused = false;

    const renderer = this.makeRenderer();
    renderer.shadowMap.type = THREE.PCFShadowMap;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    container.appendChild(renderer.domElement);
    this.renderer = renderer;
    renderer.domElement.addEventListener("webglcontextrestored", () => this.compile());
    const step = (now) => this.step(now);
    this.loop = loop((on) => {
      this.last = performance.now();
      this.brisk = on;
      renderer.setAnimationLoop(on ? step : null);
    });

    this.labels = new CSS2DRenderer();
    this.labels.domElement.className = "labels";
    container.appendChild(this.labels.domElement);

    const scene = new THREE.Scene();
    scene.background = new THREE.Color();
    scene.fog = new THREE.Fog();
    scene.matrixWorldAutoUpdate = false;
    this.scene = scene;
    this.layers = new Map([[this.labels, scene]]);
    if (!this.refused) this.addRoom();

    this.camera = new THREE.PerspectiveCamera(LENS, 1, 0.5, 400);
    this.offset = new THREE.Vector2();
    this.eye = new THREE.Vector3();
    this.camera.position.copy(VIEW).multiplyScalar(90);
    this.controls = new OrbitControls(this.camera, this.labels.domElement);
    Object.assign(this.controls, {
      enableDamping: true,
      enablePan: false,
      minDistance: REACH[0],
      maxDistance: REACH[1],
      minPolarAngle: 0.45,
      maxPolarAngle: 1.2,
      rotateSpeed: 0.6,
      zoomSpeed: 0.7,
    });
    this.pinch = pinch(this.controls, () => Boolean(this.move));
    this.aim = this.controls.target.clone();
    this.controls.addEventListener("start", () => {
      const turn = this.move?.turn;
      const slack = (SLOP * 2 * Math.PI * this.controls.rotateSpeed) / this.labels.domElement.clientHeight;
      this.held = true;
      this.labels.domElement.classList.add("held");
      this.ask();
      this.orbit.start(turn ? SIDE : this.controls.getAzimuthalAngle(), turn ? TILT : this.controls.getPolarAngle(), slack);
    });
    this.controls.addEventListener("end", () => {
      this.held = false;
      this.labels.domElement.classList.remove("held");
      if (this.orbit.end(this.controls.getAzimuthalAngle(), this.controls.getPolarAngle())) this.swung?.();
    });

    this.addLights();
    this.addFloor();

    this.composer = new Smooth(renderer, new THREE.WebGLRenderTarget(1, 1, { type: THREE.HalfFloatType, stencilBuffer: true }), () => COARSE.matches);
    this.split = new Split(scene, this.camera);
    this.composer.addPass(this.split);
    this.bloom = new Bloom(new THREE.Vector2(1, 1), 0, 0.5);
    this.composer.addPass(this.bloom);
    this.shiftX = tiltShiftPass();
    this.shiftY = tiltShiftPass();
    this.range = this.shiftY.uniforms.range.value;
    this.band = 1;
    this.level = this.sharp = this.shiftY.uniforms.focus.value;
    this.raycaster = new THREE.Raycaster();
    this.pointer = new THREE.Vector2();
    this.composer.addPass(this.shiftX);
    this.composer.addPass(this.shiftY);
    this.composer.addPass(new OutputPass());
    this.flicker = flicker();
    this.afterglow = new Afterglow();
    this.composer.addPass(this.afterglow);
    this.setTheme("dark");

    new ResizeObserver(() => this.resize()).observe(container);
    this.sleep(false);
  }

  makeRenderer() {
    try {
      const renderer = new THREE.WebGLRenderer({ powerPreference: "high-performance" });
      renderer.shadowMap.enabled = shadows(gpu(renderer.getContext()));
      return renderer;
    } catch (error) {
      if (!refusal()) throw error;
      this.refused = true;
      return blank();
    }
  }

  addRoom() {
    this.scene.environment = new THREE.PMREMGenerator(this.renderer).fromScene(new RoomEnvironment(), 0.04).texture;
  }

  renew() {
    this.addRoom();
    this.composer.render();
  }

  addLights() {
    this.sky = new THREE.HemisphereLight();
    this.scene.add(this.sky);
    const key = (this.key = new THREE.DirectionalLight(0xfff2e6));
    key.position.set(-12, 24, 8);
    key.castShadow = true;
    key.shadow.mapSize.set(2048, 2048);
    Object.assign(key.shadow.camera, { left: -26, right: 26, top: 26, bottom: -26, near: 1, far: 80 });
    key.shadow.bias = -0.0004;
    key.shadow.normalBias = 0.03;
    key.shadow.radius = 5;
    this.scene.add(key);
    const rim = (this.rim = new THREE.DirectionalLight(0xb0bedc));
    rim.position.set(18, 9, -20);
    this.scene.add(rim);
  }

  addFloor() {
    this.haze = { hazeColour: { value: this.scene.background }, hazeRange: { value: new THREE.Vector3(0, 1, 0) } };
    this.hazer = new Haze(this.haze.hazeRange.value);
    this.ground = new Ground(this.scene, this.haze, this.sky);
  }

  tint(hue) {
    this.hue = hue;
    this.ground.aim(THEMES[this.theme], hue[this.theme]);
    this.ask();
  }

  setTheme(name) {
    this.theme = name;
    const t = THEMES[name];
    const full = !this.simple();
    this.ground.set(t, this.hue[name]);
    this.fogRange = fogRange(t.fog, this.camera.far);
    this.haze.hazeRange.value.z = t.haze;
    this.sky.color.set(t.sky[0]);
    this.sky.intensity = t.sky[1];
    this.key.intensity = t.key;
    this.rim.intensity = t.rim;
    this.key.shadow.intensity = full ? t.shadow : 0;
    this.renderer.shadowMap.autoUpdate = full;
    [this.bloom.strength, this.bloom.threshold] = t.bloom;
    this.bloom.enabled = full && t.bloom[0] > 0;
    this.shiftX.enabled = this.shiftY.enabled = full;
    this.renderer.toneMappingExposure = t.exposure;
    this.scene.environmentIntensity = t.environment;
    [this.tilt, this.depth] = t.tilt;
    this.blur(...(this.size ?? [this.container.clientWidth || 1, this.container.clientHeight || 1]));
    this.ask();
  }

  blur(width, height, tall = innerHeight) {
    this.size = [width, height, tall];
    this.shiftX.uniforms.delta.value.set(this.tilt / width, 0);
    this.shiftY.uniforms.delta.value.set(0, this.tilt / height);
    for (const pass of [this.shiftX, this.shiftY]) pass.uniforms.range.value = this.range * this.depth * this.band * (tall / height);
  }

  sharpen(at) {
    this.sharp = at;
    for (const pass of [this.shiftX, this.shiftY]) pass.uniforms.focus.value = at;
  }

  resize() {
    this.stale = !this.awake;
    if (this.stale) return;
    const width = this.container.clientWidth;
    const height = this.container.clientHeight;
    if (!width || !height) return;
    const { left, top } = this.container.getBoundingClientRect();
    const last = this.box;
    const same = last?.wide === innerWidth && last.tall === innerHeight;
    if (same && last.left === left && last.top === top && last.width === width && last.height === height) return;
    if (last) {
      this.camera.fov = widen(this.camera.fov, height / last.height);
      this.offset.x += left - last.left + (width - last.width) / 2;
      this.offset.y += top - last.top + (height - last.height) / 2;
      this.sharpen(1 - (last.top + (1 - this.sharp) * last.height - top) / height);
    }
    this.box = this.framed ? { left, top, width, height, wide: innerWidth, tall: innerHeight } : null;
    const ratio = Math.min(devicePixelRatio, 2, COARSE.matches ? Math.sqrt(BUDGET / (width * height)) : Infinity);
    if (ratio !== this.renderer.getPixelRatio()) {
      this.renderer.setPixelRatio(ratio);
      this.composer.setPixelRatio(ratio);
    }
    this.renderer.setSize(width, height);
    this.composer.setSize(width, height);
    for (const layer of this.layers.keys()) layer.setSize(width, height);
    this.camera.aspect = width / height;
    this.applyOffset();
    this.blur(width, height);
    this.hazer.fit({ top, height, ratio });
    if (this.framed) this.focus(this.framed, { duration: 0.5, curve: last ? settle : ease });
    if (this.move && !same && !MOTION.matches) {
      this.move.t = 1;
      this.glide(0);
      this.landed?.();
    }
    if (!same) this.hazer.finish();
    if (last) {
      this.fog(this.controls.getDistance());
      this.scene.updateMatrixWorld();
      this.composer.render();
      this.annotate();
    }
    this.ask();
  }

  sleep(on, covered) {
    if (covered) {
      this.calm = 0;
      this.setLoose(false);
    }
    if (this.awake === !on) return;
    this.awake = !on;
    if (on) {
      this.slept?.();
      this.then = null;
      this.kept = this.move ? 0 : this.orbit.zoom(this.controls.getDistance());
    }
    this.loop.sleep(on);
    if (this.stale && this.awake) this.resize();
  }

  ask() {
    this.loop.ask();
  }

  shot() {
    const { domElement } = this.renderer;
    const copy = document.createElement("canvas");
    [copy.width, copy.height] = [domElement.width, domElement.height];
    this.paint();
    copy.getContext("2d").drawImage(domElement, 0, 0);
    return copy;
  }

  paint() {
    this.composer.render();
    for (const draw of this.after) draw();
  }

  drawn(done) {
    if (!this.awake) return done();
    this.frames = 2;
    this.then = done;
    this.ask();
  }

  hurries() {
    return !(COARSE.matches || this.simple()) || this.brisk || this.held || Boolean(this.move || this.then) || Boolean(this.urgent?.());
  }

  step(now) {
    if (early(now - this.last, this.hurries())) return;
    const dt = Math.min(Math.max(now - this.last, 0) / 1000, 0.05);
    this.last = now;
    let moving = false;
    for (const tick of this.tickers) moving = tick(dt) || moving;
    this.glide(dt);
    this.hazer.step(dt);
    this.ground.step(dt);
    this.controls.dampingFactor = this.pinch.damping(damping(dt));
    const moved = this.controls.update();
    this.stirred = moved;
    const drift = this.camera.position.distanceToSquared(this.eye) > DRIFT;
    this.eye.copy(this.camera.position);
    this.brisk = moved || drift || Boolean(this.hazer.move || this.ground.move) || this.afterglow.enabled;
    const depth = this.controls.getDistance();
    if (this.orbit.settle(dt, moved, Boolean(this.move), this.controls.getAzimuthalAngle(), this.controls.getPolarAngle(), depth, this.shift())) this.refit();
    const loose = Boolean(this.framed) && !this.move && this.orbit.loose(dt, depth, this.loose, this.shift());
    const turned = Boolean(this.framed) && !loose && !this.move && !moved && !this.held && this.heading().angleTo(VIEW) > TURNED;
    this.calm = turned ? this.calm + dt : 0;
    this.setLoose(loose);
    this.fog(depth);
    this.scene.updateMatrixWorld();
    this.afterglow.limit(this.flicker(dt, this.time()));
    this.paint();
    this.annotate();
    if (this.then && --this.frames === 0) {
      const then = this.then;
      this.then = null;
      then();
    }
    this.loop.end(moving || drift || this.held || Boolean(this.move || this.hazer.move || this.ground.move || this.then) || this.afterglow.enabled || (this.loose && !this.orbit.away(depth, this.shift())) || (turned && !this.way));
  }

  annotate() {
    for (const [layer, root] of this.layers) layer.render(root, this.camera);
  }

  compile() {
    const { renderer, scene, camera, composer } = this;
    renderer.setRenderTarget(composer.readBuffer);
    renderer.compile(scene, camera);
    renderer.setRenderTarget(null);
  }

  scrolls(page) {
    this.controls.enableZoom = !page;
  }

  shade(on) {
    this.labels.domElement.inert = on;
  }

  shift() {
    return this.controls.target.distanceTo(this.aim);
  }

  still() {
    return this.awake && !this.move && !this.stirred && !this.held;
  }

  refit() {
    if (this.framed) this.focus(this.framed, { duration: 0.6 });
  }

  take(event) {
    this.controls.domElement.dispatchEvent(new PointerEvent(event.type, event));
    this.controls.domElement.setPointerCapture(event.pointerId);
  }

  zoom(event) {
    if (!this.controls.enableZoom) return;
    event.preventDefault();
    this.controls.domElement.dispatchEvent(new WheelEvent(event.type, event));
  }

  release({ pointerId, pointerType }) {
    this.controls.domElement.dispatchEvent(new PointerEvent("pointercancel", { pointerId, pointerType }));
  }

  setLoose(loose) {
    this.loose = loose;
    const way = loose ? "fit" : this.calm >= CALM ? "home" : "";
    if (way === this.way) return;
    this.way = way;
    this.loosened?.(way);
  }

  halfSize(element) {
    const layer = this.labels.domElement;
    const home = element.parentNode;
    const display = element.style.display;
    if (home !== layer) layer.append(element);
    element.style.display = "";
    const half = [element.offsetWidth / 2, element.offsetHeight / 2];
    element.style.display = display;
    if (home !== layer) element.remove();
    return half;
  }

  focus(marks, { reset = false, lens = this.lens ?? this.camera.fov, least = this.least ?? [0, 0], band = this.wide ?? 1, duration = 2.4, curve = ease, trial = null } = {}) {
    if (!trial) {
      this.framed = marks;
      this.least = least;
      this.lens = lens;
      this.wide = band;
      if (!this.awake) this.kept = 0;
    }
    const width = this.container.clientWidth;
    const height = this.container.clientHeight;
    if (!width || !height || !marks.length) return;
    const areas = trial ?? this.areas?.() ?? [{ left: 0, right: width, top: 0, bottom: height }];
    if (!areas.length) return;
    const aim = reset || Boolean(this.move?.turn);
    const direction = aim ? VIEW.clone() : this.heading();
    const right = new THREE.Vector3(0, 1, 0).cross(direction).normalize();
    const up = direction.clone().cross(right);

    const centre = new THREE.Vector3();
    let [x0, x1, y0, y1] = [Infinity, -Infinity, Infinity, -Infinity];
    for (const { at } of marks) {
      const x = at.dot(right);
      const y = at.dot(up);
      [x0, x1, y0, y1] = [Math.min(x0, x), Math.max(x1, x), Math.min(y0, y), Math.max(y1, y)];
      centre.add(at);
    }
    centre.divideScalar(marks.length);
    const target = centre
      .clone()
      .addScaledVector(right, (x0 + x1) / 2 - centre.dot(right))
      .addScaledVector(up, (y0 + y1) / 2 - centre.dot(up));
    const tall = height - (this.brim?.() ?? 0);
    const perUnit = pixelsPerUnit(tall, lens);
    const fov = widen(lens, height / tall);
    const { classList } = this.labels.domElement;
    classList.add("sizing");
    classList.toggle("trial", Boolean(trial));
    const seen = marks.map(({ at, element, hold = { x: 0.5, y: 0.5 } }) => {
      const from = at.clone().sub(target);
      return [from.dot(right), from.dot(up), from.dot(direction), hold, ...(element ? this.halfSize(element) : [0, 0])];
    });
    classList.remove("sizing", "trial");
    const parts = (distance) =>
      seen.map(([x, y, depth, hold, halfWidth, halfHeight]) => {
        const scale = perUnit / Math.max(distance - depth, this.camera.near);
        return { left: x * scale - 2 * hold.x * halfWidth, right: x * scale + 2 * (1 - hold.x) * halfWidth, top: -y * scale - 2 * hold.y * halfHeight, bottom: -y * scale + 2 * (1 - hold.y) * halfHeight };
      });
    const frame = (shapes) => {
      const box = { left: Infinity, right: -Infinity, top: Infinity, bottom: -Infinity };
      for (const part of shapes) {
        box.left = Math.min(box.left, part.left);
        box.right = Math.max(box.right, part.right);
        box.top = Math.min(box.top, part.top);
        box.bottom = Math.max(box.bottom, part.bottom);
      }
      return box;
    };
    const reach = perUnit / pixelsPerUnit(tall, LENS);
    const limits = [REACH[0] * reach, REACH[1] * reach];
    const fit = (area) => {
      const { margin = MARGIN, view = { top: 0, bottom: height }, beside } = area;
      const room = [area.right - area.left - 2 * margin, area.bottom - area.top - 2 * margin];
      const place = (distance) => {
        const shapes = parts(distance);
        const box = frame(shapes);
        const spare = [(room[0] - box.right + box.left) / 2, (room[1] - box.bottom + box.top) / 2];
        const [dx, dy] = [area.left + margin + spare[0] - box.left, area.top + margin + spare[1] - box.top];
        const aside = beside ? slide(shapes, { left: beside.left - CLEAR - dx, top: beside.top - CLEAR - dy }, spare) : 0;
        const share = Math.min(aside, 1);
        return { shapes, clear: spare[0] >= 0 && spare[1] >= 0 && aside <= 1, dx: dx - share * spare[0], dy: dy - share * spare[1] };
      };
      const fits = (distance) => place(distance).clear;
      let [near, far] = limits;
      if (fits(near)) far = near;
      for (let i = 0; i < 24 && near < far; i++) {
        const middle = (near + far) / 2;
        if (fits(middle)) far = middle;
        else near = middle;
      }
      const cap = perUnit * Math.max(least[0] / room[0], least[1] / room[1]);
      const distance = Math.min(Math.max(far, cap), limits[1]);
      const { shapes, clear, dx, dy } = place(distance);
      return {
        distance,
        clear: clear || !beside,
        offset: new THREE.Vector2(width / 2 - dx, height / 2 - dy),
        sharp: 1 - THREE.MathUtils.lerp(view.bottom, view.top, this.level) / height,
        shown: shapes.map((part) => ({ left: part.left + dx, right: part.right + dx, top: part.top + dy, bottom: part.bottom + dy })),
        bottom: area.bottom,
        avoid: area.avoid,
      };
    };
    const framing = nearest(areas.map(fit), CLEAR);
    if (trial) return framing.clear ? { tags: framing.shown.filter((_, i) => marks[i].element), distance: framing.distance } : null;
    const { distance, offset, sharp, bottom } = framing;
    const { top } = this.container.getBoundingClientRect();
    this.hazer.aim([top + bottom, top], { duration, curve, now: !this.awake });

    this.controls.minDistance = 0;
    this.controls.maxDistance = Infinity;
    this.pinch.free();
    this.aim.copy(target);
    this.move = {
      from: { target: this.controls.target.clone(), distance: this.controls.getDistance(), offset: this.offset.clone(), sharp: this.sharp, band: this.band, lens: this.camera.fov },
      to: { target, distance, offset, sharp, band, lens: fov },
      limits,
      radius: Math.hypot(x1 - x0, y1 - y0) / 2,
      turn: aim ? { from: this.angles(), to: [SIDE, TILT] } : null,
      t: 0,
      duration,
      curve,
    };
    if (aim) this.orbit.framed(distance, SIDE, TILT);
    else this.orbit.framed(distance, this.controls.getAzimuthalAngle(), this.controls.getPolarAngle());
    this.ask();
  }

  glide(dt) {
    const move = this.move;
    if (!move) return;
    if (!move.steered) move.t = Math.min(move.t + dt / move.duration, 1);
    const k = move.steered ? move.t : move.curve(move.t);
    const target = move.from.target.clone().lerp(move.to.target, k);
    const height = this.container.clientHeight;
    const lens = THREE.MathUtils.lerp(move.from.lens, move.to.lens, k);
    const scale = THREE.MathUtils.lerp(pixelsPerUnit(height, move.from.lens) / move.from.distance, pixelsPerUnit(height, move.to.lens) / move.to.distance, k);
    const distance = pixelsPerUnit(height, lens) / scale;
    this.camera.fov = lens;
    const [side, tilt] = move.turn ? swing(move.turn.from, move.turn.to, k) : this.angles();
    const direction = new THREE.Vector3().setFromSphericalCoords(1, tilt, side);
    this.controls.target.copy(target);
    this.ground.centre(target);
    this.camera.position.copy(target).addScaledVector(direction, distance);
    this.offset.lerpVectors(move.from.offset, move.to.offset, k);
    this.sharpen(THREE.MathUtils.lerp(move.from.sharp, move.to.sharp, k));
    this.band = THREE.MathUtils.lerp(move.from.band, move.to.band, k);
    this.blur(...this.size);
    this.applyOffset();
    if (move.t < 1 || move.steered) return;
    [this.controls.minDistance, this.controls.maxDistance] = move.limits;
    this.pinch.limit(this.aim, move.radius);
    this.move = null;
  }

  lend() {
    const { framed, least, lens, wide, move, controls, hue } = this;
    const { minDistance, maxDistance, maxTargetRadius } = controls;
    const aim = this.aim.clone();
    const haze = this.hazer.lend();
    const ground = this.ground.lend();
    const depth = controls.getDistance();
    const fit = depth / (this.orbit.zoom(depth) || 1);
    return () => {
      this.glide(0);
      Object.assign(this, { framed, least, lens, wide, move, hue });
      Object.assign(controls, { minDistance, maxDistance, maxTargetRadius });
      this.aim.copy(aim);
      haze();
      ground();
      this.orbit.framed(fit, controls.getAzimuthalAngle(), controls.getPolarAngle());
    };
  }

  steer(share = 0) {
    this.ground.steer(share);
    if (!this.move) return;
    this.move.steered = share !== null;
    this.move.t = share ?? 1;
    this.hazer.steer(share);
  }

  fog(depth) {
    this.scene.fog.near = depth + this.fogRange[0];
    this.scene.fog.far = depth + this.fogRange[1];
  }

  land() {
    const zoom = this.kept;
    this.kept = 0;
    if (this.move) {
      if (zoom) this.move.to.distance = THREE.MathUtils.clamp(this.move.to.distance * zoom, ...this.move.limits);
      this.move.t = 1;
      this.glide(0);
    }
    this.hazer.finish();
    if (this.framed && this.awake) this.setLoose(this.orbit.away(this.controls.getDistance(), this.shift()));
    this.ask();
  }

  halt() {
    const move = this.move;
    if (!move || move.turn || move.from.lens !== move.to.lens) return;
    [this.controls.minDistance, this.controls.maxDistance] = move.limits;
    this.move = null;
  }

  turned() {
    const side = Math.round(THREE.MathUtils.radToDeg(this.controls.getAzimuthalAngle() - SIDE + 3 * Math.PI)) % 360 - 180;
    const tilt = Math.round(THREE.MathUtils.radToDeg(this.controls.getPolarAngle() - TILT));
    return this.move?.turn || (!side && !tilt) ? null : [side, tilt];
  }

  turnTo([side, tilt]) {
    const { minPolarAngle, maxPolarAngle, target } = this.controls;
    const polar = THREE.MathUtils.clamp(TILT + THREE.MathUtils.degToRad(tilt), minPolarAngle, maxPolarAngle);
    const arm = new THREE.Vector3().setFromSphericalCoords(this.controls.getDistance(), polar, SIDE + THREE.MathUtils.degToRad(side));
    this.camera.position.copy(target).add(arm);
    this.camera.lookAt(target);
    this.move = null;
  }

  angles() {
    const { theta, phi } = new THREE.Spherical().setFromVector3(this.heading());
    return [theta, phi];
  }

  heading() {
    return this.camera.position.clone().sub(this.controls.target).normalize();
  }

  applyOffset() {
    const width = this.container.clientWidth;
    const height = this.container.clientHeight;
    this.camera.setViewOffset(width, height, this.offset.x, this.offset.y, width, height);
    this.camera.updateProjectionMatrix();
  }

  spot([x, y, z]) {
    const { clientWidth, clientHeight } = this.container;
    const at = new THREE.Vector3(x, y, z).project(this.camera);
    return [((at.x + 1) / 2) * clientWidth, ((1 - at.y) / 2) * clientHeight];
  }

  span(at, size) {
    const side = new THREE.Vector3().setFromMatrixColumn(this.camera.matrixWorld, 0).multiplyScalar(size);
    return this.spot(at.map((place, i) => place + side.getComponent(i)))[0] - this.spot(at)[0];
  }

  pick(event, meshes) {
    const box = this.renderer.domElement.getBoundingClientRect();
    this.pointer.set(((event.clientX - box.left) / box.width) * 2 - 1, -((event.clientY - box.top) / box.height) * 2 + 1);
    this.raycaster.setFromCamera(this.pointer, this.camera);
    const hit = this.raycaster.intersectObjects(meshes, false)[0];
    return hit?.object.userData.entity ?? null;
  }
}
