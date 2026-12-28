import assert from "node:assert/strict";
import { test } from "node:test";
import { scenes as labScenes } from "./choices.mjs";
import "./three.mjs";

const THREE = await import("three");
const { GLYPHS } = await import("../web/icons.js");
const { ceramic, setTheme } = await import("../web/kit.js");
const { MODELS } = await import("../web/models.js");
const { layout } = await import("../web/layout.js");
const { nearest } = await import("../web/ports.js");
const { lessons } = await import("./lessons.mjs");

const scenes = lessons.flatMap((lesson) => lesson.steps.map((step) => step.scene));
const outbox = lessons.find(({ id }) => id === "transactional-outbox").steps.map((step) => step.scene);
const find = (scene, id) => scene.entities.find((entity) => entity.id === id);

function build(entity, state) {
  const model = MODELS[entity.kind](entity);
  model.dress?.(entity, "pl");
  model.setState(state);
  model.tick(0.016, 0, 0);
  return model;
}

function picture({ group, tag }) {
  const parts = [];
  group.traverseVisible(({ isMesh, position, rotation, material }) => {
    if (isMesh) parts.push([...position.toArray(), rotation.x, rotation.y, rotation.z, ...[material].flat().flatMap((one) => [one.color.getHex(), one.emissive?.getHex(), one.emissiveIntensity, one.clearcoat])]);
  });
  return [tag.root.dataset.state, parts];
}

test("each kind of the lessons has a shape and an icon", () => {
  for (const { kind } of scenes.flatMap((scene) => scene.entities)) assert.ok(MODELS[kind] && GLYPHS[kind], kind);
});

for (const id of ["service", "relay", "warehouse"]) {
  const entity = find(outbox[3], id);

  test(`${id}: no state is the running state, and the broken state looks different`, () => {
    assert.deepEqual(picture(build(entity)), picture(build(entity, "ok")));
    assert.notDeepEqual(picture(build(entity, "down")), picture(build(entity, "ok")));
  });

  test(`${id}: a broken shape darkens no other shape`, () => {
    const white = () => [ceramic.color.getHex(), ceramic.clearcoat];
    const before = white();
    build(entity, "down");
    assert.deepEqual(white(), before);
  });

  test(`${id}: no light of the broken shape is green`, () => {
    build(entity, "down").group.traverseVisible(({ isMesh, material }) => {
      if (isMesh && ![undefined, 0, 0xffffff].includes(material.emissive?.getHex())) assert.ok(material.emissive.r > material.emissive.g);
    });
  });

  test(`${id}: the broken picture holds in a pause and goes with the repair`, () => {
    const model = build(entity, "down");
    const broken = picture(model);
    for (let i = 0; i < 60; i++) model.tick(0.05, 0, 0);
    assert.deepEqual(picture(model), broken);
    model.setState("ok");
    model.tick(0.016, 0, 0);
    assert.deepEqual(picture(model), picture(build(entity)));
  });

  test(`${id}: the shock follows its age and ends in the broken picture`, () => {
    const model = build(entity, "down");
    const rest = picture(model);
    model.shock({ broke: 0.1, back: -3 });
    model.tick(0.016, 0, 0);
    assert.notEqual(model.shell.rotation.x, 0);
    model.shock({ broke: 2, back: -1 });
    model.tick(0.016, 0, 0);
    assert.deepEqual(picture(model), rest);
  });
}

for (const id of ["service", "relay"])
  test(`${id}: a shelf light follows its level and is dark in a broken shape`, () => {
    const entity = find(outbox[1], id);
    const model = build(entity);
    const name = id === "service" ? "row" : "left";
    const before = picture(model);
    model.light(name, 1);
    model.tick(0.016, 0, 0);
    assert.notDeepEqual(picture(model), before);
    model.setState("down");
    model.tick(0.016, 0, 0);
    assert.deepEqual(picture(model), picture(build(entity, "down")));
  });

test("the list keeps its light and its numbers in a broken warehouse", () => {
  const faces = (state) => {
    const model = build(find(outbox[3], "warehouse"), state);
    model.read([1, 2], null);
    return model.pickables.filter(({ material }) => material.map).map(({ material }) => [material.userData.face, material.color.getHex(), material.emissive?.getHex(), material.emissiveIntensity]);
  };
  assert.deepEqual(faces("down"), faces("ok"));
});

test("a consumer with two variants names the present one beside its name, and another consumer has no such text", () => {
  const { createElement } = document;
  const made = [];
  document.createElement = (tag) => {
    made.push(createElement(tag));
    return made.at(-1);
  };
  const { read, dress } = build(find(outbox[3], "warehouse"));
  document.createElement = createElement;
  const words = made.find(({ className }) => className === "state variant");
  const seen = [false, true].map((second) => (read([], null, { second }), words.textContent));
  assert.deepEqual([seen, words.hidden], [["2 commity", "1 commit"], false]);
  dress(find(outbox[2], "warehouse"), "pl");
  read([], null, { second: false });
  assert.deepEqual([words.textContent, words.hidden], ["", true]);
});

