import { buzz } from "./buzz.js";
import { colophon } from "./colophon.js";
import { edged, element, fill } from "./dom.js";
import { emblem } from "./emblem.js";
import { float } from "./float.js";
import { ghost } from "./ghost.js";
import { icon } from "./icons.js";
import { offerButton } from "./offer-button.js";
import { latch } from "./latch.js";
import { lessons, local } from "./lessons/index.js";
import { modal } from "./modal.js";
import { fresh, key } from "./place.js";
import { aside, rises, stretched } from "./push.js";
import { track } from "./roll.js";
import { SLOP } from "./tap.js";

const CATCH = 60;
const GROWS = 72;

const title = ({ lab, lesson, index }) => (lab ? lesson.lab.step(fresh(lesson.lab)) : lesson.steps[index]).title;

const within = (lesson, { front, lesson: own }) => !front && lesson === own;

export function course({ read, go, allow, calm, changed, offer: { version, installation } }) {
  const foot = element("div", { className: "outline-foot" });
  const veil = element("div", { className: "course-veil" });
  const astray = element("p", { className: "astray", id: "course-astray" });
  const rows = edged(element("div", { className: "course-rows" }));
  const dialog = element("dialog", { className: "course" }, veil);
  const way = { dialog, shut: () => sink(), leaves: () => card.focus(), changed: () => resize() };
  const renewal = offerButton({ look: "offer-row", offer: version, ...way });
  const invitation = offerButton({ look: "offer-link", offer: installation, ...way });
  const card = element("div", { className: "course-card", tabIndex: -1, autofocus: true }, element("i", { className: "course-grip" }), astray, rows, renewal.node, foot);
  dialog.append(card);
  dialog.setAttribute("aria-describedby", "course-astray");
  document.body.append(dialog);
  const frame = modal(dialog, { closed: () => changed() });
  const guard = ghost(window, { inside: card });
  let finger = null;
  let tall = 0;
  let sinks = false;
  let near = null;
  let context = null;
  let list = [];

  const sheet = float((shown) => {
    card.style.transform = `translate3d(0, ${tall - shown}px, 0)`;
    veil.style.opacity = tall ? Math.min(1, shown / tall) : 0;
  });

  function name(place) {
    const { lang, ui } = context;
    const words = local(title(place), lang);
    return place.lab ? `${ui.lab} · ${words}` : ui.outline.step(place.index + 1, words);
  }

  function tell(row, place) {
    const { lang, here, tie } = context;
    const { lesson } = row;
    const shown = place ?? (within(lesson, here) ? here : null);
    row.line.textContent = tie(shown ? name(shown) : local(lesson.trouble, lang));
    row.node.classList.toggle("told", Boolean(place));
  }

  function point(tile, x) {
    for (const { node, tiles } of list) {
      for (const each of tiles) {
        const { left, width } = each.box;
        const far = tile && node.contains(tile.node) ? Math.min(1, Math.abs(x - left - width / 2) / GROWS) : 1;
        each.node.style.setProperty("--grow", (1 - far * far).toFixed(3));
      }
    }
    if (tile === near) return;
    if (near) tell(near.row);
    near?.node.classList.remove("near");
    near = tile;
    if (!tile) return;
    tile.node.classList.add("near");
    tell(tile.row, tile.place);
  }

  function draw() {
    const { lang, ui, here, read, tie } = context;
    list = lessons.map((lesson) => {
      const line = element("span", { className: "course-line" });
      const places = [...lesson.steps.map((_, index) => ({ lab: false, lesson, index })), ...(lesson.lab ? [{ lab: true, lesson, index: 0 }] : [])];
      const row = { lesson, line };
      const marks = read(lesson);
      row.tiles = places.map((place) => {
        const seen = !place.lab && marks[place.index];
        const node = element("button", { type: "button", className: seen ? "course-tile read" : "course-tile", ariaLabel: seen ? `${name(place)}, ${ui.outline.seen}` : name(place), onclick: () => pick(place) }, element("span", {}, place.lab ? icon("flask") : String(place.index + 1)));
        if (key(place) === key(here)) node.ariaCurrent = "step";
        const tile = { node, place, row };
        node.addEventListener("focus", () => node.matches(":focus-visible") && tell(row, place));
        node.addEventListener("blur", () => near === tile || tell(row));
        return tile;
      });
      const head = element("button", { type: "button", className: "course-head", onclick: () => pick(places[Math.max(0, lesson.steps.findIndex((_, i) => !marks[i]))]) }, emblem(lesson.id), element("b", { textContent: local(lesson.title, lang) }), element("small", { textContent: `${lesson.minutes} min` }), line);
      row.node = element("section", { className: "course-row", ariaLabel: local(lesson.title, lang) }, element("h2", {}, head), element("div", { className: "course-tiles" }, ...row.tiles.map(({ node }) => node)));
      row.node.dataset.lesson = lesson.id;
      return row;
    });
    list.forEach((row) => tell(row));
    fill(rows, ...list.map(({ node }) => node));
    colophon(foot, ui.outline, tie, sink, invitation.node);
    renewal.draw();
    invitation.draw();
  }

  function measure() {
    tall = card.offsetHeight;
    for (const { tiles } of list) for (const tile of tiles) tile.box = tile.node.getBoundingClientRect();
  }

  function reveal() {
    const { box } = list.flatMap(({ tiles }) => tiles).find(({ node }) => node.ariaCurrent) ?? {};
    if (!box) return;
    const { top, bottom } = rows.getBoundingClientRect();
    rows.scrollTop += (box.top + box.bottom - top - bottom) / 2;
  }

  function resize() {
    if (!frame.opened() || sinks || card.offsetHeight === tall) return;
    measure();
    if (finger?.hauls) return;
    if (finger?.roams) spread();
    if (sheet.moves()) rise(0);
    else sheet.set(tall);
  }

  function rise(speed) {
    sheet.to(tall, { speed, response: calm() ? 0.16 : 0.36 }, () => changed());
  }

  function sink(speed = 0) {
    if (sinks || !frame.opened()) return;
    sinks = true;
    changed();
    sheet.to(0, { speed, response: calm() ? 0.14 : 0.3 }, () => frame.close());
  }

  function pick(place) {
    sink();
    go(place);
  }

  function show(why) {
    if (frame.opened() || !allow()) return false;
    context = read();
    dialog.ariaLabel = context.ui.outline.title;
    astray.textContent = why === "astray" ? context.tie(context.ui.outline.astray) : "";
    draw();
    sinks = false;
    near = null;
    frame.open(() => null);
    measure();
    reveal();
    sheet.set(0);
    return true;
  }

  function beside(code) {
    const at = document.activeElement;
    const row = Math.max(0, list.findIndex(({ node }) => node.contains(at)));
    const place = list[row].tiles.findIndex(({ node }) => node === at);
    const [down, right] = { ArrowUp: [-1, 0], ArrowDown: [1, 0], ArrowLeft: [0, -1], ArrowRight: [0, 1] }[code] ?? [];
    if (down === undefined) return undefined;
    const { tiles } = list[(row + down + list.length) % list.length];
    return tiles[Math.min(tiles.length - 1, Math.max(0, place + right))];
  }

  const tileAt = (x, row) => row.tiles.reduce((best, tile) => (Math.abs(x - tile.box.left - tile.box.width / 2) < Math.abs(x - best.box.left - best.box.width / 2) ? tile : best));

  const scrolls = () => rows.scrollHeight > rows.clientHeight + 1;

  const rowAt = (y) => list.find(({ box }) => y >= box.top && y <= box.bottom);

  function spread() {
    const sunk = tall - sheet.value();
    const seen = rows.getBoundingClientRect();
    for (const row of list) {
      const { top, bottom } = row.node.getBoundingClientRect();
      row.box = { top: Math.max(top, seen.top) - sunk, bottom: Math.min(bottom, seen.bottom) - sunk };
    }
  }

  function roam(event) {
    measure();
    spread();
    Object.assign(finger, { hauls: false, roams: true, sweeps: true });
    rise(0);
    sweep(event);
  }

  function sweep(event) {
    if (finger.roams) finger.row = rowAt(event.clientY);
    const tile = finger.row ? tileAt(event.clientX, finger.row) : null;
    if (tile && tile !== near) buzz("tick", event);
    point(tile, event.clientX);
  }

  function haul(event) {
    if (finger.slides?.({ x: event.clientX, y: event.clientY })) return roam(event);
    const travel = finger.y - event.clientY;
    const shown = finger.from + travel + finger.gap * Math.min(1, Math.max(0, travel) / CATCH);
    sheet.set(Math.max(0, shown > tall ? tall + stretched(shown - tall, 60) : shown));
    finger.trail.add(event.timeStamp, shown);
    buzz(finger.line(rises(finger.from, sheet.value(), 0, tall), sheet.value()), event);
  }

  function grip(event, from, gap = 0) {
    Object.assign(finger, { hauls: true, from, gap, y: event.clientY, trail: track(), line: latch(rises(from, from, 0, tall)) });
    finger.trail.add(event.timeStamp, from);
    sinks = false;
    point(null);
    dialog.setPointerCapture(event.pointerId);
  }

  card.addEventListener("pointerdown", (event) => {
    if (finger || !event.isPrimary || event.button) return;
    finger = { id: event.pointerId, x: event.clientX, y: event.clientY, reads: rows.contains(event.target) };
    if (sheet.moves()) return grip(event, sheet.value());
    const row = list.find(({ node }) => node.contains(event.target.closest(".course-tiles")));
    if (!row || event.pointerType === "mouse") return;
    measure();
    finger.row = row;
    point(tileAt(event.clientX, row), event.clientX);
  });
  addEventListener("pointermove", (event) => {
    if (finger?.id !== event.pointerId) return;
    if (finger.hauls) return haul(event);
    const [across, along] = [event.clientX - finger.x, event.clientY - finger.y];
    if (!finger.sweeps && Math.hypot(across, along) >= SLOP) {
      if (Math.abs(along) > Math.abs(across)) {
        if (finger.reads && scrolls() && (along < 0 || rows.scrollTop > 0)) return;
        grip(event, sheet.value());
        return haul(event);
      }
      finger.sweeps = Boolean(finger.row);
    }
    if (finger.row || finger.roams) sweep(event);
  });
  addEventListener("pointerup", (event) => {
    if (finger?.id !== event.pointerId) return;
    const { hauls, sweeps, trail, from: was } = finger;
    finger = null;
    if (hauls) {
      guard.arm(event.timeStamp);
      const speed = trail.speed(event.timeStamp);
      if (rises(was, sheet.value(), speed, tall)) rise(speed);
      else sink(speed);
    } else if (sweeps && near) {
      guard.arm(event.timeStamp);
      pick(near.place);
    }
    if (!sinks) point(null);
  });
  addEventListener("pointercancel", (event) => {
    if (finger?.id !== event.pointerId) return;
    const { hauls } = finger;
    finger = null;
    point(null);
    if (hauls) rise(0);
  });
  const pulls = (y) => finger?.hauls || !scrolls() || (finger && !finger.reads) || (rows.scrollTop <= 0 && y > finger?.y);
  card.addEventListener("touchmove", (event) => event.cancelable && pulls(event.touches[0].clientY) && event.preventDefault(), { passive: false });
  veil.addEventListener("click", () => sink());
  dialog.addEventListener(
    "keydown",
    (event) => {
      const to = event.key === "Escape" ? null : beside(event.key);
      if (to === undefined) return;
      event.preventDefault();
      event.stopImmediatePropagation();
      if (to) to.node.focus();
      else sink();
    },
    true,
  );

  return {
    open(why) {
      if (!show(why)) return;
      rise(0);
      if (why === "install" && invitation.call()) return;
      dialog.querySelector('[aria-current="step"]')?.focus({ preventScroll: true });
    },
    pull(event) {
      if (!show()) return;
      finger = { id: event.pointerId, x: event.clientX, y: event.clientY, slides: aside({ x: event.clientX, y: event.clientY }) };
      grip(event, 0, innerHeight - event.clientY);
    },
    close: () => frame.close(),
    opened: () => frame.opened(),
    covers: () => frame.opened() && !sinks && sheet.value() >= tall && !sheet.moves() && !finger?.hauls,
  };
}
