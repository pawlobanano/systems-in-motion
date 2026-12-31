import { registerHooks } from "node:module";
import "./three.mjs";

const web = new URL("../web/", import.meta.url).href;
const FAKES = {
  "world.js": `
    globalThis.early?.();
    import * as THREE from "three";
    const idle = () => {};
    export class World {
      constructor(container, hue, simple) {
        globalThis.world = Object.assign(this, { simple, scene: new THREE.Scene(), tickers: new Set(), after: new Set(), split: {}, labels: { domElement: document.createElement("div") }, bloom: { shield: idle }, renderer: { domElement: document.createElement("canvas"), toneMappingExposure: 1 }, camera: new THREE.PerspectiveCamera(), picked: null });
        for (const name of ["ask", "compile", "land", "scrolls", "setTheme", "shade", "sleep", "tint", "turnTo", "turned"]) this[name] = idle;
        this.frames = 0;
        this.awake = true;
        this.refused = Boolean(globalThis.flat);
      }
      shot() { return document.createElement("canvas"); }
      focus(marks, { trial, lens }) {
        if (trial) return { tags: [] };
        this.lens = lens;
        this.frames++;
      }
      still() { return true; }
      pick() { return this.picked; }
    }`,
  "glass.js": "export const glass = (world) => new Proxy({}, { get: (own, key) => () => key === \"lost\" && (world.menus = (world.menus ?? 0) + 1) });",
};

registerHooks({
  load(url, context, next) {
    const source = url.startsWith(web) && FAKES[url.slice(web.length)];
    return source ? { format: "module", source, shortCircuit: true } : next(url, context);
  },
});

const APPEAR = 150;
const GROUPS = { '.tool[data-part="scene"]': ["menu"], '.choice[data-part="theme"]': ["theme", "folded"] };
const idle = () => {};
export const melts = [];
const pen = new Proxy({}, { get: (own, key) => own[key] ?? (key === "measureText" ? (words) => ({ width: words.length * 40 }) : () => ({ addColorStop: idle })) });

class Box {
  constructor(id = "") {
    Object.assign(this, { id, children: [], dataset: {}, style: { removeProperty: idle, setProperty: idle, getPropertyValue: () => "" }, classes: new Set(), heard: {}, inside: {}, textContent: "", offsetWidth: 0 });
    this.setAttribute = this.removeAttribute = this.remove = this.focus = this.after = this.getAttribute = this.scrollTo = this.select = idle;
  }

  set className(names) {
    this.classes = new Set(names.split(" "));
  }

  get classList() {
    const { classes } = this;
    return { add: (name) => classes.add(name), remove: (name) => classes.delete(name), contains: (name) => classes.has(name), toggle: (name, on = !classes.has(name)) => (on ? classes.add(name) : classes.delete(name), on) };
  }

  get parentElement() {
    return (this.inside.parent ??= new Box());
  }

  get firstChild() {
    return this.children[0] ?? this.querySelector("");
  }

  get firstElementChild() {
    return this.firstChild;
  }

  append(...more) {
    this.children.push(...more);
  }

  appendChild(child) {
    this.append(child);
    return child;
  }

  prepend(...more) {
    this.children.unshift(...more);
  }

  replaceChildren(...more) {
    this.children = more;
  }

  addEventListener(type, hear, { once = false } = {}) {
    (this.heard[type] ??= []).push(Object.assign((event) => hear(event), { once }));
  }

  send(type, event) {
    const heard = this.heard[type] ?? [];
    this.heard[type] = heard.filter(({ once }) => !once);
    for (const hear of heard) hear({ type, preventDefault: idle, ...event });
    this[`on${type}`]?.({ type, target: this, ...event });
  }

  contains(node) {
    return node === this || this.all().includes(node);
  }

  click() {
    if (!this.disabled) this.send("click");
  }

  showModal() {
    this.open = true;
  }

  close() {
    this.open = false;
  }

  closest() {
    return null;
  }

  checkVisibility() {
    return true;
  }

  animate(frames, { duration }) {
    const melt = { lasts: duration, currentTime: 0, rate: 1, updatePlaybackRate: (rate) => (melt.rate = rate) };
    melt.finished = new Promise((done) => (melt.done = done));
    melts.push(melt);
    return melt;
  }

  getAnimations() {
    return [];
  }

  querySelector(name) {
    return (this.inside[name] ??= new Box());
  }

  all() {
    return this.children.filter((child) => child instanceof Box).flatMap((child) => [child, ...child.all()]);
  }