test("the list draws a dashed edge only for an open number, and brighter edges on each cell when it is asked", () => {
  const strokes = (facts) => {
    const seen = { dashes: 0, bright: 0, digits: [] };
    let dash = [];
    const { getContext } = document.createElement("canvas");
    const own = Object.assign(getContext(), {
      setLineDash: (next) => (dash = next),
      stroke: () => own.strokeStyle === "#ffffff" && (dash.length ? seen.dashes++ : seen.bright++),
      fillText: (text) => seen.digits.push(text),
    });
    const { createElement } = document;
    document.createElement = (tag) => Object.assign(createElement(tag), { getContext: () => own });
    const model = build(find(outbox[3], "warehouse"));
    document.createElement = createElement;
    Object.assign(seen, { dashes: 0, bright: 0, digits: [] });
    model.read([1], null, { open: 2, level: 0, asked: 0, pulse: 0, ...facts });
    return [seen.dashes, seen.bright, seen.digits.slice(1).join()];
  };
  assert.deepEqual(strokes({}), [0, 0, "1"]);
  assert.deepEqual(strokes({ level: 1 }), [1, 0, "1,2"]);
  assert.deepEqual(strokes({ asked: 1 }), [0, 3, "1"]);
  assert.deepEqual(strokes({ pulse: 1 }), [0, 1, "1"]);
});

test("the database shows the tables of its data, side by side and centred", () => {
  const [one, two] = [outbox[0], outbox[1]].map((scene) => build(find(scene, "db")));
  assert.equal(one.row("orders", 0)[0], 0);
  assert.ok(two.row("orders", 0)[0] < 0);
  assert.equal(two.row("orders", 0)[0], -two.row("outbox", 0)[0]);
  assert.ok(two.row("orders", 1)[2] > two.row("orders", 0)[2]);
});

test("the orders table makes room before the outbox table rises", () => {
  const db = build(find(outbox[0], "db"));
  db.dress(find(outbox[1], "db"), "pl");
  const goal = build(find(outbox[1], "db"));
  assert.deepEqual(db.outline, goal.outline);
  const low = db.row("outbox", 0)[1];
  let steps = 0;
  assert.equal(db.settled(), false);
  while (db.tick(0.05)) {
    if (++steps === 10) assert.equal(db.row("outbox", 0)[1], low);
    assert.ok(steps < 60);
  }
  assert.equal(db.settled(), true);
  for (const id of ["orders", "outbox"]) assert.deepEqual(db.row(id, 0), goal.row(id, 0));
});

test("a second dress with the same data does not start a motion again", () => {
  const db = build(find(outbox[0], "db"));
  db.dress(find(outbox[1], "db"), "pl");
  for (let i = 0; i < 6; i++) db.tick(0.05);
  const before = db.row("orders", 0);
  db.dress(find(outbox[1], "db"), "en");
  assert.deepEqual(db.row("orders", 0), before);
  assert.equal(db.tick(0.05), true);
  assert.notDeepEqual(db.row("orders", 0), before);
});

test("only a warehouse with a board in its data has the list board and the ledge", () => {
  const [plain, listed] = [outbox[1], outbox[2]].map((scene) => build(find(scene, "warehouse")));
  const reach = ({ outline }, axis, side) => side * Math.max(...outline.map((point) => side * point[axis]));
  assert.ok(reach(listed, "y", 1) > reach(plain, "y", 1) + 1);
  assert.ok(reach(listed, "x", -1) < reach(plain, "x", -1) - 1);
  assert.ok(listed.tag.object.position.y > reach(listed, "y", 1));
});

test("the name of a shape rides on its board or its plate, and the camera frames its final place", () => {
  const pair = (id, step) => [outbox[1], outbox[step - 1]].map((scene) => find(scene, id));
  for (const [plain, raised] of [pair("warehouse", 3), pair("relay", 5)]) for (const [from, to] of [[plain, raised], [raised, plain]]) {
    const model = build(from);
    const goal = build(to).tag.object.position.y;
    model.dress(to, "pl");
    assert.equal(model.top.y, goal);
    let before = model.tag.object.position.y;
    while (model.tick(0.016, 0, 0)) {
      const { y } = model.tag.object.position;
      assert.ok(Math.abs(y - before) < 0.1);
      before = y;
    }
    assert.ok(Math.abs(before - goal) < 1e-9);
  }
});

test("only a service with a shelf in its data holds the envelope beside it", () => {
  const right = ({ outline }) => Math.max(...outline.map(({ x }) => x));
  const [own, without] = [outbox[0], outbox[1]].map((scene) => build(find(scene, "service")));
  assert.ok(right(own) > own.spots.message[0] && right(without) < own.spots.message[0] + 0.3);
});

