import assert from "node:assert/strict";
import { beforeEach, test } from "node:test";
import { room } from "../web/room.js";

const rect = (left, top, width, height) => ({ left, top, width, height, right: left + width, bottom: top + height });

beforeEach(() => (globalThis.getComputedStyle = () => ({ translate: "none", getPropertyValue: () => "" })));

function page(compact, card = 400) {
  const classes = new Set();
  const nodes = {
    frame: { getBoundingClientRect: () => (compact ? rect(0, 100, 400, 300) : rect(0, 0, 0, 0)) },
    caption: { getBoundingClientRect: () => rect((400 - card) / 2, 400, card, 400) },
    stage: { getBoundingClientRect: () => rect(0, 0, 400, 800) },
    model: { getBoundingClientRect: () => rect(24, 600, 300, 200) },
    ".left": { getBoundingClientRect: () => rect(24, 80, 300, 700) },
  };
  globalThis.document = {
    getElementById: (id) => nodes[id],
    querySelector: (selector) => nodes[selector],
    documentElement: { classList: { toggle: (name, on) => (on ? classes.add(name) : classes.delete(name)) } },
  };
  return classes;
}

function classes(...names) {
  const set = new Set(names);
  return {
    add: (name) => set.add(name),
    remove: (name) => set.delete(name),
    contains: (name) => set.has(name),
    toggle: (name, on = !set.has(name)) => (on ? set.add(name) : set.delete(name), on),
  };
}

function box(at, more = {}) {
  return { classList: classes(), style: { setProperty(name, value) { this[name] = value; } }, getBoundingClientRect: at, ...more };
}

function screen({ compact, chip = rect(8, 108, 396, 44), sheet = "peek", x = 0, legend = 520, card = rect(0, 0, 0, 0), full = 0, width = 412, floor = () => 460, rejected = true }) {
  const properties = new Map([["--sheet", "300px"]]);
  const root = {
    classList: classes(),
    dataset: { sheet },
    style: {
      getPropertyValue: (name) => properties.get(name) ?? "",
      setProperty: (name, value) => properties.set(name, value),
      removeProperty: (name) => properties.delete(name),
    },
  };
  const key = box(() => rect(0, 0, 0, 0));
  const row = box(() => rect(0, 0, 0, 0));
  const text = { scrollTop: 40 };
  const heights = { peek: 400, free: 350, half: 300, full };
  const frame = () => {
    if (root.dataset.sheet === "half") text.scrollTop = 0;
    return compact ? rect(x, 160, 412, heights[root.dataset.sheet]) : rect(0, 0, 0, 0);
  };
  const nodes = {
    frame: box(frame),
    stage: box(() => (compact ? rect(x, 56, 412, 729) : rect(0, 0, 1440, 900))),
    hud: box(() => rect(400, 72, 600, 40)),
    legend: box(() => (key.classList.contains("on") ? rect(1100, 640, 300, 24) : rect(1100, 640, 200, 24))),
    brief: box(() => rect(0, 0, 0, 0)),
    hint: box(() => rect(600, 784, 300, 20)),
    model: box(() => rect(24, 780, 300, 40)),
    caption: box(() => rect(24, 72, 360, 700), { querySelector: () => text }),
    time: { hidden: true },
    ".key.rejected": key,
    ".top": box(() => rect(0, 0, 1440, 56)),
    ".dock": box(() => rect(600, 820, 400, 48)),
    ".side": box(() => rect(1100, 700, 316, 168)),
    ".pin": box(() => card),
  };
  if (compact) {
    nodes.model = box(() => chip);
    nodes.legend = box(() => (key.classList.contains("on") ? rect(16 + x, legend, 260, 24) : rect(16 + x, legend, 200, 24)));
    nodes.hint = box(() => rect(56 + x, 550, 300, 16));
    nodes.caption = box(() => rect(x + (412 - width) / 2, 560, width, 225), { querySelector: () => text });
    nodes.brief = box(() => (row.classList.contains("on") ? rect(16 + x, floor(root.dataset.sheet) - 49, 240, 41) : rect(16 + x, floor(root.dataset.sheet) - 30, 240, 22)));
  }
  globalThis.innerWidth = compact ? 412 : 1440;
  globalThis.innerHeight = compact ? 785 : 900;
  globalThis.document = { getElementById: (id) => nodes[id], querySelector: (selector) => nodes[selector], querySelectorAll: (selector) => (selector === ".key.rejected" ? (rejected ? [key, row] : []) : [nodes[selector]]), documentElement: root };
  return { root, key, row, text, properties };
}

