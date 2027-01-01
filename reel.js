import { ended } from "./events.js";

const PACE = 0.8;

export class Reel {
  constructor({ length, still }, hooks) {
    Object.assign(this, { length, still, hooks });
    this.time = 0;
    this.opening = hooks.paused();
  }

  tick(run) {
    this.opening &&= this.hooks.paused();
    const ready = this.hooks.ready();
    if (ready) this.time = this.reach(Math.min(this.length, this.time + run * PACE));
    return ready;
  }

  reach(time) {
    return time;
  }

  now() {
    return this.opening ? { t: this.still, opens: true } : { t: this.time, ends: ended(this.time, this.length) };
  }

  follow({ time, still, opening }) {
    Object.assign(this, { time, still, opening });
  }

  seek(time, opens = false) {
    this.opening = opens;
    this.time = opens ? 0 : Math.min(this.length, Math.max(0, time));
  }
}
