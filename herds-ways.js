import { Routes } from "./routes.js";

const LANES = { down: 0, up: 0.9 };
const SPREAD = 0.8;

export class HerdWays extends Routes {
  slot(slot, half) {
    return this.spot("buyers", `slot ${slot}`, half);
  }

  wait(slot) {
    return this.spot("buyers", `wait ${slot}`);
  }

  door(half) {
    return this.spot("buyers", "door", half);
  }

  front(half) {
    return this.spot("cache", "front", half);
  }

  dock(half) {
    return this.spot("cache", "dock", half);
  }

  out(half) {
    return this.spot("cache", "out", half);
  }

  shelf() {
    return this.spot("cache", "shelf");
  }

  gone() {
    return this.spot("cache", "gone");
  }

  bar() {
    return this.spot("cache", "bar");
  }

  ledge(spot, half) {
    return this.spot("cache", `ledge ${spot}`, half);
  }

  bay(place, half) {
    return this.spot("db", `bay ${place}`, half);
  }

  row(line, half) {
    const [first, second] = [0, 1].map((spot) => this.model("db").spots[`row ${spot}`]);
    return ["db", [first[0] + (second[0] - first[0]) * line, first[1] + half, first[2]]];
  }

  across(half, lane, aside = 0) {
    const front = this.model("db").group.rotation.y;
    return front ? [["buyers", [2.7 + aside, half + 0.6 + lane, 2.3]], ["cache", [-2.1 + aside, half + 0.7 + lane, 1.7]]] : [["buyers", [2.7 + aside, half + 1.4 + lane, 0.4]], ["cache", [-2.1 + aside, half + 1.2 + lane, 1.5]]];
  }

  ask(half, goal) {
    return [this.door(half), ...this.across(half, LANES.down), goal];
  }

  serve(from, slot, half) {
    const goal = this.slot(slot, half);
    return [from, ...this.across(half, LANES.up, SPREAD * (slot - 1.5)).toReversed(), ["buyers", [goal[1][0], half + 1.3, 2.9]], goal];
  }

  down(from, side, goal, stands) {
    const [id, [x, y, z]] = goal;
    if (!stands) return [from, ["db", [side * 2.3 + 0.5 * x, 2.9, -2.2]], goal];
    return [from, ["db", [side * 3.7 + x, 2 - 0.2 * x, -1]], ["db", [side * 3.2 + 0.8 * x, 1.9, 1.9]], [id, [x, y + 0.9, z - 0.3]], goal];
  }

  hop(line, place, half) {
    return [this.row(line, half), ["db", [-0.5, 2.5, 2]], this.bay(place, half)];
  }

  up(place, half, side, goal) {
    return [this.bay(place, half), ["db", [side * 2 + 0.5 * (place - 0.5), 3.3, -2]], goal];
  }
}
