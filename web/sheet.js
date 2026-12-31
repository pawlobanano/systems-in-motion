import { buzz } from "./buzz.js";
import { fall } from "./fall.js";
import { ghost } from "./ghost.js";
import { latch } from "./latch.js";

const HEIGHTS = ["peek", "half", "full"];
const SIZES = ["peek", "middle", "room", "least", "lift"];
const TAP = 10;
const SNAP = 24;
const PULL = 64;
const FLICK = 0.5;
const SPAN = 100;
const APART = 100;

const rubber = (over, room) => (over * room) / (over + 2 * room);

export function heights({ peek, middle, room, least, content }) {
  const most = content - middle > SNAP ? middle : Math.max(middle, room - least);
  const half = Math.min(most, Math.max(content, peek + SNAP));
  if (!least) return { sizes: { peek, half, full: room }, kept: { peek: "peek", half: "half", full: "full" } };
  if (room - half < least) {
    const full = Math.min(content, room);
    return { sizes: { peek, half: full, full }, kept: { peek: "peek", half: "full", full: "full" } };
  }
  const full = Math.min(content, room - least);
  if (full - half > SNAP) return { sizes: { peek, half, full }, kept: { peek: "peek", half: "half", full: "full" } };
  return { sizes: { peek, half, full: half }, kept: { peek: "peek", half: "half", full: "half" } };
}

function lands({ stops: { peek, half, full }, size, want, top, start }, speed) {
  if (speed <= -FLICK) return size > half ? "half" : "peek";
  if (speed >= FLICK) return size < half || (start < half && want - half <= PULL) ? "half" : "full";
  if (size > half) return (top === full ? size - half < full - size : want - half <= PULL) ? "half" : "full";
  if (size <= peek || (size - peek <= SNAP && size - peek <= half - size)) return "peek";
  return half - size <= SNAP ? "half" : "free";
}

const shows = (node, box) => Boolean(box) && node.getBoundingClientRect().bottom + box.scrollTop <= box.getBoundingClientRect().bottom;

export class Sheet {
  constructor({ grip, card, word, text, stays, zones, active, moved, settled }) {
    this.card = card;
    this.text = text;
    this.active = active;
    this.moved = moved;
    this.settled = settled;
    this.turn = 0;
    this.drag = null;
    this.held = new Set();
    this.kept = { peek: "peek", half: "half", full: "full" };
    this.apply("peek");
    grip.addEventListener("click", () => {
      const order = [...new Set(HEIGHTS.map((height) => this.kept[height]))];
      this.set(this.height === "free" ? "half" : order[(order.indexOf(this.height) + 1) % order.length]);
    });
    card.addEventListener("click", (event) => {
      if (event.target.closest(word)) this.set(this.height === "peek" ? "half" : "peek");
    });
    card.addEventListener("focusin", ({ target }) => {
      if (this.height === "peek" && this.active() && target.matches(`${text} :focus-visible`) && !shows(target, target.closest(stays))) this.set("half");
    });
    let from = "";
    let rolled = -Infinity;
    card.addEventListener(
      "wheel",
      ({ ctrlKey, deltaX, deltaY, timeStamp }) => {
        if (timeStamp - rolled > APART) from = this.height;
        rolled = timeStamp;
        if (from !== "peek" || this.height !== "peek" || ctrlKey || deltaY <= Math.abs(deltaX) || !this.active()) return;
        from = "";
        this.set("half");
      },
      { passive: true },
    );
    const press = (event, from) => {
      if (this.drag || !event.isPrimary || event.button !== 0 || !this.active()) return;
      this.drag = { id: event.pointerId, x: event.clientX, y: event.clientY, points: [], from };
      if (this.falls) this.begin(this.drag, event);
    };
    grip.addEventListener("pointerdown", (event) => press(event, "grip"));
    card.addEventListener("pointerdown", (event) => {
      if (event.target.closest(zones)) press(event, "zone");
      else if (event.pointerType === "touch" && event.target.closest(text) && this.pulls()) press(event, "text");
    });
    card.addEventListener("touchmove", (event) => event.cancelable && this.keeps(event.touches[0]) && event.preventDefault(), { passive: false });
    card.addEventListener("lostpointercapture", (event) => event.target === card && this.end(event, false));
    addEventListener("pointermove", (event) => this.move(event));
    addEventListener("pointerup", (event) => this.end(event, true));
    addEventListener("pointercancel", (event) => this.end(event, false));
    this.guard = ghost(window);
  }

