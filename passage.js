import * as THREE from "three";

const LEAST = 1.2;
const smooth = (share, from, to) => THREE.MathUtils.smoothstep(share, from, to);

export const gone = (share) => 1 - smooth(share, 0, 0.56);
export const come = (share, order = 0) => smooth(share, 0.24 + Math.min(order, 4) * 0.05, 0.76 + Math.min(order, 4) * 0.05);
export const veil = (share) => (share < 0.5 ? 1 - smooth(share, 0.1, 0.46) : smooth(share, 0.54, 0.9));

const without = (all, others) => all.filter((one) => !others.includes(one));
const pose = ({ spot, turn, glide }) => ({ spot, turn, glide });

const half = ({ scene, traffic, models, wires, queues, retiring, leaving, fading, spread }, paused) => ({ scene, traffic, models, wires, queues, retiring, leaving, fading, spread, paused });

export class Passage {
  constructor(diorama, scene, { paused, frame }) {
    this.diorama = diorama;
    this.world = diorama.world;
    this.share = 0;
    this.side = "from";
    const { packets, badges, beats } = diorama;
    this.from = half(diorama, diorama.paused);
    const items = [...diorama.models.values()];
    this.stood = items.every(({ rise }) => rise >= 1);
    const starts = items.map((item) => ({ ...pose(item), at: item.model.group.position.clone(), angle: item.model.group.rotation.y }));
    this.dots = [packets, badges, ...diorama.queues.values(), ...diorama.retiring].flatMap((part) => part.meshes()).map((mesh) => ({ mesh, scale: mesh.scale.clone() }));
    this.home = this.world.lend();
    this.swap = diorama.lend();
    this.beats = beats.lend();
    const flown = [packets.lend(), badges.lend()];
    diorama.paused = paused;
    diorama.traffic = diorama.begin(scene);
    diorama.show(scene, diorama.lang);
    frame();
    this.to = half(diorama, paused);
    for (const back of [this.swap, this.beats.swap, ...flown]) back();
    diorama.paused = this.from.paused;
    this.world.steer();

    const next = [...this.to.models.values()];
    this.stay = items.flatMap((item, i) => (next.includes(item) ? [{ item, from: starts[i], to: pose(item) }] : []));
    this.leave = without(items, next).map((item) => ({ item, y: starts[items.indexOf(item)].at.y }));
    this.enter = without(next, items);
    for (const { item, from } of this.stay) Object.assign(item, pose(from));
    for (const { item } of this.leave) item.model.tag.object.visible = true;
    for (const { model } of this.enter) model.tag.object.visible = true;
    const meshes = (links) => [...links.values()].map(({ wire }) => wire);
    this.old = without(meshes(this.from.wires), meshes(this.to.wires)).map((wire) => [...this.from.wires.values()].find((link) => link.wire === wire));
    this.wires = [...this.to.wires.values()].map((link) => ({ link, fresh: !meshes(this.from.wires).includes(link.wire), fade: link.fade }));
    this.dress("from");
    this.set(0);
  }

  dress(side) {
    this.side = side;
    const { scene, traffic, models, wires, spread } = this[side];
    this.diorama.dress(scene, traffic, models, spread);
    for (const [id, link] of wires) link.wire.set((link.state = traffic.wire(id)));
  }

  set(share) {
    this.share = share;
    this.world.steer(share);
    const side = share < 0.5 ? "from" : "to";
    if (side !== this.side) this.dress(side);
    for (const { item, from, to } of this.stay) {
      const { group } = item.model;
      group.position.x = THREE.MathUtils.lerp(from.at.x, to.spot.x, share);
      group.position.z = THREE.MathUtils.lerp(from.at.z, to.spot.z, share);
      group.position.y = THREE.MathUtils.lerp(from.at.y, 0, share);
      group.rotation.y = THREE.MathUtils.lerp(from.angle, to.turn, share);
      item.model.ground();
    }
    for (const { item, y } of this.leave) this.lift(item, gone(share), y);
    this.enter.forEach((item, i) => this.lift(item, come(share, i), 0));
    for (const link of this.old) {
      link.wire.span(...this.diorama.way(link));
      link.wire.fade(Math.min(link.fade, gone(share * 1.4)));
    }
    for (const { link, fresh, fade } of this.wires) {
      link.wire.span(...this.diorama.way(link));
      link.wire.fade(fresh ? come(share, 3) : Math.max(fade, share));
    }
    const small = Math.max(0.001, gone(share * 1.6));
    for (const { mesh, scale } of this.dots) mesh.scale.copy(scale).multiplyScalar(small);
    this.world.ask();
  }

  lift({ model }, level, top) {
    model.group.position.y = THREE.MathUtils.lerp(-Math.max(LEAST, model.tag.object.position.y), top, level);
    model.group.visible = level > 0;
    model.tag.root.style.opacity = smooth(level, 0.6, 1);
    model.tag.object.visible = level > 0.6;
    model.ground();
  }

  tick(dt) {
    const { diorama } = this;
    const { scene, traffic, models, paused } = this[this.side];
    for (const { model } of new Set([...this.from.models.values(), ...this.to.models.values()])) model.tick(dt, diorama.time, 0);
    diorama.draw(scene, traffic, models, paused, veil(this.share));
    diorama.beats.tick(0, this.world.camera);
    return diorama.hoop.tick(dt);
  }

  drop(models, links, queues) {
    const { diorama } = this;
    for (const item of models) {
      item.model.tag.object.visible = false;
      diorama.leaving.push({ model: item.model, t: 1 });
    }
    for (const link of links) diorama.fading.push(Object.assign(link, { fade: 0 }));
    for (const queue of queues.values()) queue.clear();
  }

  end() {
    this.diorama.hide(this.from.scene);
    this.diorama.hide(this.to.scene);
    for (const { mesh, scale } of this.dots) mesh.scale.copy(scale);
    for (const { model } of [...this.leave.map(({ item }) => item), ...this.enter]) model.tag.root.style.opacity = "";
  }

  undo() {
    this.set(0);
    this.end();
    this.home();
    this.diorama.turned ||= this.stood;
    this.beats.keep();
    this.drop(this.enter, this.wires.flatMap(({ link, fresh }) => (fresh ? [link] : [])), this.to.queues);
    this.world.ask();
  }

  done() {
    this.set(1);
    this.end();
    this.world.steer(null);
    const { diorama } = this;
    const { queues, retiring, leaving, fading } = this.from;
    this.swap();
    this.beats.swap();
    this.beats.keep();
    Object.assign(diorama, { leaving, fading });
    for (const { item, to } of this.stay) Object.assign(item, { spot: to.spot, turn: to.turn, glide: null });
    for (const item of [...this.stay.map(({ item }) => item), ...this.enter]) {
      item.rise = 1;
      item.model.tag.object.visible = true;
    }
    for (const { item } of this.leave) item.model.tag.root.classList.remove("picked");
    for (const { link } of this.wires) link.fade = 1;
    this.drop(this.leave.map(({ item }) => item), this.old, [...queues.values(), ...retiring]);
  }
}
