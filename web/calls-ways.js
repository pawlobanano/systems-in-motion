import { relative } from "./kit.js";
import { Routes } from "./routes.js";

const HIGH = 2.4;
const RIDE = 0.12;
const EDGE = 4.6;
const NEXT = [0.3, 0.3, -1.4];
const LANES = { down: -0.6, up: 0.9 };
const BEHIND = -5;
const PLATE = [[1.1, 1.5, 0], [3.7, 1.5, 0]];

export class Ways extends Routes {
  see(copies) {
    this.copies = copies.map(({ id }) => id);
    this.limited = new Set(copies.filter(({ free }) => free !== null).map(({ id }) => id));
    this.guards = Object.fromEntries(copies.map(({ id, guard }) => [id, guard]));
  }

  bay(id, place, up = 0, out = 0) {
    const [x, y, z] = this.model(id).spots[`bay ${place}`];
    return [id, [x, y + up, z + out]];
  }

  time(id, place) {
    return this.spot(id, `time ${place}`);
  }

  socket(id) {
    return this.spot(id, "socket");
  }

  step(id, half, line) {
    const [x, y, z] = this.model(id).spots.step;
    return [id, [x + NEXT[0] * line, y + half + NEXT[1] * line, z + NEXT[2] * line]];
  }

  rail(slot, half) {
    return this.spot("buyers", `rail ${slot}`, half);
  }

  cell(guard, i) {
    return this.spot(guard, `cell ${i}`);
  }

  posts(id) {
    const guard = this.guards[id];
    return guard ? ["left post", "right post"].map((post) => this.spot(guard, post, RIDE)) : PLATE.map((point) => [id, point]);
  }

  counter(id, place) {
    return this.spot("carrier", `counter ${2 * this.copies.indexOf(id) + place}`);
  }

  end(id, end) {
    const { x, z } = relative(this.model(end).group.position, this.model(id).group);
    return { lane: x, behind: z < BEHIND, before: z > 0 };
  }

  aisle(id, up, aside) {
    const { lane, behind, before } = this.end(id, "buyers");
    const x = lane + aside;
    return [...(behind ? [[id, [x, up, -2.2]], [id, [x, up + 0.1, -0.6]]] : []), ...(before ? [["buyers", [2.3, up, 1]]] : []), ...(lane < -EDGE ? [[id, [-EDGE - 0.4 + aside / 2, up + 0.15, 0.1]]] : [])];
  }

  come(id, half, line, goal) {
    return [this.spot("buyers", "door", half), ...this.aisle(id, half + 0.3, LANES.down).slice(0, line ? 1 : undefined), ...goal];
  }

  sit(id, place, half) {
    return [...(place ? [[id, [-2, HIGH, 0.2]]] : []), this.bay(id, place, half)];
  }

  leave(id, place, slot, half) {
    const goal = this.rail(slot, half);
    return [this.bay(id, place, half), ...(place ? [[id, [-2, HIGH, 0.1]]] : []), ...(this.end(id, "buyers").lane < -EDGE ? [[id, [-3.8, HIGH, 0]]] : []), ...this.aisle(id, half + 0.6, LANES.up).toReversed(), ["buyers", [goal[1][0], half + 0.9, 3]], goal];
  }

  mark(id, place, cell) {
    return [this.time(id, place), [id, [1, 1.05, 2.1]], cell];
  }

  call(id, place) {
    const limited = this.limited.has(id);
    const from = limited ? this.socket(id) : this.bay(id, place, 1, 0.1);
    const [left, right] = this.posts(id);
    const { lane, behind } = this.end(id, "carrier");
    const out = lane > EDGE ? [[id, [behind ? lane - 0.3 : EDGE + 0.4, 1.1, -0.1]]] : [];
    const away = [...out, ...(behind ? [[id, [lane, 1, -1.8]]] : []), ["carrier", [behind ? 0 : -1, 1, 2.6]], this.counter(id, place)];
    return { from, left, right, away, limited };
  }
}