  get falls() {
    return document.documentElement.classList.contains("moving") && !document.documentElement.classList.contains("gliding");
  }

  pulls() {
    return this.falls || this.height === "peek" || this.card.querySelector(this.text).scrollTop <= 0;
  }

  keeps({ clientX, clientY }) {
    const { drag } = this;
    if (drag?.from !== "text") return false;
    const down = clientY - drag.y;
    return Boolean(drag.stops) || (Math.abs(down) >= Math.abs(clientX - drag.x) && (down > 0 || this.height === "peek"));
  }

  get dragging() {
    return Boolean(this.drag?.stops);
  }

  set(want, size, speed = 0) {
    const sizes = want !== "free" && this.active() ? this.stops() : {};
    const height = this.kept[want] ?? want;
    if (height === this.height && height !== "free") return;
    this.stop();
    if (height === "peek") this.rewind();
    const { classList } = document.documentElement;
    const from = this.size;
    classList.remove("gliding", "dragging");
    classList.add("moving");
    this.apply(height, size);
    this.throw(from, sizes[height], speed);
    this.moved(height);
    this.land();
  }

  throw(from, to, speed) {
    const { style } = document.documentElement;
    const { lasts, curve } = from && Math.abs(to - from) >= 1 ? fall(from, to, speed) : { lasts: 0, curve: "linear" };
    style.setProperty("--falls", `${lasts}ms`);
    style.setProperty("--fall", curve);
  }

  land() {
    const turn = ++this.turn;
    Promise.allSettled(document.documentElement.getAnimations().map((animation) => animation.finished)).then(() => {
      if (turn !== this.turn) return;
      document.documentElement.classList.remove("moving", "gliding");
      if (this.height === "peek") this.rewind();
      this.settled(this.height);
    });
  }

  rewind() {
    this.card.querySelector(this.text)?.scrollTo({ top: 0 });
  }

  get size() {
    return this.active() ? this.card.getBoundingClientRect().height : 0;
  }

  fit() {
    const root = document.documentElement;
    this.stop();
    root.classList.remove("dragging");
    if (!this.active()) return;
    const { size, height } = this;
    const moving = root.classList.contains("moving");
    this.turn++;
    root.classList.remove("moving", "gliding");
    const { peek, half } = this.stops();
    if (height !== "free") this.apply(this.kept[height]);
    else if (size <= peek) this.apply("peek");
    else if (size >= half) this.apply(this.kept.half);
    else this.apply("free", size);
    if (this.height !== height) this.moved(this.height);
    if (moving || this.height !== height) this.settled(this.height);
  }

  stay(height, size) {
    this.apply(height, size);
    this.fit();
    this.settled(this.height);
  }

  glide(from) {
    const to = this.size;
    const root = document.documentElement;
    root.style.setProperty("--sheet", `${from}px`);
    this.card.getBoundingClientRect();
    root.classList.add("moving", "gliding");
    this.apply(this.height, to);
    this.land();
  }

  edge() {
    return this.card.getBoundingClientRect().top;
  }

  hold(edge) {
    if (this.height !== "peek" && this.active()) this.apply("free", this.card.getBoundingClientRect().bottom - edge);
  }

  apply(height, size) {
    const root = document.documentElement;
    this.height = height;
    root.dataset.sheet = height;
    if (height === "free") root.style.setProperty("--sheet", `${size}px`);
    else root.style.removeProperty("--sheet");
  }

  measure(card) {
    const text = card.querySelector(this.text);
    const top = text?.scrollTop;
    card.style.height = "max-content";
    const content = card.getBoundingClientRect().height;
    card.style.height = "";
    if (text) text.scrollTop = top;
    const probe = card.appendChild(document.createElement("div"));
    probe.style.position = "absolute";
    const found = Object.fromEntries(
      SIZES.map((name) => {
        probe.style.height = `var(--${name})`;
        return [name, probe.getBoundingClientRect().height];
      }),
    );
    probe.remove();
    return { found, ...heights({ ...found, content: content - found.lift }) };
  }

