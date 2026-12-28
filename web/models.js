import * as THREE from "three";
import { RoundedBoxGeometry } from "three/addons/geometries/RoundedBoxGeometry.js";
import { GLYPHS } from "./icons.js";
import { COLORS, ceramic, deck, dial, edge, finish, glow, graphite, halo, keep, label, look, slate } from "./kit.js";
import { COLUMN_MODELS } from "./barrier-models.js";
import { clock } from "./clock.js";
import { DESKS, rail } from "./desk-models.js";
import { OUTBOX } from "./outbox-models.js";
import { longRail, makeBays, makeCache } from "./shelf-models.js";
import { pulser } from "./pulser.js";

const SHAPES = {
  body: new RoundedBoxGeometry(1.7, 2.4, 1.7, 5, 0.16),
  plinth: new RoundedBoxGeometry(2.05, 0.14, 2.05, 3, 0.05),
  bay: new THREE.BoxGeometry(0.04, 0.17, 1.05),
  led: new THREE.BoxGeometry(0.05, 0.12, 0.18),
  serverRing: new THREE.TorusGeometry(1.36, 0.035, 12, 96),
  base: new THREE.CylinderGeometry(1.3, 1.42, 0.42, 64),
  face: new THREE.CylinderGeometry(1.2, 1.2, 0.07, 64),
  balancerRing: new THREE.TorusGeometry(0.95, 0.05, 12, 96),
  blade: new THREE.BoxGeometry(0.85, 0.05, 0.25),
  hub: new THREE.SphereGeometry(0.15, 24, 16),
  platform: new THREE.CylinderGeometry(1.55, 1.62, 0.16, 64),
  rim: new THREE.TorusGeometry(1.58, 0.028, 10, 96),
  torso: new THREE.CapsuleGeometry(0.17, 0.42, 6, 16),
  head: new THREE.SphereGeometry(0.17, 24, 16),
  spark: new THREE.BoxGeometry(0.11, 0.11, 0.11),
  puff: new THREE.SphereGeometry(0.45, 16, 12),
};

const AIMED = 0.001;
const needleLight = keep(glow(0xffffff, 0.8));
const sparkLights = [keep(glow(COLORS.hot, 4)), keep(glow(0xffe08a, 4))];

