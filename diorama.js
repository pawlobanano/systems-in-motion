import * as THREE from "three";
import { Badges } from "./badges.js";
import { BarriersLook } from "./barriers-look.js";
import { Beats } from "./beats.js";
import { CallsLook } from "./calls-look.js";
import { fade } from "./fade.js";
import { HerdsLook } from "./herds-look.js";
import { Hoop } from "./hoop.js";
import { locate, setTheme as paint } from "./kit.js";
import { framing, layout } from "./layout.js";
import { local } from "./lessons/index.js";
import { Look } from "./look.js";
import { MODELS, build } from "./models.js";
import { Packets } from "./packets.js";
import { Passage } from "./passage.js";
import { doors, way } from "./ports.js";
import { Queue } from "./queue.js";
import { runOf } from "./runs.js";
import { large, pick } from "./spread.js";
import { swapped } from "./swap.js";
import { things } from "./things.js";
import { makeWire } from "./wire.js";

const back = (t) => 1 + 2.2 * Math.pow(t - 1, 3) + 1.2 * Math.pow(t - 1, 2);
const smooth = (t) => THREE.MathUtils.smoothstep(t, 0, 1);
const GLIDE = 0.8;
const LONG = 1.2;
const FADE = 0.6;
const LENS = { front: 26, iso: 14 };
const REACH = 44;
const SLOW = 0.25;
const STEP = 1 / 60;

const reel = (traffic) => (traffic.seek ? { length: traffic.length, still: traffic.still, events: traffic.events() } : null);

export class Diorama {
  constructor(world) {
    this.world = world;
    this.models = new Map();
    this.leaving = [];
    this.wires = new Map();
    this.fading = [];
    this.move = null;
    this.root = new THREE.Group();
    this.root.matrixWorldAutoUpdate = false;
    world.scene.add(this.root);
    this.wireGroup = new THREE.Group();
    this.root.add(this.wireGroup);
    this.packets = new Packets(this.root);
    this.badges = new Badges(this.root);
    this.beats = new Beats(this.root);
    this.queues = new Map();
    this.retiring = [];
    this.look = new Look(...this.stage());
    this.desk = new CallsLook(...this.stage());
    this.herd = new HerdsLook(...this.stage());
    this.barrier = new BarriersLook(...this.stage());
    this.turned = false;
    this.warmed = new Set();
    this.cast = null;
    this.passage = null;
    this.traffic = this.begin({ entities: [] });
    this.pickables = [];
    this.hoop = new Hoop(world.bloom);
    this.paused = false;
    this.theme = "dark";
    this.view = "front";
    this.names = true;
    this.spread = 1;
    this.widest = null;
    this.run = 0;
    this.spares = {};
    this.slow = false;
    this.speed = 1;
    this.pace = 1;
    this.clock = 0;
    this.time = 0;
    world.tickers.add((dt) => this.tick(dt));
    world.landed = () => {
      for (const { glide } of this.models.values()) if (glide) glide.t = 1;
      this.arrange(0);
    };
  }

  stage() {
    return [this.root, (id) => (this.cast ?? this.models).get(id)?.model, () => this.world.compile()];
  }

  begin(scene) {
    const [Run, drawer] = runOf(scene);
    return new Run(scene, this.hooks(drawer));
  }