const quiet = (state = {}) => room({ strip: () => true, lab: () => false, sheet: () => ({ height: "peek", dragging: false, kept: { peek: "peek", half: "half", full: "full" }, ...state }) });

test("enlarge keeps the large scene off in the compact form", () => {
  const classes = page(true);
  const space = room({ strip: () => true, lab: () => false, sheet: () => ({ height: "peek" }) });
  space.enlarge(true);
  assert.equal(space.large, false);
  assert.equal(classes.has("large"), false);
});

test("enlarge sets the large scene and the root class on the desktop", () => {
  const classes = page(false);
  const space = room({ strip: () => true, lab: () => false, sheet: () => ({ height: "peek" }) });
  space.enlarge(true);
  assert.equal(space.large, true);
  assert.equal(classes.has("large"), true);
  space.enlarge(false);
  assert.equal(space.large, false);
  assert.equal(classes.has("large"), false);
});

test("hidden is true only for a full sheet that spans the stage in the compact form", () => {
  let height = "full";
  page(true);
  const space = room({ strip: () => true, lab: () => false, sheet: () => ({ height }) });
  assert.equal(space.hidden(), true);
  height = "half";
  assert.equal(space.hidden(), false);
  page(true, 300);
  height = "full";
  assert.equal(space.hidden(), false);
  page(false);
  assert.equal(space.hidden(), false);
});

test("centre is the stage middle under a full sheet that spans the stage, else the frame middle", () => {
  let height = "full";
  page(true);
  const space = room({ strip: () => true, lab: () => false, sheet: () => ({ height }) });
  assert.deepEqual(space.centre(), { x: 200, y: 400 });
  height = "peek";
  assert.deepEqual(space.centre(), { x: 200, y: 250 });
  page(true, 300);
  height = "full";
  assert.deepEqual(space.centre(), { x: 200, y: 250 });
});

test("box is null in the compact form and the left column above the note on the desktop", () => {
  page(true);
  const sheet = () => ({ height: "peek" });
  assert.equal(room({ strip: () => true, lab: () => false, sheet }).box(), null);
  page(false);
  assert.deepEqual(room({ strip: () => true, lab: () => false, sheet }).box(), { left: 24, top: 80, width: 300, height: 510 });
});

test("the hint line stands over the dock and wraps before a legend that is beside it", () => {
  screen({ compact: false });
  quiet().placeBars();
  const { style } = document.getElementById("hint");
  assert.deepEqual([style.left, style.bottom, style.maxWidth], ["742px", "96px", "676px"]);
  document.querySelector(".side").getBoundingClientRect = () => rect(1100, 820, 316, 58);
  quiet().placeBars();
  assert.deepEqual([style.left, style.bottom, style.maxWidth], ["742px", "96px", ""]);
});

test("the hint line stays on the left of a legend that stands above the lab bar", () => {
  screen({ compact: false });
  const slider = { offsetWidth: 160 };
  globalThis.getComputedStyle = () => ({ minWidth: "80px" });
  Object.assign(document.querySelector(".dock"), { offsetWidth: 800, querySelector: () => slider });
  document.getElementById("hint").getBoundingClientRect = () => rect(600, 790, 500, 32);
  room({ strip: () => true, lab: () => true, sheet: () => null }).placeBars();
  assert.equal(document.querySelector(".side").style.bottom, "96px");
  assert.equal(document.getElementById("hint").style.left, "834px");
  assert.equal(document.getElementById("hint").style.bottom, "96px");
});

test("the names of a zoomed scene fade at the strip and at the bar", () => {
  screen({ compact: false });
  quiet().placeBars();
  const { style } = document.getElementById("stage");
  assert.deepEqual([style["--eaves"], style["--sill"]], ["112px", "836px"]);
});

test("a lab bar with no slider needs its own width", () => {
  const legend = (offsetWidth) => {
    screen({ compact: false });
    Object.assign(document.querySelector(".dock"), { offsetWidth, querySelector: () => null });
    room({ strip: () => true, lab: () => true, sheet: () => null }).placeBars();
    return document.querySelector(".side").style.bottom;
  };
  assert.deepEqual([676, 677].map(legend), ["", "96px"]);
});

test("desktop area: the free area above the hint, beside the legend", () => {
  const { key } = screen({ compact: false });
  const area = { left: 408, right: 1416, top: 128, bottom: 820 };
  assert.deepEqual(quiet().areas(), [{ ...area, bottom: 768, beside: rect(1100, 640, 300, 24) }]);
  assert.equal(key.classList.contains("on"), false);
});

