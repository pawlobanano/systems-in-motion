import { events } from "./events.js";
import { Reel } from "./reel.js";

export class Replay extends Reel {
  constructor(scene, data, run, hooks) {
    super(data, hooks);
    this.scene = scene;
    this.data = data;
    this.run = run;
    this.shapes = Object.fromEntries(scene.entities.map((entity) => [entity.id, entity]));
  }

  tick(run) {
    const ready = super.tick(run);
    const pose = this.pose();
    this.hooks.pose(ready ? pose : this.empty(pose));
  }

  events() {
    return events(this.found(), this.length);
  }

  since(t) {
    const { half } = this.data;
    return t >= half ? half : -Infinity;
  }

  count(name) {
    const { t } = this.now();
    const from = this.since(t);
    return this.moments(name).filter((moment) => moment >= from && moment <= t).length;
  }

  total(name) {
    const value = this.count(name);
    return this.harm.includes(name) ? { name, value, warn: value > 0 } : { name, value };
  }

  totals() {
    return this.data.totals.map((name) => this.total(name));
  }

  legend() {
    return this.data.legend;
  }
}