  hooks(drawer) {
    const model = (id) => (this.cast ?? this.models).get(id)?.model;
    const ring = (id, kind, size) => {
      const m = model(id);
      if (m) this.packets.ring(m.group.position, kind, size);
    };
    return {
      send: (linkId, kind, land) => {
        const link = this.wires.get(linkId);
        if (!link) return;
        const queue = this.queues.get(link.to);
        const stop = kind === "req" && queue?.linkId === linkId ? () => queue.tail() : undefined;
        this.packets.launch(link.wire.leg, kind, () => land(link.to), stop);
      },
      passed: (id, kind) => {
        model(id)?.flash();
        ring(id, kind, 0.75);
      },
      chose: (lb, linkId) => {
        const target = model(this.wires.get(linkId)?.to);
        if (target) model(lb)?.point?.(target.group.position);
      },
      failed: (id) => {
        ring(id, "fail", 1.15);
        this.flag(id);
      },
      missed: (id) => ring(id, "fail", 1.15),
      slowed: (id, on) => model(id)?.slowed(on),
      queued: (id, length) => this.queues.get(id)?.setLength(length),
      served: (id, length) => {
        this.queues.get(id)?.setLength(length);
        model(id)?.flash();
      },
      dropped: (id) => {
        const queue = this.queues.get(id);
        if (!queue) return;
        const behind = queue.front - queue.tail();
        const lifted = (step) => (target) => queue.point(Math.max(0, queue.front - behind - step), target).setY(1.1);
        this.badges.show("rejected", `rejected:${id}`, lifted(0), lifted(0.8));
      },
      lost: (id) => this.queues.get(id)?.lose(),
      beat: (id, result) => this.beats.push(id, result),
      state: (id, state, back) => {
        const m = model(id);
        m?.setState(state);
        if (this.still || back) return;
        if (state === "down") m?.breakDown?.();
        else m?.bootUp?.();
      },
      hot: (id, on) => model(id)?.setState(on ? "hot" : "ok"),
      inFlight: () => this.packets.inFlight,
      ready: () => Boolean(this.cast) || this.turned || [...this.models.values()].every(({ rise, model }) => rise >= 1 && (model.settled?.() ?? true)),
      paused: () => this.paused,
      pose: (pose) => this[drawer].draw(pose),
      cut: (change) => fade(this.world, change),
    };
  }

  show(scene, lang, { fresh = false, turned = false } = {}) {
    if (fresh) {
      this.turned = turned;
      this.packets.clear();
      this.badges.clear();
      this.beats.clear();
      for (const queue of [...this.queues.values(), ...this.retiring]) queue.clear();
      this.retiring = [];
      this.look.hide();
      this.desk.hide();
      this.herd.hide();
      this.barrier.hide();
      this.traffic = this.begin(scene);
      this.run++;
    }
    this.scene = scene;
    this.lang = lang;
    const byId = new Map(scene.entities.map((e) => [e.id, e]));
    const place = layout(scene, this.view, this.spread);
    const at = (id) => new THREE.Vector3(place.get(id).x, 0, place.get(id).y);

    for (const [id, item] of this.models) {
      if (byId.has(id)) continue;
      this.leave(item);
      this.models.delete(id);
    }

    let order = 0;
    for (const e of scene.entities) {
      const spot = at(e.id);
      const { turn } = place.get(e.id);
      let item = this.models.get(e.id);
      if (item?.build === build(e)) {
        if (!item.spot.equals(spot) || item.turn !== turn) {
          const { group } = item.model;
          if (item.rise > 0) item.glide = { from: group.position.clone(), turn: group.rotation.y, t: 0, duration: GLIDE, curve: smooth };
          else {
            group.position.setX(spot.x).setZ(spot.z);
            group.rotation.y = turn;
          }
          Object.assign(item, { spot, turn });
        }
      } else {
        if (item) this.leave(item);
        const model = MODELS[e.kind](e);
        model.group.position.copy(spot);
        model.group.position.y = -4;
        model.group.rotation.y = turn;
        model.tag.object.visible = false;
        this.root.add(model.group);
        item = { model, kind: e.kind, build: build(e), spot, turn, rise: -order++ * 0.12 };
        this.models.set(e.id, item);
      }
    }
    this.dress(scene, this.traffic, this.models, this.spread);
    this.pickables = [...this.models.values()].flatMap(({ model }) => model.pickables);
    const checked = this.traffic.legend().includes("ping");
    this.beats.sync(new Map(scene.entities.filter((e) => checked && e.kind === "server").map((e) => [e.id, this.models.get(e.id).model.group.position])));

    const spare = [...this.wires.values()];
    this.wires.clear();
    for (const link of scene.links ?? []) {
      const ends = [link.from, link.to].map((id) => this.models.get(id));
      const others = scene.entities.map(({ id }) => this.models.get(id)).filter((item) => !ends.includes(item));
      const kept = spare.findIndex((old) => old.ends.every((item, i) => item === ends[i]));
      const joined = kept < 0 ? this.join(ends, link.by, others) : spare.splice(kept, 1)[0];
      if (kept >= 0) joined.ports = doors(ends, link.by, others);
      joined.to = link.to;
      this.wires.set(link.id, joined);
    }
    this.fading.push(...spare);
    this.buildQueues(scene);
    for (const { wire } of spare) this.packets.lose(wire.leg);
    if (fresh) this.lead();
    this.world.ask();
  }