function makeServer(entity) {
  const group = new THREE.Group();
  const skin = ceramic.clone();
  const body = new THREE.Mesh(SHAPES.body, skin);
  body.position.y = 1.34;
  body.userData.entity = entity.id;
  const plinth = new THREE.Mesh(SHAPES.plinth, graphite);
  plinth.position.y = 0.07;
  group.add(plinth, body);

  const leds = [];
  for (let i = 0; i < 4; i++) {
    const y = 0.66 + i * 0.46;
    const bay = new THREE.Mesh(SHAPES.bay, graphite);
    bay.position.set(0.86, y, -0.15);
    const light = glow(COLORS.ok, 1.6);
    const led = new THREE.Mesh(SHAPES.led, light);
    led.position.set(0.87, y, 0.58);
    group.add(bay, led);
    leds.push({ light, pulse: pulser(light, 1.6) });
  }

  const ring = halo(SHAPES.serverRing, COLORS.ok, 2.4, 0.03);
  group.add(ring.mesh);

  const tag = label(entity.label, GLYPHS.server);
  tag.object.position.set(0, 3.15, 0);
  const late = clock([0.84, 1.05]);
  group.add(tag.object, late);

  let state = "ok";
  let slow = false;
  let next = 0;
  let broke = null;
  let booted = null;
  const bits = [];

  const model = {
    group,
    tag,
    pickables: [body],
    clearance: 1.3,
    setState(value) {
      state = value;
      const down = state === "down";
      skin.clearcoat = down ? 0.2 : 0.8;
      skin.emissive.set(state === "hot" ? 0xff3a12 : 0x000000);
      tag.root.dataset.state = state;
      this.paint();
    },
    slowed(on) {
      slow = on;
      this.paint();
    },
    paint() {
      const down = state === "down";
      late.visible = slow && !down;
      skin.color.setHex(down ? look.down : look.ceramic[0]);
      ring.light.emissive.set(state === "ok" ? look.healthy : COLORS[state]).multiplyScalar(look.glow);
      for (const led of leds) led.light.emissive.set(down ? COLORS.down : COLORS.ok).multiplyScalar(look.glow);
    },
    flash() {
      leds[next++ % leds.length].pulse.hit(3.5);
      ring.pulse.hit(0.8);
    },
    breakDown() {
      broke = 0;
      booted = null;
      for (let i = 0; i < 26; i++) {
        const mesh = new THREE.Mesh(SHAPES.spark, sparkLights[i % 3 ? 0 : 1]);
        mesh.position.set(0.9, 0.6 + Math.random() * 1.5, -0.6 + Math.random() * 1.2);
        const velocity = new THREE.Vector3(1 + Math.random() * 2, 1.5 + Math.random() * 2.5, (Math.random() - 0.2) * 2.5);
        group.add(mesh);
        bits.push({ mesh, velocity, age: 0, life: 0.6 + Math.random() * 0.5, kind: "spark" });
      }
      for (let i = 0; i < 4; i++) {
        const mesh = new THREE.Mesh(SHAPES.puff, new THREE.MeshBasicMaterial({ color: 0x73757a, transparent: true, opacity: 0, depthWrite: false }));
        mesh.position.set(0.5 + (Math.random() - 0.5) * 0.5, 2.4, 0.5 + (Math.random() - 0.5) * 0.5);
        group.add(mesh);
        bits.push({ mesh, velocity: new THREE.Vector3(0, 0.7, 0), age: -i * 0.15, life: 1.4, kind: "puff" });
      }
    },
    bootUp() {
      booted = 0;
      broke = null;
      group.rotation.set(0, 0, 0);
      this.ground();
      ring.pulse.hit(2);
    },
    tick(dt, time, run) {
      const blink = state === "down" ? Math.sin(time * 2.5) * 0.9 - 0.4 : state === "hot" ? Math.sin(time * 2.2) * 0.6 : 0;
      const clock = broke !== null || booted !== null ? dt : run;
      ring.pulse.tick(clock, blink);
      const flicker = broke !== null && broke < 0.7 ? (Math.sin(broke * 45) > 0 ? 3 : -1.6) : 0;
      for (let i = 0; i < leds.length; i++) {
        const dark = booted !== null && booted < 0.9 && booted < (i + 1) * 0.18 ? -1.6 : 0;
        leds[i].pulse.tick(clock, (state === "down" ? -1 : 0) + flicker + dark);
      }
      if (broke !== null) {
        broke += dt;
        const shake = Math.max(0, 1 - broke / 0.5);
        group.rotation.set(Math.sin(broke * 63) * 0.035 * shake, 0, Math.cos(broke * 51) * 0.035 * shake);
        this.ground();
        if (broke > 1.6) broke = null;
      }
      if (booted !== null && (booted += dt) > 1) booted = null;
      for (let i = bits.length - 1; i >= 0; i--) {
        const bit = bits[i];
        bit.age += dt;
        if (bit.age < 0) continue;
        const t = bit.age / bit.life;
        if (t >= 1) {
          group.remove(bit.mesh);
          if (bit.kind === "puff") bit.mesh.material.dispose();
          bits.splice(i, 1);
          continue;
        }
        if (bit.kind === "spark") {
          bit.velocity.y -= 9.8 * dt;
          bit.mesh.position.addScaledVector(bit.velocity, dt);
          if (bit.mesh.position.y < 0.05) {
            bit.mesh.position.y = 0.05;
            bit.velocity.set(bit.velocity.x * 0.5, -bit.velocity.y * 0.3, bit.velocity.z * 0.5);
          }
          bit.mesh.scale.setScalar(1 - t);
        } else {
          bit.mesh.position.addScaledVector(bit.velocity, dt);
          bit.mesh.scale.setScalar(0.6 + t * 1.4);
          bit.mesh.material.opacity = 0.6 * Math.sin(Math.PI * t);
        }
      }
      skin.emissiveIntensity = state === "hot" ? 0.22 + Math.sin(time * 2.2) * 0.06 : 0;
      return broke !== null || booted !== null || bits.length > 0;
    },
  };
  model.setState("ok");
  return finish(model, ["plinth", 4.8]);
}