  stops() {
    const root = document.documentElement;
    const { found, sizes, kept } = this.measure(this.card);
    this.kept = kept;
    root.style.setProperty("--half", `${kept.half === "half" ? sizes.half : found.middle}px`);
    if (found.least) root.style.setProperty("--full", `${sizes.full}px`);
    else root.style.removeProperty("--full");
    return sizes;
  }

  ahead(card, height) {
    if (height === "free") return this.size;
    const { sizes, kept } = this.measure(card);
    return sizes[kept[height]];
  }

  lean(size, height = this.height) {
    const root = document.documentElement;
    root.dataset.sheet = height;
    root.style.setProperty("--sheet", `${size}px`);
  }

  stand(size) {
    if (!this.active()) return;
    this.apply(this.height, size);
  }

  begin(drag, event) {
    drag.y = event.clientY;
    drag.start = this.card.getBoundingClientRect().height;
    drag.stops = this.stops();
    drag.top = drag.start > drag.stops.half ? drag.stops.full : drag.stops.half;
    drag.size = drag.want = drag.start;
    const height = lands(drag, 0);
    drag.home = this.kept[height] ?? height;
    drag.line = latch(drag.home);
    this.turn++;
    document.documentElement.classList.remove("moving", "gliding");
    document.documentElement.classList.add("dragging");
    this.card.setPointerCapture(drag.id);
    this.apply("free", drag.start);
    for (const animation of this.motion()) animation.cancel();
    this.moved("free");
  }

  motion() {
    return document.documentElement.getAnimations().filter((animation) => animation.transitionProperty === "--sheet");
  }

  move(event) {
    const drag = this.drag;
    if (drag?.id !== event.pointerId) return;
    if (!event.buttons) return this.end(event, false);
    if (!drag.stops) {
      const [across, down] = [event.clientX - drag.x, event.clientY - drag.y];
      if (Math.hypot(across, down) < TAP) return;
      if (drag.from !== "grip" && (Math.abs(across) > Math.abs(down) || (drag.from === "text" && !this.keeps(event)))) return void (this.drag = null);
      this.begin(drag, event);
    }
    const { peek, half, full } = drag.stops;
    const root = document.documentElement;
    drag.points.push({ t: event.timeStamp, y: event.clientY });
    drag.want = drag.start + drag.y - event.clientY;
    drag.size = drag.want > drag.top ? drag.top + rubber(drag.want - drag.top, Math.max(full - drag.top, 0)) : drag.want < peek ? peek - rubber(peek - drag.want, peek) : drag.want;
    root.dataset.sheet = drag.top === full && drag.size > half ? "full" : drag.size <= peek ? "peek" : "free";
    root.style.setProperty("--sheet", `${drag.size}px`);
    this.feel(drag, event);
  }

  feel(drag, event) {
    const height = lands(drag, 0);
    const rest = drag.home === "full" ? this.kept.half : drag.home;
    const stop = height === "free" ? rest : this.kept[height];
    buzz(drag.line(stop, drag.want), event);
  }

  end(event, flick) {
    if (event.type !== "lostpointercapture" && this.held.delete(event.pointerId) && event.type === "pointerup") this.guard.renew(event.timeStamp);
    const drag = this.drag;
    if (drag?.id !== event.pointerId) return;
    this.stop(event.timeStamp);
    if (!drag.stops) return;
    const speed = flick ? this.speed([...drag.points, { t: event.timeStamp, y: event.clientY }]) : 0;
    this.set(lands(drag, speed), drag.size, speed * 1000);
  }

  speed(points) {
    const last = points.at(-1);
    const first = points.find((point) => point.t >= last.t - SPAN);
    return last.t > first.t ? (first.y - last.y) / (last.t - first.t) : 0;
  }

  stop(at) {
    const drag = this.drag;
    this.drag = null;
    if (!drag?.stops) return;
    if (at === undefined) this.held.add(drag.id);
    this.guard.arm(at ?? performance.now());
    if (this.card.hasPointerCapture(drag.id)) this.card.releasePointerCapture(drag.id);
  }
}