  dress(scene, traffic, models, spread) {
    const place = layout(scene, this.view, spread);
    for (const e of scene.entities) {
      const { model } = models.get(e.id);
      model.dress?.(e, this.lang);
      model.hang?.(place.get(e.id));
      const { down, slow, hot } = traffic.read(e.id);
      model.setState(down ? "down" : hot ? "hot" : "ok");
      model.slowed?.(slow);
      model.tag.name.textContent = local(e.label, this.lang);
      model.tag.root.classList.toggle("tested", Boolean(e.tested));
    }
  }

  land() {
    for (const item of this.models.values()) {
      const { group, tag } = item.model;
      item.rise = 1;
      item.glide = null;
      group.position.copy(item.spot);
      group.rotation.y = item.turn;
      item.model.ground();
      tag.object.visible = true;
    }
    for (const link of this.wires.values()) link.fade = 1;
    for (const link of this.fading) link.fade = 0;
    for (const item of this.leaving) item.t = 1;
  }

  warm(scene) {
    const look = this[runOf(scene)[1]];
    if (look && !look.ready) {
      look.ready = true;
      look.stage.prepare();
      look.compile();
      look.hide();
      return true;
    }
    const cold = scene.entities.find((entity) => this.models.get(entity.id)?.build !== build(entity) && !this.warmed.has(build(entity)));
    if (!cold) return false;
    this.warmed.add(build(cold));
    const model = MODELS[cold.kind](cold);
    model.dress?.(cold, this.lang);
    model.dispose();
    return true;
  }

  open(scene, options) {
    this.passage = new Passage(this, scene, options);
    return this.passage;
  }

  close(done) {
    const { passage } = this;
    this.passage = null;
    if (done) passage.done();
    else passage.undo();
  }

  lend() {
    const { models, wires, spread, widest, pickables } = this;
    return swapped(this, { scene: null, traffic: null, models: new Map(models), wires: new Map([...wires].map(([id, link]) => [id, { ...link }])), queues: new Map(), retiring: [], leaving: [], fading: [], spread, widest, pickables });
  }

  hide(scene) {
    const [, drawer] = runOf(scene);
    if (drawer) this[drawer].hide();
  }

  draw(scene, traffic, cast, paused, veil) {
    const [, drawer] = runOf(scene);
    for (const look of [this.look, this.desk, this.herd, this.barrier]) if (look !== this[drawer]) look.hide();
    if (!drawer) return;
    const still = this.paused;
    Object.assign(this, { cast, paused });
    traffic.tick(0);
    Object.assign(this, { cast: null, paused: still });
    this[drawer].stage.fade(veil);
  }

  way({ ends, ports, by }) {
    return way(ends, ports, by);
  }

  lead() {
    this.still = (this.paused && this.scene.still) || 0;
    for (let t = 0; t < this.still; t += STEP) this.advance(STEP);
  }

  advance(run) {
    this.traffic.tick(run);
    this.packets.tick(run);
    this.badges.tick(run);
    this.beats.tick(run, this.world.camera);
    for (const queue of this.queues.values()) queue.tick(run);
  }

  join(ends, by, others) {
    const ports = doors(ends, by, others);
    const wire = makeWire(...way(ends, ports, by));
    this.wireGroup.add(wire.mesh);
    return { wire, ends, ports, by, fade: 0 };
  }

  loop() {
    return reel(this.traffic);
  }

  plan(scene) {
    return reel(this.begin(scene));
  }

  things() {
    return things(this.traffic, (id) => this.models.get(id)?.model);
  }