function makeBalancer(entity) {
  const group = new THREE.Group();
  const base = new THREE.Mesh(SHAPES.base, slate);
  base.position.y = 0.21;
  base.userData.entity = entity.id;
  const face = new THREE.Mesh(SHAPES.face, dial);
  face.position.y = 0.46;
  face.userData.entity = entity.id;
  group.add(base, face);

  const ring = halo(SHAPES.balancerRing, COLORS.lamp, 0.95, 0.52);
  group.add(ring.mesh);

  const needle = new THREE.Group();
  needle.position.y = 0.55;
  const blade = new THREE.Mesh(SHAPES.blade, needleLight);
  blade.position.x = 0.42;
  needle.add(blade, new THREE.Mesh(SHAPES.hub, needleLight));
  group.add(needle);

  const tag = label(entity.label, GLYPHS.lb);
  tag.object.position.set(0, 1.5, 0);
  group.add(tag.object);
  let aimed = null;

  return finish({
    group,
    tag,
    pickables: [base, face],
    setState() {},
    flash() {
      ring.pulse.hit(0.5);
    },
    point(target) {
      aimed = target;
    },
    tick(dt, time, run) {
      ring.pulse.tick(run, 0, look.pulse);
      if (run) ring.mesh.rotation.z += dt * 0.25;
      const aim = aimed ? Math.atan2(-(aimed.z - group.position.z), aimed.x - group.position.x) : 0;
      let turn = aim - needle.rotation.y;
      turn = Math.atan2(Math.sin(turn), Math.cos(turn));
      needle.rotation.y += turn * Math.min(1, dt * 14);
      return Math.abs(turn) > AIMED;
    },
    paint() {
      ring.light.emissive.set(COLORS.lamp).multiplyScalar(look.ring);
    },
  }, ["drum", 5.6]);
}

function makeClients(entity) {
  const group = new THREE.Group();
  const platform = new THREE.Mesh(SHAPES.platform, [edge, deck, deck]);
  platform.position.y = 0.08;
  platform.userData.entity = entity.id;
  const rim = halo(SHAPES.rim, COLORS.lamp, 1.3, 0.16);
  group.add(platform, rim.mesh);

  const place = entity.rail ? (entity.rail === true ? rail : longRail)(group, entity.id) : { pickables: [] };
  const people = [];
  for (const [x, z] of [[-0.55, -0.45], [0.55, -0.3], [-0.1, 0.55], [0.62, 0.52], [-0.72, 0.32]]) {
    const person = new THREE.Group();
    const torso = new THREE.Mesh(SHAPES.torso, ceramic);
    torso.position.y = 0.46;
    const head = new THREE.Mesh(SHAPES.head, ceramic);
    head.position.y = 0.98;
    person.add(torso, head);
    person.position.set(x, 0.16, z);
    group.add(person);
    people.push(person);
  }

  const tag = label(entity.label, GLYPHS.clients);
  tag.object.position.set(0, entity.rail ? 1.75 : 1.85, 0);
  if (entity.rail) tag.object.center.y = 1;
  group.add(tag.object);

  return finish({
    group,
    tag,
    ...place,
    pickables: [platform, ...place.pickables],
    setState() {},
    flash() {
      rim.pulse.hit(0.8);
    },
    tick(dt, time, run) {
      rim.pulse.tick(run);
      for (let i = 0; i < people.length; i++) {
        people[i].position.y = 0.16 + Math.max(0, Math.sin(time * 1.4 + i * 1.7)) * 0.015;
      }
      return false;
    },
    paint() {
      rim.light.emissive.set(COLORS.lamp).multiplyScalar(look.glow);
    },
  }, ["deck", 4.8]);
}

export const MODELS = { server: makeServer, lb: makeBalancer, clients: makeClients, ...OUTBOX, ...DESKS, db: (entity) => (entity.bays ? makeBays : OUTBOX.db)(entity), cache: makeCache, ...COLUMN_MODELS };
export const build = ({ kind, rail, bays, bench }) => [kind, rail, Boolean(bays), bench].join(" ");
