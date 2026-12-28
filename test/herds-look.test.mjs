import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import "./three.mjs";
import { scenes, trials } from "./herds.mjs";
import { scenes as calls } from "./outages.mjs";

globalThis.matchMedia = () => ({ matches: false });
const THREE = await import("three");
const { Diorama } = await import("../web/diorama.js");
const { framing, layout } = await import("../web/layout.js");
const { lessons } = await import("./lessons.mjs");
const { UI } = await import("../web/words.js");
const kit = await import("../web/kit.js");

const outbox = lessons.find(({ id }) => id === "transactional-outbox").steps[0].scene;
const TOWARDS = new THREE.Vector3(1, 0.92, 1).normalize();
const ACROSS = new THREE.Vector3(0, 1, 0).cross(TOWARDS).normalize();
const UP = TOWARDS.clone().cross(ACROSS);
const VIEWS = [["front", 1], ["front", "flat"], ["iso", 1]];

function open(scene, view = "front", spread = 1, paused = false) {
  const world = { scene: new THREE.Scene(), tickers: new Set(), bloom: { shield() {} }, renderer: {}, camera: new THREE.PerspectiveCamera(), ask() {}, compile() {} };
  const diorama = new Diorama(world);
  Object.assign(diorama, { view, spread, paused });
  const show = (next) => {
    diorama.show(next, "pl", { fresh: true });
    for (let i = 0; i < 80; i++) diorama.tick(0.05);
  };
  show(scene);
  const at = (t) => {
    diorama.seek(t);
    diorama.advance(0);
    return new Map(diorama.herd.stage.things.children.filter(({ visible }) => visible).map((thing) => [thing.name, thing]));
  };
  return { diorama, show, at };
}

const times = ({ herd: { length } }) => Array.from({ length: Math.round(length * 10) }, (_, i) => i / 10);
const light = (colour) => [0, 1, 2].map((i) => parseInt(colour.slice(1 + 2 * i, 3 + 2 * i), 16) / 255).reduce((sum, v, i) => sum + [0.2126, 0.7152, 0.0722][i] * (v > 0.04045 ? ((v + 0.055) / 1.055) ** 2.4 : v / 12.92), 0.05);
const contrast = (one, other) => Math.max(light(one) / light(other), light(other) / light(one));
const seen = (point) => [point.dot(ACROSS), point.dot(UP)];

function box(thing) {
  thing.updateWorldMatrix(true, false);
  thing.geometry.computeBoundingBox();
  const { min, max } = thing.geometry.boundingBox;
  const corners = [min.x, max.x].flatMap((x) => [min.y, max.y].map((y) => seen(new THREE.Vector3(x, y, 0).applyMatrix4(thing.matrixWorld))));
  const [xs, ys] = [0, 1].map((i) => corners.map((corner) => corner[i]));
  return [Math.min(...xs), Math.max(...xs), Math.min(...ys), Math.max(...ys)];
}
const shared = (a, b) => Math.max(0, Math.min(a[1], b[1]) - Math.max(a[0], b[0])) * Math.max(0, Math.min(a[3], b[3]) - Math.max(a[2], b[2]));

test("each drawn thing has a place and a size, at each moment and in each view", () => {
  for (const [view, spread] of VIEWS)
    for (const scene of scenes) {
      const { at } = open(scene, view, spread);
      for (const t of times(scene)) for (const [name, { position, scale, material }] of at(t)) assert.ok([...position, ...scale, material.opacity].every(Number.isFinite), `${name} at ${t}`);
    }
});

test("the shapes never move between the steps, and the frame of the scene stays the same", () => {
  for (const [view, spread] of VIEWS) {
    const { diorama, show } = open(scenes[0], view, spread);
    const frame = () => diorama.marks(spread).map(({ at: { x, y, z } }) => [x, y, z].map((v) => Math.round(v * 1e6) / 1e6));
    const [first, spots] = [frame(), scenes.map((scene) => [...layout(scene, view, spread)])];
    for (const scene of scenes.slice(1)) {
      show(scene);
      assert.deepEqual(frame(), first);
    }
    for (const places of spots) assert.deepEqual(places, spots[0]);
  }
});

test("the lab has the frame of the steps, so the camera stays between its choices", () => {
  for (const [view, spread] of VIEWS) {
    const { diorama, show } = open(scenes[1], view, spread);
    const frame = () => diorama.marks(spread).map(({ at: { x, y, z } }) => [x, y, z].map((v) => Math.round(v * 1e6) / 1e6));
    const [first, spots] = [frame(), [...layout(scenes[1], view, spread)]];
    for (const { name, scene } of trials) {
      show(scene);
      assert.deepEqual([frame(), [...layout(scene, view, spread)]], [first, spots], name);
    }
  }
});