  settled() {
    const items = [...this.models.values()];
    if (this.passage || !items.every(({ rise, glide, model }) => rise >= 1 && !glide && (model.settled?.() ?? true))) return "";
    return [this.scene.entities.length, this.run, ...items.flatMap(({ spot, turn }) => [...spot.toArray(), turn])].join();
  }

  now() {
    return this.traffic.now();
  }

  seek(time, opens) {
    this.traffic.seek(time, opens);
    this.world.ask();
  }

  tell({ kind, id, order, again }) {
    return { kind, again, what: id ? this.models.get(id).model.tag.name.textContent : this.traffic.number?.(order) };
  }

  adopts() {
    return Boolean(this.traffic.adopt);
  }

  adopt(scene) {
    const moved = scene.entities.length !== this.scene.entities.length;
    this.still = 0;
    this.traffic.adopt(scene);
    if (moved) this.show(scene, this.lang);
    return moved;
  }

  buildQueues(scene) {
    const queues = new Map();
    for (const link of scene.links ?? []) {
      const clearance = this.models.get(link.to)?.model.clearance;
      if (!clearance || queues.has(link.to)) continue;
      const { leg } = this.wires.get(link.id).wire;
      const old = this.queues.get(link.to);
      const same = old?.linkId === link.id && old.leg === leg;
      const queue = same ? old : new Queue(this.root, link.id, leg, clearance, this.packets.look());
      if (!same && old) queue.setLength(old.length);
      queues.set(link.to, queue);
    }
    for (const [id, queue] of this.queues) {
      if (queues.get(id) === queue) continue;
      if (queues.has(id)) queue.clear();
      else this.retiring.push(queue);
    }
    this.queues = queues;
  }

  flag(id) {
    const queue = this.queues.get(id);
    if (queue) {
      this.badges.show("fail", `fail:${id}`, (target) => queue.point(queue.front, target).setY(1.15));
      return;
    }
    const tag = this.models.get(id)?.model.tag;
    if (!tag) return;
    if (!tag.badge) {
      tag.badge = document.createElement("i");
      tag.badge.className = "label-badge";
      tag.root.append(tag.badge);
    }
    tag.root.classList.add("alarm");
    clearTimeout(tag.alarm);
    tag.alarm = setTimeout(() => tag.root.classList.remove("alarm"), 900);
  }

  toggle(id) {
    this.still = 0;
    const done = this.traffic.toggle(id);
    this.world.ask();
    return done;
  }

  drag(id) {
    this.still = 0;
    const done = this.traffic.drag(id);
    this.world.ask();
    return done;
  }

  setView(view) {
    this.view = view;
    if (!this.scene) return;
    this.show(this.scene, this.lang);
    this.focus({ reset: true });
  }

  setTheme(theme) {
    const simple = this.world.simple();
    this.theme = theme;
    this.world.setTheme(theme);
    paint(theme, simple);
    this.packets.setTheme(theme, simple);
    this.badges.setTheme(theme);
    this.beats.setTheme(theme);
    this.hoop.setTheme(this.world.renderer.toneMappingExposure);
    for (const link of [...this.wires.values(), ...this.fading]) link.wire.set(link.state);
    this.look.setTheme(theme);
    this.desk.setTheme(theme);
    this.herd.setTheme(theme);
    this.barrier.setTheme(theme);
  }

  focus({ reset = false, duration } = {}) {
    if (!this.models.size) return;
    const { spreads, steady, large: grows, pace, ...frame } = framing(this.scene, this.view);
    const { areas: trial, whole } = this.trial(steady);
    if (!trial.length) return;
    const glides = [...this.models.values()].some(({ glide }) => glide);
    const options = { reset, lens: LENS[this.view], ...frame, duration: duration ?? (glides && !reset ? pace : undefined) };
    const spread = (grows ? large : pick)(spreads, (each) => this.world.focus(this.marks(each, this.widest ?? this.scene), { ...options, reset: true, trial }), whole);
    if (spread !== this.spread) {
      this.spread = spread;
      this.show(this.scene, this.lang);
    }
    this.world.focus(this.marks(spread, this.fuller()), options);
    return true;
  }