test("a wire joins the ports that face each other in both views", () => {
  const ends = (scene, view, from, to) => {
    const places = layout(scene, view);
    return nearest([from, to].map((id) => {
      const { x, y, turn } = places.get(id);
      return { model: build(find(scene, id)), spot: new THREE.Vector3(x, 0, y), turn };
    }));
  };
  for (const view of ["front", "iso"]) {
    const direct = ends(outbox[0], view, "service", "broker");
    assert.ok(direct[0][0] > 0 && direct[1][0] < 0 && direct[1][2] > 0, view);
    const [save, front] = ends(outbox[1], view, "service", "db");
    assert.ok(save[2] < 0 && front[0] === 0 && front[2] > 0, view);
    const [out, taken] = ends(outbox[1], view, "db", "relay");
    assert.ok(out[0] > 0 && taken[0] < 0, view);
    const [sent] = ends(outbox[1], view, "relay", "broker");
    assert.ok(sent[0] > 0, view);
    const [exit, door] = ends(outbox[1], view, "broker", "warehouse");
    assert.ok(exit[2] < 0 && door[2] > 0 && exit[0] === door[0], view);
  }
});

test("a theme change keeps the state of a shape", () => {
  const entity = find(outbox[1], "relay");
  const model = build(entity, "down");
  const dark = picture(model);
  setTheme("light");
  model.tick(0.016, 0, 0);
  assert.equal(model.tag.root.dataset.state, "down");
  assert.notDeepEqual(picture(model), dark);
  setTheme("dark");
  model.tick(0.016, 0, 0);
  assert.deepEqual(picture(model), dark);
});

test("only a relay that asks for a number has the plate, and the plate stays under the floor until it rises", () => {
  const [plain, asking] = [outbox[1], outbox[4]].map((scene) => find(scene, "relay"));
  const high = ({ outline }) => Math.max(...outline.map(({ y }) => y));
  const model = build(plain);
  assert.ok(high(build(asking)) > high(model) + 1.5);
  assert.ok(build(asking).tag.object.position.y > high(build(asking)));
  const shown = () => {
    let count = 0;
    model.group.traverseVisible(({ isMesh }) => (count += Boolean(isMesh)));
    return count;
  };
  const bare = shown();
  model.dress(asking, "pl");
  assert.equal(shown(), bare + 2);
  assert.equal(model.settled(), false);
  while (model.tick(0.05, 0, 0));
  model.dress(plain, "pl");
  while (model.tick(0.05, 0, 0));
  assert.equal(shown(), bare);
});

test("the plate shows the number, and the pause cell only with the rule", () => {
  const plate = (facts) => {
    const words = [];
    const colours = [];
    const { getContext } = document.createElement("canvas");
    const pen = Object.assign(getContext(), { fillText: (text) => words.push(text), fill: () => colours.push(pen.fillStyle) });
    const { createElement } = document;
    document.createElement = (tag) => Object.assign(createElement(tag), { getContext: () => pen });
    const model = build(find(outbox[4], "relay"));
    document.createElement = createElement;
    words.length = colours.length = 0;
    model.read({ last: 1, rule: 0, waits: false, flash: 0, ...facts });
    return [words.at(-1), colours.length, colours.includes("#ffa53d")];
  };
  assert.deepEqual(plate({ last: 2 }), ["> 2", 2, false]);
  assert.deepEqual(plate({ last: 102, rule: 1 }), ["> 102", 3, false]);
  assert.deepEqual(plate({ last: 2, rule: 1, waits: true }), ["> 2", 3, true]);
});

test("the plate has the title of the language, starts at 0 when it comes, and goes calm when it leaves", () => {
  const [plain, asking] = [outbox[1], outbox[4]].map((scene) => find(scene, "relay"));
  const model = build(asking);
  const plate = () => model.pickables.map(({ material }) => material.userData.face).filter(Boolean).map((face) => JSON.parse(face.split("|")[1])).at(-1);
  model.read({ last: 2, rule: 1, waits: true, flash: 1 });
  model.dress(asking, "en");
  assert.deepEqual(plate(), { label: asking.asks.en, last: 2, waits: true, rule: 1, flash: 1 });
  model.dress(plain, "en");
  assert.deepEqual(plate(), { label: asking.asks.en, last: 2, waits: false, rule: 1, flash: 0 });
  model.dress(asking, "pl");
  assert.deepEqual(plate(), { label: asking.asks.pl, last: 0, waits: false, rule: 0, flash: 0 });
});

test("each shape of the lab keeps its height in every choice, so the camera stays", () => {
  const { lab } = lessons.find(({ id }) => id === "transactional-outbox");
  const heights = Object.values(labScenes(lab)).map(({ entities }) => entities.map((entity) => [entity.id, build(entity).top.y]));
  assert.equal(heights.length, 12);
  const tallest = new Map(heights.flat());
  for (const [id, height] of heights.flat()) assert.equal(height, tallest.get(id), id);
});

test("the list board keeps its title while it goes down", () => {
  const [plain, listed] = [outbox[1], outbox[2]].map((scene) => find(scene, "warehouse"));
  const model = build(listed);
  const title = () => model.pickables.map(({ material }) => material.userData.face).filter((face) => face?.includes("numbers")).map((face) => JSON.parse(face.split("|")[1]).label);
  assert.deepEqual(title(), ["przetworzone"]);
  model.dress(plain, "pl");
  assert.deepEqual(title(), ["przetworzone"]);
});
