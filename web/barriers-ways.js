import { Routes } from "./routes.js";

const PAST = 3.95;
const ABOVE = 1.6;

export class BarrierWays extends Routes {
  window(lane, half = 0) {
    return this.spot("pages", `window ${lane}`, half);
  }

  over(lane) {
    return this.spot("pages", `over ${lane}`);
  }

  tray() {
    return this.spot("pages", "tray");
  }

  stand(lane, half) {
    return this.spot("pages", `stand ${lane}`, half);
  }

  bar(lane) {
    return this.spot("pages", `bar ${lane}`);
  }

  door(half) {
    return this.spot("pages", "door", half);
  }

  front(lane, half) {
    return this.spot("app", `front ${lane}`, half);
  }

  shelf(i) {
    return this.spot("app", `shelf ${i}`);
  }

  gone(i) {
    return this.spot("app", `gone ${i}`);
  }

  bay(place, half) {
    return this.spot("db", `bay ${place}`, half);
  }

  row(line, half) {
    const [first, second] = [0, 1].map((spot) => this.model("db").spots[`row ${spot}`]);
    return ["db", [first[0] + (second[0] - first[0]) * line, first[1] + half, first[2]]];
  }

  notice() {
    return [this.spot("app", "hatch"), this.tray()];
  }

  down(lane, half, goal, stands) {
    const [, [x, y, z]] = goal;
    return [this.front(lane, half), ["db", stands ? [x, y + 0.9, z - 0.8] : [x - 1.6, y + 0.9, z + 1.6]], goal];
  }

  past(half, goal) {
    return [this.door(half), ["pages", [PAST, half + 0.6, -3.9]], goal];
  }

  hop(line, place, half) {
    return [this.row(line, half), ["db", [0, 2.4, 2]], this.bay(place, half)];
  }

  up(lane, place, half, small) {
    return [this.bay(place, half), ["db", [-2, 2.9, 1.2]], this.front(lane, small)];
  }

  home(lane, half, low) {
    const [, [x, , z]] = this.stand(lane, half);
    return [this.front(lane, half), ["pages", [x, half + 1.25, z - 0.5]], ["pages", [x, half + ABOVE, 0]], this.window(lane, low)];
  }

  back(place, bay, half) {
    return [this.bay(place, bay), ["pages", [PAST, 2, -4.4]], this.door(half)];
  }
}