test("desktop areas keep a shown rejected key on", () => {
  const { key } = screen({ compact: false });
  key.classList.add("on");
  quiet().areas();
  assert.equal(key.classList.contains("on"), true);
});

test("a legend with no rejected key gives its areas in both layouts", () => {
  screen({ compact: false, rejected: false });
  assert.deepEqual(quiet().areas().map(({ beside }) => beside), [rect(1100, 640, 200, 24)]);
  screen({ compact: true, rejected: false });
  assert.deepEqual(quiet().areas().map(({ bottom }) => bottom), [504, 486, 456]);
});

test("compact areas at peek are in stage coordinates: the legend and the hint in avoid, then above the hint, then above the legend", () => {
  const view = { left: 0, right: 412, top: 104, bottom: 504 };
  const frame = { ...view, view, margin: 8 };
  const legend = { left: 16, right: 276, top: 464, bottom: 488 };
  const hint = { left: 56, right: 356, top: 494, bottom: 510 };
  for (const x of [0, 30]) {
    screen({ compact: true, x });
    assert.deepEqual(quiet().areas(), [{ ...frame, avoid: [legend, hint] }, { ...frame, bottom: 486, avoid: [legend] }, { ...frame, bottom: 456 }], `stage left ${x}`);
  }
});

test("compact areas above peek: the legend row in avoid, then above it", () => {
  for (const [sheet, bottom] of [["free", 454], ["half", 404]]) {
    const { key, row } = screen({ compact: true, sheet });
    row.classList.add("rejected");
    const view = { left: 0, right: 412, top: 104, bottom };
    const frame = { ...view, view, margin: 8 };
    assert.deepEqual(quiet().areas(), [{ ...frame, avoid: [{ left: 16, right: 256, top: 355, bottom: 396 }] }, { ...frame, bottom: 355 }], sheet);
    assert.deepEqual([key.classList.contains("on"), row.classList.contains("on"), row.classList.contains("rejected")], [false, false, true], sheet);
  }
});

test("compact areas are empty with the sheet at full, while moving and while dragging", () => {
  screen({ compact: true, sheet: "full" });
  assert.deepEqual(quiet().areas(), []);
  const { root } = screen({ compact: true });
  root.classList.add("moving");
  assert.deepEqual(quiet().areas(), []);
  screen({ compact: true });
  assert.deepEqual(quiet({ dragging: true }).areas(), []);
});

test("a chip in the corner of the scene adds the areas beside it and under it", () => {
  screen({ compact: true, sheet: "half", chip: rect(16, 168, 36, 36) });
  const keys = { left: 16, right: 256, top: 355, bottom: 396 };
  const chip = { left: 16, right: 52, top: 112, bottom: 148 };
  const cut = ({ left, top, bottom, avoid }) => ({ left, top, bottom, avoid });
  assert.deepEqual(quiet().areas().map(cut), [
    { left: 0, top: 104, bottom: 404, avoid: [keys, chip] },
    { left: 52, top: 104, bottom: 404, avoid: [keys] },
    { left: 0, top: 148, bottom: 404, avoid: [keys] },
    { left: 0, top: 104, bottom: 355, avoid: [chip] },
    { left: 52, top: 104, bottom: 355, avoid: undefined },
    { left: 0, top: 148, bottom: 355, avoid: undefined },
  ]);
  assert.deepEqual(quiet().under(), { left: 0, right: 412, top: 204, bottom: 460 });
});

test("compact areas at full are the frame unless the full stop also stands for half", () => {
  screen({ compact: true, sheet: "full", full: 200 });
  assert.deepEqual(quiet({ height: "full", kept: { half: "full" } }).areas(), []);
  assert.deepEqual(quiet({ height: "full", kept: { half: "half" } }).areas().map((area) => area.bottom), [304, 355]);
});

test("tight is empty with the sheet at full, while moving and while dragging", () => {
  screen({ compact: true, sheet: "full" });
  assert.deepEqual(quiet().tight(), []);
  const { root } = screen({ compact: true });
  root.classList.add("moving");
  assert.deepEqual(quiet().tight(), []);
  screen({ compact: true });
  assert.deepEqual(quiet({ dragging: true }).tight(), []);
});

