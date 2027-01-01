import { buzz } from "./buzz.js";
import { $, element } from "./dom.js";
import { follower } from "./follow.js";
import { onscreen } from "./onscreen.js";
import { nook } from "./nook.js";
import { track } from "./roll.js";
import { route } from "./route.js";
import { spring } from "./spring.js";
import { SLOP, slides } from "./tap.js";

const CLICK = 3;
const BUDGET = 4;
const NEAR = 46;
const WIDE = 1.3;
const GAP = 7;
const [KEY, FAR] = [16, 80];
const KEYS = { ArrowRight: KEY, ArrowUp: KEY, ArrowLeft: -KEY, ArrowDown: -KEY, PageUp: FAR, PageDown: -FAR, Home: -Infinity, End: Infinity };
const FAST = 4;
const LEAN = 12;
const NIL = 0.02;
const SOON = 1000;
const SETTLE = 90;
const RING = "thing";

const slop = ({ pointerType }) => (pointerType === "mouse" ? CLICK : SLOP / 2);

function lean([x, y]) {
  const long = Math.hypot(x, y);
  const by = long ? (LEAN * (1 - Math.exp(-long / (3 * LEAN)))) / long : 0;
  return [x * by, y * by];
}

export function hold({ stage, world, scene, room: free, ready, hushed, calm, words, ring, over, learnt, leave }) {
  const line = route(stage);
  const note = element("p", { className: "hold-note", ariaHidden: "true", hidden: true });
  const thread = element("i", { className: "thread" });
  const layer = element("div", { className: "holds" }, thread, note);
  const reach = spring(NEAR, { response: 0.55, rest: 1 });
  const under = element("div", { className: "halos" });
  const grips = new Map();
  const halos = new Map();
  const fingers = new Set();
  const frame = { place: (at) => world().spot(at), span: (at, size) => world().span(at, size) };
  let hand = null;
  let ways = null;
  let state = "";
  let chosen = null;
  let finger = null;
  let time = 0;
  let told = "";
  let seen = [];
  let beat = 0;
  let down = [0, 0];
  let since = 0;
  let offers = false;
  let box = null;
  let wanted = false;
  const room = () => (finger && box ? box : (box = free()));
  stage.append(layer, under);

  function show(next) {
    chosen = next;
    const far = next === null ? NEAR : WIDE * Math.hypot(stage.clientWidth, stage.clientHeight);
    reach.to(far);
    if (calm()) reach.set(far);
    tick();
  }

  function tick() {
    if (beat) return;
    let last = performance.now();
    const step = (now) => {
      const moving = reach.step(Math.min(0.05, (now - last) / 1000));
      last = now;
      beat = moving ? requestAnimationFrame(step) : 0;
      draw();
    };
    beat = requestAnimationFrame(step);
  }

  function put(goal, tight) {
    hand.pull(Math.min(ways.length, goal), tight);
  }

  function pinch({ pointerId, target }) {
    fingers.add(pointerId);
    if (!finger || pointerId === finger.id || !stage.contains(target)) return;
    const { down, last } = finger;
    letGo();
    hand.drop();
    world().take(Object.assign(down, { clientX: last[0], clientY: last[1] }));
  }

  function letGo() {
    if (finger) for (const part of [finger.node, halos.get(finger.node)]) delete part.dataset.held;
    thread.style.opacity = 0;
    finger = null;
  }

  function start(event, node, n) {
    const slide = slides(event);
    if (!slide && (event.button || event.ctrlKey)) return;
    event.stopPropagation();
    if (slide || fingers.size > 1) return world().take(event);
    if (finger || !hand.grip()) return;
    over();
    ring()("brief");
    const { pointerId: id, pointerType, isPrimary, clientX: x, clientY: y, timeStamp } = event;
    const { left, top } = stage.getBoundingClientRect();
    const trip = ways.at(n, time);
    const parts = ways.parts(trip);
    const run = follower(parts, time);
    const [i, j] = run.at();
    finger = { id, down: { type: event.type, bubbles: true, cancelable: true, button: 0, buttons: 1, pointerId: id, pointerType, isPrimary }, n, node, trip, parts, run, from: [x, y], last: [x, y], home: [left, top], station: run.station(), off: [x - left - i, y - top - j], gone: 0, moves: false, again: chosen === n, far: 0, pace: track() };
    finger.pace.add(timeStamp, 0);
    finger.pace.show();
    node.setPointerCapture(id);
    for (const part of [node, halos.get(node)]) part.dataset.held = event.pointerType;
    if (!hushed()) show(n);
  }

  function turn({ clientX, clientY, ...event }) {
    const [x, y] = [clientX - finger.from[0], clientY - finger.from[1]];
    const long = Math.hypot(x, y);
    if (long < slop(event)) return;
    finger.moves = true;
    if (chosen !== finger.n) show(finger.n);
    finger.off = finger.off.map((off, i) => off + ([x, y][i] * slop(event)) / long);
    finger.last = [clientX, clientY];
    learnt();
  }

  function move(event) {
    if (event.pointerId !== finger?.id) return;
    const { clientX: x, clientY: y, pointerType, timeStamp } = event;
    if (!finger.moves) turn({ clientX: x, clientY: y, pointerType });
    if (!finger.moves) return;
    const parts = ways.parts(finger.trip);
    if (parts !== finger.parts) Object.assign(finger, { parts, run: follower(parts, time) });
    const { run, last, home, off } = finger;
    const [i, j] = [x - last[0], y - last[1]];
    finger.gone += Math.hypot(i, j);
    const left = Math.max(0, 1 - finger.gone / SETTLE);
    const tight = run.to([x - home[0] - off[0] * left, y - home[1] - off[1] * left]);
    const way = run.way();
    finger.far += i * way[0] + j * way[1];
    finger.last = [x, y];
    finger.pace.add(timeStamp, finger.far);
    put(run.time(), tight);
    const station = run.station();
    if (station !== null && station !== finger.station) buzz("arrive", event);
    finger.station = station;
  }

  function end(event) {
    if (event.pointerId !== finger?.id) return;
    const { run, moves, again, pace } = finger;
    const speed = Math.max(-FAST, Math.min(FAST, pace.speed(event.timeStamp) * run.rate()));
    letGo();
    if (moves) hand.drop(speed, pace.fresh());
    else hand.drop();
    if (!moves && again) show(null);
    draw();
  }

  function stop(event) {
    if (event.pointerId !== finger?.id) return;
    letGo();
    hand.back();
  }

  function press(event, n) {
    const by = KEYS[event.key];
    if (event.key === "Escape" && chosen !== null) {
      event.stopPropagation();
      show(null);
    }
    if (by === undefined || event.metaKey || event.ctrlKey || event.altKey || !hand.grip()) return;
    event.preventDefault();
    event.stopPropagation();
    ring()("brief");
    const here = ways.at(n, time);
    const before = by < 0 && time <= here.from + NIL && ways.passes(n).findLast(({ from }) => from < here.from);
    const run = follower(ways.parts(before || here), before ? before.to : time);
    if (Number.isFinite(by)) run.push(by);
    else run.end(by);
    show(n);
    put(run.time(), false);
    hand.drop();
    learnt();
  }

  function grip(n) {
    if (grips.has(n)) return grips.get(n);
    const node = element("div", { className: "hold", role: "slider", tabIndex: 0, ariaValueMin: 0, ariaValueMax: 100 });
    const halo = element("div", { className: "halo" }, element("i", { className: "ring" }));
    const mark = (name, on) => halo.classList.toggle(name, on);
    halos.set(node, halo);
    for (const [type, run] of Object.entries({ pointermove: move, pointerup: end, pointercancel: stop, click: null, dblclick: null })) {
      node.addEventListener(type, (event) => {
        event.stopPropagation();
        run?.(event);
      });
    }
    node.addEventListener("pointerdown", (event) => start(event, node, n));
    node.addEventListener("pointerenter", ({ pointerType }) => {
      over();
      mark("near", pointerType === "mouse");
    });
    node.addEventListener("pointerleave", () => mark("near", false));
    node.addEventListener("focus", () => mark("keyed", node.matches(":focus-visible")));
    node.addEventListener("blur", () => mark("keyed", false));
    node.addEventListener("mousedown", (event) => event.preventDefault());
    node.addEventListener("wheel", (event) => world().zoom(event), { passive: false });
    node.addEventListener("keydown", (event) => press(event, n));
    node.addEventListener("touchstart", (event) => event.preventDefault(), { passive: false });
    layer.append(node);
    under.append(halo);
    grips.set(n, node);
    return node;
  }

  function keep() {
    const here = seen.map(({ n }) => grips.get(n));
    const lost = layer.contains(document.activeElement) && !here.includes(document.activeElement);
    for (const node of grips.values()) {
      const halo = halos.get(node);
      node.hidden = halo.hidden = !here.includes(node);
      halo.classList.toggle("first", node === here[0]);
    }
    if (lost) leave();
  }

  function hide() {
    if (!seen.length) return;
    seen = [];
    ring()(RING);
    stage.classList.remove("ringed");
    line.clear();
    keep();
    note.hidden = true;
  }

  function reset() {
    const things = scene().things();
    ways = things && onscreen(things, { ...frame, room });
    if (finger) hand.drop();
    letGo();
    chosen = null;
    reach.set(NEAR);
  }

  function draw() {
    const on = ready();
    const next = on ? scene().settled() : "";
    wanted &&= on;
    if (next !== state) {
      state = next;
      reset();
    }
    if (!state || !ways) return hide();
    if (!ways.ready(BUDGET)) return tick();
    const { t } = scene().now();
    const found = ways.seen(t, finger?.n ?? chosen, finger?.n);
    if (!found.length) return hide();
    if (!seen.length) since = performance.now();
    seen = found;
    ring()(RING, RING);
    stage.classList.toggle("ringed", !ring().wins(RING));
    for (const thing of seen) paint(thing, t);
    keep();
    if (wanted) grips.get(seen[0].n).focus({ preventScroll: true });
    wanted = false;
    trace(seen[0], t);
  }

  function paint({ n, count, kind, form, trip, spot, wide }, t) {
    const node = grip(n);
    const run = finger?.n === n && finger.trip === trip ? finger.run : null;
    const [x, y] = run ? lean(run.lean()) : [0, 0];
    if (finger?.n === n) tie(spot, wide);
    for (const { style } of [node, halos.get(node)]) {
      style.transform = `translate(${spot[0].toFixed(1)}px, ${spot[1].toFixed(1)}px)`;
      for (const [name, value] of Object.entries({ wide: `${wide.toFixed(1)}px`, x: `${x.toFixed(1)}px`, y: `${y.toFixed(1)}px`, wait: (run?.waits() ?? 0).toFixed(3) })) style.setProperty(`--${name}`, value);
    }
    const { names, use } = words();
    const part = Math.round((100 * Math.min(1, Math.max(0, t - trip.from) / (trip.to - trip.from))));
    const said = [kind, part, told, use[form]].join();
    if (node.dataset.said === said) return;
    node.dataset.said = said;
    Object.assign(node, { ariaLabel: `${names[kind](ways.number(count))}. ${use[form]}`, ariaValueNow: part, ariaValueText: told });
  }

  function trace({ n, form, trip, spot, wide }, t) {
    const passes = ways.passes(n);
    line.draw({ passes: passes.map((pass) => ways.parts(pass)), i: passes.indexOf(trip), now: t, at: spot, reach: reach.value() + wide, gap: wide + GAP, wide });
    note.hidden = !offers || Boolean(finger);
    if (!note.hidden) hint(form, spot, wide);
  }

  function tie([x, y], wide) {
    const [i, j] = [finger.last[0] - finger.home[0] - x, finger.last[1] - finger.home[1] - y];
    const long = Math.hypot(i, j);
    thread.style.opacity = Math.min(1, Math.max(0, (long - wide) / FAR));
    thread.style.width = `${Math.max(0, long - wide).toFixed(1)}px`;
    thread.style.transform = `translate(${x.toFixed(1)}px, ${y.toFixed(1)}px) rotate(${Math.atan2(j, i).toFixed(3)}rad) translateX(${wide.toFixed(1)}px)`;
  }

  function hint(form, spot, wide) {
    note.textContent = words().use[form];
    const { left, top } = stage.getBoundingClientRect();
    const names = [...stage.querySelectorAll(".label"), $("legend")].map((node) => ({ box: node.getBoundingClientRect(), name: true }));
    const taken = [...names, ...scene().shadows().map((box) => ({ box }))].map(({ box, name }) => ({ name, left: box.left - left, right: box.right - left, top: box.top - top, bottom: box.bottom - top }));
    const [x, y] = nook(spot, wide, [note.offsetWidth, note.offsetHeight], room(), taken);
    note.style.transform = `translate(${x.toFixed(1)}px, ${y.toFixed(1)}px)`;
  }

  stage.addEventListener("pointerdown", ({ clientX, clientY }) => (down = [clientX, clientY]), true);
  stage.addEventListener("click", ({ clientX, clientY }) => {
    if (chosen !== null && Math.hypot(clientX - down[0], clientY - down[1]) < SLOP) show(null);
  });

  for (const type of ["pointerup", "pointercancel"]) addEventListener(type, ({ pointerId }) => fingers.delete(pointerId), true);
  addEventListener("pointerdown", pinch, true);

  return {
    draw,
    able: () => Boolean(scene().things()),
    held: () => Boolean(finger),
    focus() {
      wanted = true;
      draw();
    },
    by: (reel) => (hand = reel),
    tip: {
      name: "pull",
      once: true,
      soon: true,
      stay: 6,
      ready: () => seen.length > 0 && ring().wins(RING) && performance.now() - since > SOON,
      show(on) {
        offers = on;
        draw();
      },
    },
    tell(view) {
      ({ time } = view);
      told = view.name;
    },
  };
}
