import { local } from "./lessons/index.js";
import { runOf } from "./runs.js";

const nothing = () => {};

function backstage() {
  const tickers = new Set();
  let last = performance.now();
  let turn = null;
  let frame = requestAnimationFrame(step);

  function step(now) {
    for (const tick of tickers) tick(Math.max(0, now - last) / 1000);
    last = now;
    frame = requestAnimationFrame(step);
  }

  return {
    tickers,
    held: false,
    renderer: { domElement: {} },
    ask: nothing,
    renew: nothing,
    sleep: nothing,
    refit: nothing,
    shade: nothing,
    tint: nothing,
    scrolls: nothing,
    halt: nothing,
    zoom: nothing,
    take: nothing,
    land: nothing,
    release: nothing,
    pick: () => null,
    still: () => false,
    turned: () => turn,
    turnTo: (to) => (turn = to),
    drawn: (done) => done(),
    leave: () => cancelAnimationFrame(frame),
  };
}

const reel = (run) => (run.seek ? { length: run.length, still: run.still, events: run.events() } : null);

class Understudy {
  constructor() {
    Object.assign(this, { paused: false, slow: false, speed: 1, pace: 1, names: true, view: "front", widest: null, pickables: [], passage: null, setTheme: nothing, setView: nothing, focus: nothing, mark: nothing, warm: () => false });
    this.hooks = { paused: () => this.paused, inFlight: () => 0, lost: nothing, cut: (change) => change() };
  }

  begin(scene) {
    const [Run] = runOf(scene);
    return new Run(scene, this.hooks);
  }

  show(scene, lang, { fresh = false } = {}) {
    Object.assign(this, { scene, lang });
    if (fresh) this.run = this.begin(scene);
  }

  adopts() {
    return Boolean(this.run.adopt);
  }

  adopt(scene) {
    this.scene = scene;
    this.run.adopt(scene);
    return true;
  }

  loop() {
    return reel(this.run);
  }

  plan(scene) {
    return reel(this.begin(scene));
  }

  now() {
    return this.run.now();
  }

  seek(time, opens) {
    this.run.seek(time, opens);
  }

  tell({ kind, id, order, again }) {
    return { kind, again, what: id ? local(this.scene.entities.find((entity) => entity.id === id).label, this.lang) : this.run.number?.(order) };
  }

  totals() {
    return this.run.totals();
  }

  legend() {
    return this.run.legend();
  }

  legends(scenes) {
    return scenes.map((scene) => this.begin(scene).legend());
  }

  servers() {
    return [];
  }

  shapes() {
    return [];
  }

  inspect() {
    return null;
  }

  labelAt() {
    return null;
  }

  reach() {
    return null;
  }
}

export const understudy = () => ({ world: backstage(), diorama: new Understudy() });

export function shade(glass) {
  return {
    pane() {
      let made = null;
      const pane = () => (made ??= glass().pane());
      return {
        get canvas() {
          return pane().canvas;
        },
        show: (...at) => pane().show(...at),
        hide: () => made?.hide(),
      };
    },
    ask: () => glass()?.ask(),
    awake: () => Boolean(glass()?.awake()),
    lost: () => !glass() || glass().lost(),
  };
}