test("tight gives the area above the legend row at half when it is the shortest, and puts back the height, the inline size and the text scroll", () => {
  for (const sheet of ["peek", "free", "half"]) {
    const { root, text, properties } = screen({ compact: true, sheet });
    assert.deepEqual(quiet().tight(), [{ left: 0, right: 412, top: 104, bottom: 355, margin: 8 }], sheet);
    assert.equal(root.dataset.sheet, sheet);
    assert.equal(properties.get("--sheet"), "300px");
    assert.equal(text.scrollTop, 40);
  }
});

test("tight at half is the last area that the scene can get there, without view and avoid", () => {
  screen({ compact: true, sheet: "half" });
  const { view, avoid, ...last } = quiet().areas().at(-1);
  assert.deepEqual(quiet().tight(), [last]);
});

test("tight gives the peek area above the legend when a tall legend makes it shorter than the area at half", () => {
  for (const sheet of ["peek", "half"]) {
    screen({ compact: true, sheet, legend: 400 });
    assert.deepEqual(quiet().tight(), [{ left: 0, right: 412, top: 104, bottom: 336, margin: 8 }], sheet);
  }
});

test("tight in the card form takes the full stop too, and is empty at a full stop that also stands for half", () => {
  const area = [{ left: 0, right: 412, top: 104, bottom: 255, margin: 8 }];
  for (const sheet of ["half", "full"]) {
    screen({ compact: true, sheet, full: 200, width: 300, floor: (stop) => (stop === "full" ? 360 : 460) });
    assert.deepEqual(quiet().tight(), area, sheet);
  }
  screen({ compact: true, sheet: "peek", full: 200, width: 300 });
  assert.deepEqual(quiet({ kept: { peek: "peek", half: "half", full: "half" } }).tight(), [{ left: 0, right: 412, top: 104, bottom: 355, margin: 8 }]);
  screen({ compact: true, sheet: "full", full: 200, width: 300 });
  assert.deepEqual(quiet({ kept: { peek: "peek", half: "full", full: "full" } }).tight(), []);
});

test("middle is the frame middle on the phone and the free area middle on the desktop", () => {
  screen({ compact: true });
  assert.deepEqual(quiet().middle(), { x: 206, y: 360 });
  screen({ compact: false });
  assert.deepEqual(quiet().middle(), { x: 912, y: 394 });
});

test("the clearing is the free part in stage coordinates: from the strip to the bar, or to the row of the legend on the phone", () => {
  globalThis.getComputedStyle = () => ({ getPropertyValue: () => "100px" });
  screen({ compact: false });
  const free = quiet().clearing();
  assert.deepEqual([free, (free.left + free.right) / 2], [{ left: 408, right: 1416, top: 128, bottom: 820 }, 912]);
  document.getElementById("time").hidden = false;
  assert.equal(quiet().clearing().bottom, 736);
  screen({ compact: true });
  assert.deepEqual(quiet().clearing(), { left: 0, right: 412, top: 104, bottom: 464 });
});

test("middle leaves out a card at the top or the bottom of the frame", () => {
  screen({ compact: true, card: rect(8, 168, 396, 120) });
  assert.deepEqual(quiet().middle(), { x: 206, y: 424 });
  screen({ compact: true, card: rect(8, 420, 396, 132) });
  assert.deepEqual(quiet().middle(), { x: 206, y: 290 });
});

test("brim is the part of the canvas above the row of the chip", () => {
  screen({ compact: true });
  globalThis.getComputedStyle = () => ({ marginTop: "0px" });
  assert.equal(quiet().brim(), 104);
  globalThis.getComputedStyle = () => ({ marginTop: "-52px" });
  assert.equal(quiet().brim(), 156);
});

test("only an open field in the compact form hides what is behind it", () => {
  const field = '.model.open .model-note[data-form="field"]';
  const at = (compact, card, tall = false) => {
    page(compact);
    const { querySelector } = document;
    document.querySelector = (selector) => (selector === field ? card && { getBoundingClientRect: () => card, classList: { contains: () => tall } } : querySelector(selector));
    return room({ strip: () => false, lab: () => false, sheet: () => ({ height: "peek" }) }).behind();
  };
  assert.deepEqual(at(true, rect(8, 60, 384, 332)), { scene: true, text: false });
  assert.deepEqual(at(true, rect(8, 60, 384, 732), true), { scene: true, text: true });
  assert.deepEqual(at(true, null), { scene: false, text: false });
  assert.deepEqual(at(false, rect(8, 60, 384, 732), true), { scene: false, text: false });
});