  fuller() {
    const kinds = new Set(this.scene.entities.map(({ kind }) => kind));
    return this.widest?.entities.some(({ kind }) => !kinds.has(kind)) ? this.widest : this.scene;
  }

  marks(spread, scene = this.scene) {
    const place = layout(scene, this.view, spread);
    const kinds = new Map([...this.models.values()].map(({ kind, model }) => [kind, model]));
    const marks = [];
    for (const entity of scene.entities) {
      const { id, kind } = entity;
      const model = this.models.get(id)?.model ?? kinds.get(kind) ?? this.spare(entity);
      const { x, y, turn } = place.get(id);
      if (!this.models.has(id)) model.hang?.(place.get(id));
      const spot = new THREE.Vector3(x, 0, y);
      const at = (point) => locate(...point, turn, spot);
      for (const point of model.outline) marks.push({ at: at(point) });
      marks.push({ at: at(model.top ?? model.tag.object.position), element: model.tag.root, hold: model.tag.object.center });
    }
    return marks;
  }

  spare(entity) {
    const model = (this.spares[build(entity)] ??= MODELS[entity.kind](entity));
    model.dress?.(entity, this.lang);
    model.tag.name.textContent = local(entity.label, this.lang);
    return model;
  }

  leave(item) {
    item.model.tag.object.visible = false;
    item.model.tag.root.classList.remove("picked");
    this.leaving.push({ model: item.model, t: 0 });
  }

  labelAt(x, y) {
    if (!this.names) return null;
    let found = null;
    let nearest = Infinity;
    for (const [id, { model }] of this.models) {
      const { object, root } = model.tag;
      if (!object.visible || root.style.display === "none") continue;
      const box = root.getBoundingClientRect();
      const dx = Math.abs(x - (box.left + box.right) / 2);
      const dy = Math.abs(y - (box.top + box.bottom) / 2);
      if (!box.width || dx > Math.max(box.width, REACH) / 2 || dy > Math.max(box.height, REACH) / 2 || Math.hypot(dx, dy) >= nearest) continue;
      found = id;
      nearest = Math.hypot(dx, dy);
    }
    return found;
  }

  mark(id) {
    for (const [key, { model }] of this.models) model.tag.root.classList.toggle("picked", key === id);
    this.hoop.set(this.models.get(id)?.model ?? null);
    this.world.ask();
  }

  shadows() {
    const { left, top, width, height } = this.world.renderer.domElement.getBoundingClientRect();
    return [...this.models.values()].map(({ model }) => {
      const spots = model.outline.map((point) => model.group.localToWorld(point.clone()).project(this.world.camera));
      const [xs, ys] = [spots.map(({ x }) => left + ((x + 1) / 2) * width), spots.map(({ y }) => top + ((1 - y) / 2) * height)];
      return { left: Math.min(...xs), right: Math.max(...xs), top: Math.min(...ys), bottom: Math.max(...ys) };
    });
  }

  reach(id) {
    const model = this.models.get(id)?.model;
    if (!model) return null;
    const canvas = this.world.renderer.domElement.getBoundingClientRect();
    const box = new THREE.Box3();
    for (const mesh of model.pickables) box.expandByObject(mesh);
    const [xs, ys] = [[], []];
    for (const x of [box.min.x, box.max.x])
      for (const y of [box.min.y, box.max.y])
        for (const z of [box.min.z, box.max.z]) {
          const spot = new THREE.Vector3(x, y, z).project(this.world.camera);
          xs.push(canvas.left + ((1 + spot.x) / 2) * canvas.width);
          ys.push(canvas.top + ((1 - spot.y) / 2) * canvas.height);
        }
    const label = model.tag.root.getBoundingClientRect();
    if (label.height) ys.push(label.top, label.bottom);
    return { top: Math.min(...ys), bottom: Math.max(...ys), left: Math.min(...xs), right: Math.max(...xs) };
  }

  shapes() {
    return this.scene.entities.map(({ id, label }) => ({ id, root: this.models.get(id).model.tag.root, name: local(label, this.lang) }));
  }

