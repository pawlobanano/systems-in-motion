import * as THREE from "three";
import { Diorama } from "./diorama.js";

const idle = () => {};

export class Twin extends Diorama {
  constructor(world, source) {
    super(Object.create(world, { tickers: { value: new Set() }, landed: { value: null, writable: true }, setTheme: { value: idle }, focus: { value: idle } }));
    this.source = source;
  }

  open(scene, lang) {
    const { view, spread, theme } = this.source;
    Object.assign(this, { view, spread });
    this.setTheme(theme);
    this.show(scene, lang, { fresh: true });
    this.land();
    this.tick(0);
  }

  tick(dt) {
    const { paused, slow, speed, pace, clock, time, names } = this.source;
    Object.assign(this, { paused, slow, speed, pace, clock, time, names });
    return super.tick(dt);
  }

  advance() {
    this.traffic.follow(this.source.traffic);
    super.advance(0);
  }

  close() {
    this.mark(null);
    this.root.visible = false;
  }
}