test("a legend that a drawer lifts over the bar counts at its high place, before the lift and after it", () => {
  screen({ compact: false });
  const side = document.querySelector(".side");
  let translate = "0px -52px";
  globalThis.getComputedStyle = () => ({ translate, getPropertyValue: () => "52px" });
  const { offsetWidth } = Object.assign(document.querySelector(".dock"), { offsetWidth: 900, querySelector: () => null });
  const space = room({ strip: () => true, lab: () => true, sheet: () => ({ height: "peek" }) });
  const [{ beside }] = space.areas();
  assert.equal(offsetWidth, 900);
  assert.equal(side.classList.contains("raised"), true);
  assert.equal(beside.top, 640);
  translate = "none";
  assert.equal(space.areas()[0].beside.top, 588);
});

test("a scene with a drawer ends above it from the start, and a scene with none keeps its room", () => {
  screen({ compact: false });
  globalThis.getComputedStyle = () => ({ translate: "none", getPropertyValue: () => "100px" });
  const space = room({ strip: () => true, lab: () => false, sheet: () => ({ height: "peek" }) });
  const ends = () => space.areas()[0].bottom;
  const free = ends();
  document.getElementById("time").hidden = false;
  assert.deepEqual([free, ends()], [768, 736]);
});

test("the bar of a lab makes room for the slider of the lab, and the hidden slider of the tape stands before it", () => {
  screen({ compact: false });
  globalThis.getComputedStyle = () => ({ minWidth: "100px" });
  const dock = Object.assign(document.querySelector(".dock"), { offsetWidth: 700, querySelector: (query) => ({ offsetWidth: query.startsWith(".lab ") ? 200 : 0 }) });
  room({ strip: () => true, lab: () => true, sheet: () => ({ height: "peek" }) }).placeBars();
  assert.equal(document.querySelector(".side").style.bottom, "");
  assert.equal(dock.classList.contains("tight"), false);
});

test("a change to the phone form lets the lifted legend down", () => {
  screen({ compact: true });
  const { classList } = document.querySelector(".side");
  classList.add("raised");
  room({ strip: () => true, lab: () => true, sheet: () => ({ height: "peek" }) }).placeBars();
  assert.equal(classList.contains("raised"), false);
});

test("in the low layout the scene has its whole box, there is no large scene, and a dialog takes the window", () => {
  page(false);
  const nodes = document.getElementById;
  document.getElementById = (id) => Object.assign(nodes(id), id === "stage" && { clientWidth: 304, clientHeight: 288, getBoundingClientRect: () => rect(8, 66, 304, 288) });
  globalThis.scrollY = 30;
  const space = room({ strip: () => true, lab: () => true, sheet: () => ({ height: "peek" }), low: () => true });
  assert.deepEqual(space.areas(), [{ left: 0, right: 304, top: 0, bottom: 288, margin: 8 }]);
  space.enlarge(true);
  assert.equal(space.large, false);
  assert.equal(space.box(), null);
  assert.deepEqual(space.middle(), { x: 160, y: 240 });
});

test("the large scene has the full window", () => {
  screen({ compact: false });
  const space = quiet();
  space.enlarge(true);
  assert.deepEqual(space.areas(), [{ left: 0, right: 1440, top: 0, bottom: 900 }]);
});

test("a legend that the open drawer lifts on the phone moves neither the camera nor the button in the corner", () => {
  screen({ compact: true });
  const legend = document.getElementById("legend");
  const low = legend.getBoundingClientRect;
  const free = quiet().areas().at(-1).bottom;
  let opened = false;
  globalThis.getComputedStyle = (node) => ({ translate: node === legend && opened ? "0px -10px" : "none", marginTop: "0px", getPropertyValue: () => "10px" });
  const rest = [quiet().areas(), quiet().corner()];
  assert.equal(rest[0].at(-1).bottom, free - 10);
  opened = true;
  legend.getBoundingClientRect = () => {
    const { left, top, width, height } = low();
    return rect(left, top - 10, width, height);
  };
  assert.deepEqual([quiet().areas(), quiet().corner()], rest);
});

test("a bar with a new width stands in its place at once, and a bar with the same width glides", () => {
  screen({ compact: false });
  const dock = document.querySelector(".dock");
  const space = room({ strip: () => true, lab: () => false, sheet: () => ({ height: "peek" }) });
  const glides = (width) => {
    dock.getBoundingClientRect = () => rect(600, 820, width, 48);
    space.placeBars();
    return dock.style.transition;
  };
  assert.deepEqual([400, 400, 780, 780, 400].map(glides), ["none", "", "none", "", "none"]);
});