test("each drawn thing of the lab has a place and a size, and a sign stands on its sheet", () => {
  for (const [view, spread] of VIEWS)
    for (const { name, scene } of trials) {
      const { at } = open(scene, view, spread);
      for (const t of times(scene)) {
        const things = at(t);
        for (const [key, { position, scale, material }] of things) {
          assert.ok([...position, ...scale, material.opacity].every(Number.isFinite), `${name} ${key} at ${t}`);
          const [mark, sheet] = [key.split(" ")[0], key.replace(/^\w+ /, "")];
          if (["hung", "same"].includes(mark)) assert.ok([...things].some(([other, { position: near }]) => other.startsWith(sheet) && near.distanceTo(position) < 1.9), `${name} ${key} at ${t}`);
        }
      }
    }
});

test("no thing is drawn almost flat: its normals would leave the range of the graphics card and turn the page black", () => {
  const STEP = 0.8 / 120;
  for (const { herd: settings, ...scene } of [scenes[0], scenes[2], trials[5].scene]) {
    const { at } = open({ ...scene, herd: settings });
    for (let t = 0; t < settings.length; t += STEP) for (const [name, { scale: { x, y, z } }] of at(t)) assert.ok(Math.min(x, y) >= 0.01 * z, `${name} at ${t}`);
  }
});

test("a timeout shows its cross over the empty place for half a second, and two signs of one card stand apart", () => {
  const { diorama, at } = open(trials.find(({ name }) => name === "database stop").scene);
  const crosses = Array.from({ length: 100 }, (_, i) => at(6.2 + i / 80).get("expired 0")?.scale.x ?? 0);
  assert.ok(crosses.filter((size) => size > 0.6).length >= 32);
  const place = diorama.herd.ways.at(diorama.herd.ways.bay(0, 0), new THREE.Vector3());
  assert.ok(at(6.8).get("expired 0").position.distanceTo(place) < 1);
  for (const [view, spread] of VIEWS) {
    const { at: both } = open(trials.find(({ name }) => name === "database one").scene, view, spread);
    const things = both(12);
    assert.ok(things.get("hung list 0").position.distanceTo(things.get("same list 0").position) > 0.7, `${view} ${spread}`);
  }
});

