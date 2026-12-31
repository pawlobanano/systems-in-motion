import assert from "node:assert/strict";
import { beforeEach, test } from "node:test";

const HERE = "#/guard/3?at=start+2";
const RECORD = { address: HERE, height: "half", size: 300, top: 150, page: 240, still: true, line: 1, focus: "next", view: "front", turn: [-14, 0], speed: 2, paused: false, plays: true, linked: false, labs: { guard: { test: "wait" } } };

let kept;
let log;
let heard;
let world;
let classes;
let lines;

function part(id) {
  return { focus: () => log.push(`focus ${id}`), classList: { contains: (name) => classes.has(name), toggle: (name, on) => (on ? classes.add(name) : classes.delete(name)) }, querySelector: () => world.text };
}

function start(over = {}) {
  const sheet = { height: "peek", size: 0, stay: (...to) => log.push(["stay", ...to]) };
  const engine = { loading: false, diorama: { view: "iso", speed: 1 }, world: { refused: false, turned: () => world.turned, turnTo: (to) => log.push(["turn", ...to]) } };
  const run = { loop: () => (world.loop ? { still: 6 } : null), now: () => ({ t: world.t, ends: world.ends }) };
  const rests = { paused: () => world.paused, stands: () => world.stands, toggle: () => log.push("pause"), play: () => log.push("play") };
  const spot = { current: () => ({ front: world.front }), take: (labs) => log.push(["labs", labs]), kept: () => ({}) };
  const visit = { plain: () => "plain", moment: () => "moment", on: () => false, leave: () => log.push("leave") };
  const prefs = { view: "iso" };
  const parts = { engine, run, rests, spot, sheet: () => sheet, space: { large: false, frame: () => true }, stack: () => ({ refused: () => false }), visit, versus: () => ({ on: false }), prefs, tried: () => world.tried, busy: () => false, ...over };
  return { ...comeback(parts), parts };
}

const { comeback } = await import("../web/comeback.js");

beforeEach(() => {
  log = [];
  heard = {};
  classes = new Set();
  lines = [0, 1].map((n) => ({ ariaPressed: "false", click: () => log.push(`line ${n}`) }));
  world = { loop: true, t: 3, ends: false, stands: false, paused: false, tried: false, turned: null, front: "", text: { scrollTop: 0, querySelectorAll: () => lines } };
  kept = { "sim:return": JSON.stringify(RECORD) };
  const root = { dataset: {}, classList: { contains: (name) => classes.has(name) } };
  Object.assign(globalThis, {
    location: { hash: HERE },
    scrollY: 0,
    scrollTo: (x, y) => log.push(["page", y]),
    addEventListener: (type, run) => (heard[type] = run),
    document: { hidden: false, activeElement: null, documentElement: root, getElementById: part },
    sessionStorage: { getItem: (key) => kept[key] ?? null, setItem: (key, value) => (kept[key] = value) },
  });
});

const record = () => JSON.parse(kept["sim:return"]);

test("the record gives back each part of the place, and goes away when the scene stands", () => {
  const back = start();
  back.first();
  assert.deepEqual([back.parts.prefs.view, back.parts.engine.diorama.speed], ["front", 2]);
  back.text();
  assert.deepEqual([log.splice(0), world.text.scrollTop, classes.has("still")], [[["labs", RECORD.labs], ["labs", RECORD.labs], ["stay", "half", 300], ["page", 240], "focus next"], 150, true]);
  assert.ok(kept["sim:return"]);
  back.scene();
  assert.deepEqual([log, kept["sim:return"]], [["play", "leave", ["turn", -14, 0], "line 1"], ""]);
});

test("a link that comes in before the scene stands wins over the record", () => {
  const back = start();
  back.first();
  back.text();
  log.length = 0;
  heard.hashchange();
  back.scene();
  assert.deepEqual([log, kept["sim:return"]], [[], ""]);
});

test("a damaged record, one of another place and none at all do nothing", () => {
  for (const value of ['{"addr', JSON.stringify({ ...RECORD, address: "#/guard/1" }), "", "null"]) {
    kept["sim:return"] = value;
    const back = start();
    for (const phase of ["first", "text", "scene"]) back[phase]();
    assert.deepEqual(log, [], value);
  }
});

test("the version waits for a zoom, for the large scene, for a lesson that loads, and for what no address holds", () => {
  assert.equal(start().able(), true);
  const engine = { ...start().parts.engine, loading: true };
  for (const over of [{ engine }, { busy: () => true }, { space: { large: true } }, { stack: () => ({ refused: (name) => name === "change" }) }, { versus: () => ({ on: true }) }]) assert.equal(start(over).able(), false, Object.keys(over)[0]);
  document.documentElement.dataset.loose = "";
  assert.equal(start().able(), false);
  delete document.documentElement.dataset.loose;
  for (const state of [{ paused: true }, { tried: true }]) {
    Object.assign(world, { loop: false, paused: false, tried: false }, state);
    assert.equal(start().able(), false);
    world.loop = true;
    assert.equal(start().able(), true);
  }
});

test("the address is the moment, or the plain one where the step itself gives the same picture", () => {
  const back = start();
  assert.equal(back.keep(), "moment");
  classes.add("still");
  world.t = 6;
  assert.equal(back.keep(), "plain");
  classes.delete("still");
  assert.equal(back.keep(), "moment");
  world.front = "end";
  assert.equal(back.keep(), "plain");
  world.front = "";
  back.parts.engine.world.refused = true;
  assert.equal(back.keep(), "plain");
});

test("a story that ended by itself over a raised text ends by itself again, and an open drawer stays open", () => {
  Object.assign(world, { stands: true, ends: true });
  const back = start();
  back.keep();
  assert.equal(record().plays, true);
  classes.add("drawer-open");
  back.keep();
  assert.equal(record().plays, false);
});

test("the record holds the turn, the held line and the place in the text", () => {
  world.turned = [-7, 2];
  world.text.scrollTop = 80;
  lines[1].ariaPressed = "true";
  start().keep();
  const { turn, line, top, address } = record();
  assert.deepEqual([turn, line, top, address], [[-7, 2], 1, 80, "moment"]);
});
