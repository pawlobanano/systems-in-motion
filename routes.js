import * as THREE from "three";

const HALF = 0.41;

const above = ([x, y, z], more) => [x, y + more, z];
const between = ([id, [x, y, z]], dx, dy, dz) => [id, [x + dx, y + dy, z + dz]];

const approach = [
  ["relay", [-2.25, 2.7, -2.8]],
  ["relay", [-2.2, 1.35, -0.7]],
];
const lane = [
  [0, 0, 0],
  [0, 0.08, -1.57],
  [0, 0.34, -2.87],
  [-0.4, 0.46, -3.97],
  [-0.66, 0.3, -5.17],
];

export class Routes {
  constructor(model) {
    this.model = model;
    this.curves = new Map();
    this.probe = new THREE.Vector3();
  }

  spot(id, name, more = 0) {
    return [id, above(this.model(id).spots[name], more)];
  }

  row(table, place, dx = 0, dy = 0) {
    return between(["db", this.model("db").row(table, place)], dx, dy, 0);
  }

  line(place, dz = 0) {
    const [first, second] = [0, 1].map((row) => this.model("db").row("outbox", row)[2]);
    return between(this.row("outbox", 0), 0, 0.105, (second - first) * (place - 0.5) + dz);
  }

  place(place) {
    return ["warehouse", this.model("warehouse").spots.places[place]];
  }

  door() {
    return this.spot("warehouse", "door", HALF);
  }

  ledge() {
    return this.spot("warehouse", "ledge", HALF);
  }

  hand() {
    return this.model("relay") ? this.spot("relay", "left", HALF) : this.spot("service", "message", HALF);
  }

  note() {
    return this.spot("relay", "left", 0.3);
  }

  start() {
    return this.spot("broker", "start", HALF);
  }

  kept(lift = 0) {
    return between(this.start(), 0, lift - 0.13, 0.6 * lift);
  }

  slot(lift = 0) {
    return ["broker", [0, 0.44 + 0.3 * lift, 2.82 + lift]];
  }

  lane(kept) {
    const [start, ...rest] = lane.map((step) => between(this.start(), ...step));
    return [kept ? this.kept(0.08) : start, ...rest];
  }

  save(place) {
    return [this.spot("service", "row", 0.05), ["service", [0, 1.6, -2.2]], ["db", [0, 1.6, 2.3]], ["db", [0, 1.4, this.model("db").row("orders", place)[2]]]];
  }

  take(from) {
    return [from, between(from, 0.1, 0.8, 0.7), ...approach, this.hand()];
  }

  record(to) {
    return [this.note(), ...approach.toReversed(), between(to, 0, 0.8, 0.7), to];
  }

  send() {
    const over = this.model("relay") ? [["relay", [-1.04, 1.36, 0]], ["relay", [0, 1.52, 0]]] : [["service", [2.6, 1.95, 0.3]]];
    return [this.hand(), ...over, ["broker", [-1.9, 1.55, 0.95]], ["broker", [-0.75, 1.34, 1.72]], this.start()];
  }

  entry(place) {
    const [x, y] = this.place(place)[1];
    return ["warehouse", [x, y + HALF, 0.98]];
  }

  deliver(place, kept) {
    const entry = this.entry(place);
    return [...this.lane(kept), ["warehouse", [(entry[1][0] - 0.66) / 2, 1, 2.3]], entry];
  }

  knock(kept) {
    return [...this.lane(kept), this.door()];
  }

  enter(place) {
    const entry = this.entry(place);
    return [this.door(), between(entry, -0.3, 0.19, 0.57), entry];
  }

  ack() {
    const over = this.lane().toReversed().map((step) => between(step, -0.3, 0.75, 0));
    return [this.spot("warehouse", "door", 0.5), ...over, this.slot(0.02)];
  }

  aside() {
    return [this.door(), ["warehouse", [-1.65, 0.85, 1.75]], this.ledge()];
  }

  at([id, point], target) {
    return this.model(id).at(point, target);
  }

  along(name, points, k, target) {
    if (this.curves.get(name)?.points.length !== points.length) this.curves.set(name, new THREE.CatmullRomCurve3(points.map(() => new THREE.Vector3(Infinity, 0, 0)), false, "centripetal"));
    const curve = this.curves.get(name);
    let moved = false;
    points.forEach((point, i) => {
      this.at(point, this.probe);
      if (this.probe.equals(curve.points[i])) return;
      curve.points[i].copy(this.probe);
      moved = true;
    });
    if (moved) curve.updateArcLengths();
    return curve.getPointAt(k, target);
  }
}