  querySelectorAll() {
    return [];
  }

  getBoundingClientRect() {
    return { left: 0, top: 0, right: 0, bottom: 0, width: 0, height: 0 };
  }

  getContext() {
    return pen;
  }
}

export const media = { calm: false, touch: false };
const boxes = new Map();
export const box = (id) => boxes.get(id) ?? boxes.set(id, new Box(id)).get(id);
box("folded").closest = () => box("tray");
const win = new Box();
const kept = {};
const store = (kept) => ({ getItem: (key) => kept[key] ?? null, setItem: (key, value) => (kept[key] = value) });
const visits = [{ url: globalThis.address ?? "", state: null }];
let beat;

Object.assign(globalThis, {
  window: globalThis,
  document: Object.assign(new Box(), {
    documentElement: Object.assign(new Box(), { lang: "pl" }),
    body: new Box(),
    head: new Box(),
    fonts: { load: async () => [] },
    hidden: Boolean(globalThis.unseen),
    hasFocus: () => true,
    createElement: () => new Box(),
    createElementNS: () => new Box(),
    createRange: () => ({ selectNodeContents: idle, getBoundingClientRect: () => new Box().getBoundingClientRect() }),
    getElementById: (id) => (/^(stat|rival)-/.test(id) ? find("hud", (at) => at.id === id) : box(id)),
    querySelector: (name) => (name.includes("check") ? null : box(name.replace("#", ""))),
    querySelectorAll: (name) => (GROUPS[name] ?? []).map(box),
  }),
  location: {
    href: "http://sim.test/",
    get hash() {
      return visits.at(-1).url;
    },
    set hash(to) {
      visits.push({ url: to, state: null });
      win.send("popstate");
      win.send("hashchange");
    },
    replace(to) {
      history.replaceState(null, "", to);
      win.send("hashchange");
    },
  },
  history: {
    get state() {
      return visits.at(-1).state;
    },
    pushState: (state) => visits.push({ url: location.hash, state }),
    replaceState: (state, title, url = location.hash) => (visits[visits.length - 1] = { url, state }),
    back() {
      visits.pop();
      win.send("popstate");
    },
  },
  dispatchEvent: ({ type, ...event }) => win.send(type, event),
  localStorage: store(kept),
  sessionStorage: store({ ...globalThis.session }),
  scrollY: 0,
  scrollTo: idle,
  innerWidth: 1440,
  innerHeight: 900,
  addEventListener: (type, hear) => win.addEventListener(type, hear),
  matchMedia: (query) => ({
    get matches() {
      return (media.calm && query.includes("reduced-motion")) || (media.touch && query === "(pointer: coarse)");
    },
    addEventListener: idle,
  }),
  getComputedStyle: () => ({ translate: "none", getPropertyValue: () => "#336699" }),
  ResizeObserver: class {
    observe() {}
  },
  MutationObserver: class {
    observe() {}
  },
  MouseEvent: class {},
  Image: class {
    decode() {
      return Promise.reject(new Error("no picture"));
    }
  },
  requestAnimationFrame: (act) => (globalThis.frame = act) && 0,
  cancelAnimationFrame: idle,
  setTimeout: (act, wait) => (wait === APPEAR && queueMicrotask(act), 0),
  setInterval: (run) => ((beat = run), 1),
});

export const find = (id, test) => box(id).all().find(test);

export const go = (to) => (location.hash = to);

export const key = (name) => {
  for (const at of [document, win]) at.send("keydown", { key: name, target: new Box() });
};

export function run(seconds) {
  for (let i = 0; i < seconds * 60; i++) {
    for (const tick of world.tickers) tick(1 / 60);
    for (const melt of melts) if ((melt.currentTime += (1000 / 60) * melt.rate) >= melt.lasts) melt.done();
    if (i % 12 === 11) beat();
  }
  beat();
}

export function replay() {
  const { calm } = media;
  media.calm = true;
  box("replay").click();
  run(1 / 60);
  media.calm = calm;
}

export function click(id, pointerType = "mouse") {
  world.picked = id;
  const stage = box("stage");
  for (const type of ["pointerdown", "pointerup"]) for (const at of [win, stage]) at.send(type, { target: stage, pointerId: 1, isPrimary: true, timeStamp: 0, clientX: 5, clientY: 5, button: 0, pointerType });
}

console.error = (error) => {
  throw error;
};

await import("../web/app.js");
const { lessons, open } = await import("../web/lessons/index.js");
await Promise.allSettled(lessons.map(open));