  servers() {
    return [...this.models].flatMap(([id, { kind, model }]) => (kind === "server" ? [{ live: this.traffic.read(id), info: model.tag.info }] : []));
  }

  totals() {
    return this.traffic.totals();
  }

  legend() {
    return this.traffic.legend();
  }

  legends(scenes) {
    return scenes.map((scene) => this.begin(scene).legend());
  }

  inspect(id) {
    const item = this.models.get(id);
    if (!item) return null;
    const { about, rows, hand } = this.scene.entities.find((e) => e.id === id);
    const say = (words) => local(words, this.lang);
    return { kind: item.kind, name: item.model.tag.name.textContent, about: say(about), rows, hand: hand?.set ? { ...hand, hint: say(hand.hint), label: say(hand.label) } : hand, live: this.traffic.read(id) };
  }

  tick(dt) {
    if (this.passage) return this.passage.tick(dt);
    const speed = this.traffic.seek ? this.speed : 1;
    const pace = this.slow ? SLOW : speed;
    this.pace += (pace - this.pace) * (this.paused ? 1 : Math.min(1, dt * 3));
    const run = this.paused ? 0 : dt * this.pace;
    this.clock += run;
    if (!this.paused) this.time += dt;
    let moving = this.arrange(dt) || !this.paused;
    if (this.still && run) this.show(this.scene, this.lang, { fresh: true });
    this.advance(run);
    for (const [id, link] of this.wires) {
      const state = this.traffic.wire(id);
      if (state !== link.state) link.wire.set((link.state = state));
    }
    this.retiring = this.retiring.filter((queue) => {
      queue.tick(run);
      if (!queue.idle) return true;
      queue.clear();
      return false;
    });
    for (const { model } of this.models.values()) moving = model.tick(dt, this.time, run) || moving;
    moving = this.hoop.tick(dt) || moving;
    this.leaving = this.leaving.filter((item) => {
      item.t += dt / 0.6;
      item.model.group.position.y = -4 * item.t * item.t;
      item.model.ground();
      if (item.t < 1) return true;
      this.root.remove(item.model.group);
      item.model.dispose();
      return false;
    });
    return moving || this.leaving.length > 0;
  }

  arrange(dt) {
    let moving = false;
    const move = this.world.move;
    const paced = move !== this.move && (move?.duration <= LONG || move?.turn);
    this.move = move;
    for (const item of this.models.values()) {
      const { position } = item.model.group;
      if (item.rise < 1) {
        item.rise = Math.min(1, item.rise + dt / 0.9);
        position.y = -4 + 4 * back(item.rise);
        item.model.ground();
        item.model.tag.object.visible = item.rise >= 0.85;
        moving = true;
      }
      const glide = item.glide;
      if (!glide) continue;
      if (paced) Object.assign(glide, { from: position.clone(), turn: item.model.group.rotation.y, t: 0, duration: move.duration, curve: move.curve });
      glide.t = Math.min(glide.t + dt / glide.duration, 1);
      const k = glide.curve(glide.t);
      position.x = THREE.MathUtils.lerp(glide.from.x, item.spot.x, k);
      position.z = THREE.MathUtils.lerp(glide.from.z, item.spot.z, k);
      item.model.group.rotation.y = THREE.MathUtils.lerp(glide.turn, item.turn, k);
      if (glide.t === 1) item.glide = null;
      moving = true;
    }
    for (const link of this.wires.values()) {
      const [from, to] = link.ends;
      if (link.wire.span(...this.way(link))) this.queues.get(link.to)?.refit();
      link.fade = Math.max(0, Math.min(link.fade + dt / FADE, from.rise, to.rise));
      link.wire.fade(link.fade);
      link.wire.tick(this.clock);
      moving ||= link.fade < 1;
    }
    this.fading = this.fading.filter((link) => {
      link.fade -= dt / FADE;
      link.wire.fade(link.fade);
      link.wire.tick(this.clock);
      if (link.fade > 0) return true;
      this.wireGroup.remove(link.wire.mesh);
      link.wire.mesh.geometry.dispose();
      link.wire.mesh.material.dispose();
      return false;
    });
    return moving || this.fading.length > 0;
  }
}