test("a sign on amber has a contrast of 3 to 1 in both themes, in the scene and in the legend", () => {
  const css = readFileSync(new URL("../web/style.css", import.meta.url), "utf8");
  const legend = css.match(/\.key:is\(\.same, \.hung\) i \{[^}]*--sign-glyph: (#\w+)/)[1];
  const { glyphs } = open(scenes[0]).diorama.herd.stage.set;
  for (const theme of ["light", "dark"]) {
    kit.setTheme(theme);
    for (const ink of [glyphs.same, glyphs.hung, legend]) assert.ok(contrast(ink, kit.look.again) > 3, `${ink} ${theme}`);
  }
});

test("four places are four small bays, their sheets do not cover each other, and two places come back", () => {
  const { diorama, show, at } = open(trials.find(({ name }) => name === "cache places").scene);
  const { model } = diorama.models.get("db");
  const xs = () => Object.entries(model.spots).filter(([name]) => name.startsWith("bay")).map(([, [x]]) => x);
  assert.deepEqual([xs().length, model.room], [4, 0.72]);
  const sheets = [...at(5.95)].filter(([name]) => /^list [2-4]( ask)?$/.test(name)).map(([, thing]) => thing.position.clone());
  assert.ok(sheets.length >= 3);
  const apart = sheets.flatMap((one, i) => sheets.slice(i + 1).map((other) => one.distanceTo(other))).filter((gap) => gap > 0.6);
  assert.ok(Math.min(...apart) > 1);
  show(scenes[0]);
  assert.equal(diorama.models.get("db").model, model);
  assert.deepEqual([xs().slice(0, 2), model.room], [[-0.98, 0.98], 1]);
});

test("a sheet in the left bay covers no card on the rail, and a card in the row covers no podium", () => {
  for (const spread of [1, "flat"]) {
    const { at } = open(scenes[0], "front", spread);
    const things = at(8.9);
    const [left, right, waits] = ["list 4 ask", "list 5 ask", "order 8"].map((name) => box(things.get(name)));
    for (const name of ["list 0", "list 2", "list 3", "list 6"]) if (things.has(name)) assert.ok(shared(left, box(things.get(name))) < 0.02, `${name} ${spread}`);
    assert.equal(shared(waits, left) + shared(waits, right), 0);
  }
  const { at } = open(scenes[3]);
  const things = at(4.6);
  for (const bay of ["own 41", "own 42"]) for (const row of ["own 43", "own 44", "order 0"]) assert.equal(shared(box(things.get(bay)), box(things.get(row))), 0, `${bay} ${row}`);
});

test("in each view the four slots, the three spots of the bench and of the ledge hold cards that do not cover each other", () => {
  for (const [view, spread] of VIEWS) {
    const { at: rail } = open(scenes[3], view, spread);
    const { at: ledge } = open(scenes[1], view, spread);
    const rows = [["own 41", "own 42", "own 43", "own 44"].map((name) => rail(0.5).get(name)), ["own 43", "own 44", "order 0"].map((name) => rail(4.6).get(name)), ["list 3 ask", "list 4 ask", "list 5 ask"].map((name) => ledge(6.3).get(name))];
    for (const row of rows.map((things) => things.map((thing) => thing.position.clone()))) row.slice(1).forEach((spot, i) => assert.ok(spot.distanceTo(row[i]) > 1, `${view} ${spread}`));
  }
});

test("a scene that opens paused draws its still picture", () => {
  for (const scene of scenes) {
    const { diorama } = open(scene, "front", 1, true);
    assert.ok(diorama.herd.stage.things.children.some(({ visible, name }) => visible && /^(list|own|order) \d/.test(name)));
  }
});

test("the ledge stands only in steps 2 and 3, and the groove has the length of the times of its step", () => {
  const { diorama, show } = open(scenes[0]);
  const stands = scenes.map((scene) => {
    show(scene);
    const { model } = diorama.models.get("cache");
    return [Math.round(model.long * 100) / 100, model.shell.children.filter(({ visible }) => visible).length];
  });
  assert.deepEqual(stands.map(([long]) => long), [1.5, 1.5, 3, 0]);
  assert.equal(stands[1][1] - stands[0][1], 1);
});

test("a lesson with another form of the same shape builds its own model", () => {
  const { diorama, show } = open(scenes[0]);
  const spots = (id) => Object.keys(diorama.models.get(id).model.spots ?? {}).join();
  const own = [spots("buyers"), spots("db")];
  show(calls[0]);
  assert.notEqual(spots("buyers"), own[0]);
  show(outbox);
  assert.notEqual(spots("db"), own[1]);
  show(scenes[0]);
  assert.deepEqual([spots("buyers"), spots("db")], own);
});

test("a spread of another lesson gives each layout a real place", () => {
  for (const { steps } of lessons) for (const view of ["front", "iso"]) for (const spread of ["flat", "beside"]) for (const { x, y } of layout(steps[0].scene, view, spread).values()) assert.ok(Number.isFinite(x + y));
  assert.deepEqual([framing(scenes[0], "front").spreads, framing(scenes[0], "iso").spreads], [[1, "flat"], [1]]);
});

test("each mark of the legend, each total and each row of a card has its words", () => {
  for (const lang of ["pl", "en"])
    for (const { entities, herd } of scenes) {
      for (const name of herd.legend) assert.ok(UI[lang].legend[name] && UI[lang].brief[name], name);
      for (const name of herd.totals) assert.ok(UI[lang].stats[name], name);
      for (const { rows } of entities) for (const name of rows) assert.ok(UI[lang].card[name], name);
    }
});

test("a query builds its podium in the bay: third, second, first, with no time before the end", () => {
  const { at } = open(scenes[0]);
  const enters = 3.4;
  const built = (t) => at(t).get("list 2");
  const sunk = [0.5, 1.5, 2.5, 2.95].map((age) => [...built(enters + age).morphTargetInfluences]);
  const [second, first, third] = [0, 1, 2].map((i) => sunk.map((shares) => shares[i]));
  assert.deepEqual([third[0] < 1, second[0], first[0]], [true, 1, 1]);
  assert.deepEqual([third[1], second[1] < 1, first[1]], [0, true, 1]);
  assert.deepEqual([third[2], second[2], first[2] < 1], [0, 0, true]);
  assert.ok(first[3] < 0.05);
  const name = (t) => JSON.parse(built(t).material.userData.face.split("|")[1]).name;
  assert.deepEqual([name(6.3), name(6.6)], [null, "12:01"]);
});

test("the cache has light only over a fresh list", () => {
  const lamp = (scene, t) => {
    const { diorama, at } = open(scene);
    at(t);
    let light = 0;
    diorama.models.get("cache").model.group.traverse(({ material }) => (light = Math.max(light, material?.emissiveIntensity === 1 && material.color?.getHex() === 0 ? material.emissive.g : 0)));
    return light;
  };
  const [full, empty, old] = [lamp(scenes[0], 1), lamp(scenes[0], 5), lamp(scenes[2], 5)];
  assert.ok(full > 0.5);
  assert.equal(empty, 0);
  assert.ok(old < full / 5);
});

test("a thing moves, comes and goes with no jump in one frame", () => {
  const PACE = 0.8 / 60;
  const kind = (name) => (name.endsWith("ask") ? "ask" : name.replace(/ .*/, "").replace(/shelf|refresh/, "list"));
  [...scenes, ...trials.map(({ scene }) => scene)].forEach((scene, i) => {
    const { at } = open(scene);
    const shown = (t) => [...at(t).values()].filter(({ name }) => !/^(wait|life|gone)/.test(name)).map((thing) => ({ kind: kind(thing.name), spot: thing.position.clone(), seen: thing.material.opacity * thing.scale.y * (1 - Math.min(...(thing.morphTargetInfluences ?? [0]))) }));
    const alone = (things, others) => things.filter(({ kind, spot, seen }) => seen > 0.4 && !others.some((other) => other.kind === kind && other.spot.distanceTo(spot) < 0.9));
    let before = shown(0);
    for (let t = PACE; t < scene.herd.length - 0.3; t += PACE) {
      const now = shown(t);
      assert.deepEqual([...alone(now, before), ...alone(before, now)].map(({ kind, seen }) => `${kind} ${seen.toFixed(2)} at ${t.toFixed(2)} of scene ${i + 1}`), []);
      before = now;
    }
  });
});
