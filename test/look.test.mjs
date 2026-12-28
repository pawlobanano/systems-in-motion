import assert from "node:assert/strict";
import { test } from "node:test";
import { scenes } from "./choices.mjs";
import "./three.mjs";

const THREE = await import("three");
const { layout } = await import("../web/layout.js");
const { setTheme } = await import("../web/kit.js");
const { Look } = await import("../web/look.js");
const { MARKS } = await import("../web/marks.js");
const { MODELS } = await import("../web/models.js");
const { Story } = await import("../web/story.js");
const { default: lesson } = await import("../web/lessons/transactional-outbox.js");

const FRAME = 1 / 60;
const PACE = 0.8;
const steps = lesson.steps.map(({ scene }) => scene);

function stage(step, view = "front") {
  const scene = step.story ? step : steps[step - 1];
  const places = layout(scene, view);
  const models = new Map();
  for (const entity of scene.entities) {
    const model = MODELS[entity.kind](entity);
    const { x, y, turn } = places.get(entity.id);
    model.dress?.(entity, "pl");
    model.group.position.set(x, 0, y);
    model.group.rotation.y = turn;
    model.group.updateMatrixWorld(true);
    models.set(entity.id, model);
  }
  const world = new THREE.Scene();
  const look = new Look(world, (id) => models.get(id), () => {});
  const story = new Story(scene, { ready: () => true, paused: () => false, state() {}, pose: (pose) => look.draw(pose) });
  const shown = () => {
    const things = new Map();
    world.traverse((thing) => thing.name && thing.visible && things.set(thing.name, thing));
    return things;
  };
  const swarms = () => world.children.filter((thing) => thing.isInstancedMesh && thing.visible).length;
  return {
    scene, models, world, look, shown, swarms,
    length: scene.story.length,
    frames: Math.round((scene.story.length / PACE) * 60),
    tick: () => story.tick(FRAME),
    at(t) {
      story.time = t;
      story.tick(0);
      return [...shown().keys()].sort().join(" ");
    },
  };
}

const STEPS = [1, 2, 3, 4, 5];
const scene = (test, setting, crash = "after") => lesson.lab.step({ test, [test]: setting, crash }).scene;
const choice = (...picked) => stage(scene(...picked));
const LAB = Object.values(scenes(lesson.lab));
const clamps = (show, t) => show.at(t).split(" ").filter((name) => /^(left|right)/.test(name)).join(" ");
const face = ({ material }) => JSON.parse(material.userData.face.split("|")[1]);
const picture = ({ shown }) => [...shown()].map(([name, thing]) => [name, ...thing.position, ...thing.scale, thing.rotation.x, thing.material.opacity, thing.material.userData.face]);

const MOMENTS = {
  1: [
    [0.4, "mail0 orders0"],
    [1.65, "left mail0 orders0 right"],
    [3.3, "mail0 orders0"],
    [4.8, "orders0 parcel0"],
    [7.3, "left mail1 mail1cross orders0 orders1 parcel0 right"],
    [9, "gap1 mail1cross orders0 orders1 parcel0"],
    [11, "gap1 orders0 orders1 parcel0"],
  ],
  2: [
    [0.4, "orders0 outbox0 tray0"],
    [1.75, "leftBoth orders0 outbox0 rightBoth"],
    [3, "mail0 orders0 outbox0"],
    [4.2, "mail0 orders0 outbox0 record0"],
    [7.1, "leftBoth orders0 orders1 outbox0 outbox1 parcel0 rightBoth"],
    [8, "mail1 orders0 orders1 outbox0 outbox1 parcel0"],
    [11, "orders0 orders1 outbox0 outbox1 parcel0 parcel1"],
  ],
  3: [
    [1.6, "leftBoth orders0 outbox0 rightBoth"],
    [2.3, "mail0 orders0 outbox0"],
    [3.2, "mail0 orders0 outbox0 record0"],
    [4.2, "mail0 orders0 outbox0 record0cross"],
    [5.5, "orders0 outbox0 parcel0 record0cross"],
    [6.6, "mail0 mail0same mail0twin orders0 outbox0 parcel0"],
    [8.8, "mail0 mail0same mail0twin orders0 outbox0 parcel0"],
    [10.8, "mail0 mail0same mail0twin orders0 outbox0 parcel0"],
  ],
  4: [
    [0.4, "kept0 orders0 outbox0 slot0"],
    [0.9, "kept0 mail0 orders0 outbox0 slot0"],
    [1.6, "kept0 orders0 outbox0 parcel0 slot0"],
    [2.05, "kept0 leftParcel orders0 outbox0 parcel0 rightParcel slot0"],
    [4.2, "kept0 orders0 outbox0 parcel0 slot0"],
    [5.9, "kept0 mail0 mail0same mail0twin orders0 outbox0 parcel0 slot0"],
    [7.05, "kept0 leftParcel orders0 outbox0 parcel0 parcel1 parcel1same rightParcel slot0"],
    [8.65, "kept0 leftNumber orders0 outbox0 parcel0 parcel1 parcel1same rightNumber slot0"],
    [9.9, "ack0 kept0 orders0 outbox0 parcel0 parcel1 parcel1same slot0"],
    [10.1, "ack0 kept0 orders0 outbox0 parcel0 parcel1 parcel1same slot0"],
    [10.9, ""],
    [13.05, "kept0 leftTall orders0 outbox0 parcel0 rightTall slot0"],
    [14.9, "kept0 orders0 outbox0 parcel0 slot0"],
    [16.9, "kept0 mail0 mail0same mail0twin orders0 outbox0 parcel0 slot0"],
    [19.4, "mail0 mail0same mail0twin orders0 outbox0 parcel0"],
  ],
  5: [
    [0.4, "line orders0 outbox0 tray0"],
    [0.8, "line orders0 orders1 outbox0 outbox1 tray0 tray1"],
    [1.9, "line orders0 orders1 outbox0 outbox1"],
    [2.55, "leftBoth line orders0 orders1 outbox0 outbox1 rightBoth"],
    [3.3, "light1 line mail1 orders0 orders1 outbox0 outbox1"],
    [4.2, "line mail1 orders0 orders1 outbox0 outbox1"],
    [6.8, "empty line orders0 orders1 outbox0 outbox1 parcel1"],
    [8, "gap0 line orders0 orders1 outbox0 outbox1 parcel1"],
    [9.06, ""],
    [12.3, "line orders0 orders1 outbox0 outbox1"],
    [14.35, "light0 light1 line mail0 orders0 orders1 outbox0 outbox1"],
    [17.8, "line orders0 orders1 outbox0 outbox1 parcel0 parcel1"],
  ],
};

for (const [step, moments] of Object.entries(MOMENTS))
  test(`step ${step}: each moment shows its things and no other`, () => {
    const show = stage(step);
    for (const [t, names] of moments) assert.equal(show.at(t), names, `t ${t}`);
  });

test("the same pose gives the same picture, in any order", () => {
  for (const step of STEPS) {
    const show = stage(step);
    const times = [0.3, 1.1, 2.9, 4.3, 7.4, 8.8];
    const first = times.map((t) => (show.at(t), picture(show)));
    for (const i of [4, 1, 5, 0, 3, 2]) {
      show.at(times[i]);
      assert.deepEqual(picture(show), first[i], `step ${step} t ${times[i]}`);
    }
  }
});

test("no pose leaves nothing, and the pool does not grow when a story plays again", () => {
  for (const step of STEPS) {
    const show = stage(step);
    const count = () => {
      let all = 0;
      show.world.traverse(() => all++);
      return all;
    };
    const plays = () => {
      show.at(0);
      for (let i = 0; i < show.frames; i++) show.tick();
      return count();
    };
    const once = plays();
    assert.deepEqual([plays(), plays()], [once, once]);
    show.at(7.3);
    show.look.draw(null);
    assert.equal(show.shown().size + show.swarms(), 0);
  }
});

for (const view of ["front", "iso"])
  test(`${view}: nothing jumps in a whole story and at its end`, () => {
    for (const step of [...STEPS, ...LAB]) {
      const show = stage(step, view);
      const lost = new Set(show.scene.story.orders.flatMap(({ sends }, i) => (sends.some(({ lost }) => lost) ? [`mail${i}`] : [])));
      let before = new Map();
      for (let i = 0; i < show.frames + 30; i++) {
        show.tick();
        const now = new Map([...show.shown()].map(([name, thing]) => [name, { at: thing.position.clone(), opacity: thing.material.opacity, length: thing.scale.z, n: thing.material.userData.face && face(thing).n }]));
        for (const [name, { at, opacity, length, n }] of now) {
          const old = before.get(name);
          if (!old && /light|empty/.test(name)) assert.ok(length < 0.3, `step ${step}: ${name} pops in with ${length}`);
          else if (!old) assert.ok(opacity < 0.2 || /cross/.test(name), `step ${step}: ${name} pops in with ${opacity}`);
          else if (old.n === n) assert.ok(at.distanceTo(old.at) < 0.4, `step ${step}: ${name} jumps by ${at.distanceTo(old.at)}`);
        }
        for (const [name, { opacity }] of before) if (!now.has(name)) assert.ok(opacity < 0.2 || /tray|record/.test(name) || lost.has(name), `step ${step}: ${name} pops out with ${opacity}`);
        before = now;
      }
    }
  });

for (const view of ["front", "iso"])
  test(`${view}: an envelope, a check mark and an ack go through no wall and no parcel`, () => {
    const ray = new THREE.Raycaster();
    const [from, to] = [new THREE.Vector3(), new THREE.Vector3()];
    for (const step of STEPS) {
      const show = stage(step, view);
      const walls = [...show.models.values()].flatMap(({ pickables }) => pickables);
      for (let i = 0; i < show.frames; i += 3) {
        const t = (i / show.frames) * show.length;
        show.at(t);
        show.world.updateMatrixWorld(true);
        const things = show.shown();
        for (const [name, thing] of things) {
          if (!/^(mail|record|ack)\d$/.test(name) || thing.material.opacity < 0.9 || thing.rotation.x < -1) continue;
          const own = things.get(`parcel${name.at(-1)}`);
          const parcels = [...things].filter(([other, mesh]) => /^parcel\d$/.test(other) && (mesh !== own || things.has("mail0twin"))).map(([, mesh]) => mesh);
          const [w, h] = name.startsWith("mail") ? [0.54, 0.34] : name.startsWith("ack") ? [0.44, 0.2] : [0.25, 0.22];
          for (const [a, b] of [[[-w, -h], [w, -h]], [[w, h], [-w, h]], [[-w, h], [-w, -h]], [[w, -h], [w, h]]]) {
            from.set(...a, 0).applyMatrix4(thing.matrixWorld);
            to.set(...b, 0).applyMatrix4(thing.matrixWorld).sub(from);
            ray.far = to.length();
            ray.set(from, to.normalize());
            const hit = ray.intersectObjects([...walls, ...parcels], false)[0];
            assert.ok(!hit, `step ${step} t ${t.toFixed(2)}: ${name} is in ${hit?.object.name || hit?.object.userData.entity}`);
          }
        }
      }
    }
  });

test("one number is on one row in each table, and on an envelope or a parcel, never on both", () => {
  for (const step of [1, 2]) {
    const show = stage(step);
    for (let i = 0; i < show.frames; i++) {
      show.tick();
      const solid = [...show.shown()].filter(([name, thing]) => /^(orders|mail|parcel)\d$/.test(name) && thing.material.opacity > 0.6).map(([name, thing]) => `${name.startsWith("orders") ? "row" : "thing"} ${face(thing).n}`);
      assert.equal(new Set(solid).size, solid.length, solid.join());
    }
  }
});

test("both rows of an order turn solid in the same frame, and only the row of the outbox is recorded", () => {
  const show = stage(2);
  const rows = (t) => (show.at(t), ["orders0", "outbox0"].map((name) => face(show.shown().get(name))));
  assert.deepEqual(rows(1.69).map(({ open }) => open), [true, true]);
  assert.deepEqual(rows(1.71).map(({ open }) => open), [false, false]);
  assert.deepEqual(rows(4.49).map(({ sent }) => sent), [false, false]);
  assert.deepEqual(rows(4.51).map(({ sent }) => sent), [false, true]);
});

test("what a broken shape holds turns red and stays in pieces until the shape is back", () => {
  for (const [step, name, broke, lost, back] of [[1, "mail1", 7, 7.4, 10.5], [3, "record0", 3.3, 3.6, 5.8]]) {
    const show = stage(step);
    const red = (t) => (show.at(t), face(show.shown().get(name)).lost);
    assert.ok(!red(broke) && red(broke + 0.2) && red(lost + 0.05));
    show.at(back - 0.5);
    assert.ok(!show.shown().has(name) && show.swarms() === 1);
    show.at(back + 0.05);
    assert.ok(!show.shown().has(`${name}cross`) && show.swarms() === 0);
  }
});

test("the broker keeps the envelope still until the ack fills its empty place, and then both fade", () => {
  const show = stage(4);
  const spot = (name, t) => (show.at(t), show.shown().get(name).position.clone());
  const level = (name, t) => (show.at(t), show.shown().get(name)?.material.opacity ?? 0);
  const home = spot("kept0", 0.5);
  for (const t of [0.9, 3.6, 6.8, 9.9]) assert.deepEqual(spot("kept0", t), home);
  assert.ok(spot("mail0", 0.51).distanceTo(home) < 0.11);
  assert.ok(spot("ack0", 10.01).distanceTo(spot("slot0", 10.01)) < 0.05);
  for (const name of ["kept0", "slot0", "ack0"]) assert.deepEqual([10.01, 10.19, 10.61].map((t) => level(name, t)), [1, 1, 0], name);
});

test("a write is dashed until its commit, two commits save two times, and one commit saves both in one frame", () => {
  const show = stage(4);
  const list = {};
  show.models.get("warehouse").read = (numbers, lit, facts) => Object.assign(list, { numbers, level: facts.level });
  const dashed = (t) => {
    show.at(t);
    return [...[...show.shown()].filter(([name]) => /^parcel\d$/.test(name)).map(([, thing]) => face(thing).open), list.level > 0.9, list.numbers.length];
  };
  assert.deepEqual([1.99, 2.01, 3, 6.99, 7.01, 8.59, 8.61].map(dashed), [
    [true, false, 0], [false, false, 0], [false, true, 0], [false, true, false, 0], [false, false, false, 0], [false, false, true, 0], [false, false, false, 1],
  ]);
  assert.deepEqual([12.99, 13.01].map(dashed), [[true, true, 1], [false, false, 2]]);
});

test("a crash fades the number that has no commit after the sparks, and takes no saved thing", () => {
  const show = stage(4);
  const list = {};
  show.models.get("warehouse").read = (numbers, lit, facts) => Object.assign(list, { numbers, level: facts.level });
  const level = (t) => (show.at(t), list.level);
  assert.equal(level(3.9), 1);
  assert.equal(show.shown().get("parcel0").material.opacity, 1);
  assert.ok(level(4.25) > 0.3 && level(4.25) < 0.7);
  assert.equal(level(4.51), 0);
  assert.equal(show.shown().get("parcel0").material.opacity, 1);
  for (const t of [14.3, 14.5, 15.2, 15.8]) {
    show.at(t);
    assert.deepEqual([show.shown().get("parcel0").material.opacity, list.numbers, list.level], [1, [1, 2], 0]);
  }
});

test("a crash fades a parcel that has no commit, and its = sign with it", () => {
  const show = stage(4);
  const draw = show.look.draw.bind(show.look);
  const taken = (gone) => {
    show.look.draw = (pose) => draw({ ...pose, orders: pose.orders.map((order) => ({ ...order, parcels: order.parcels.map((parcel, i) => (i ? { ...parcel, commit: -Infinity, gone } : parcel)) })) });
    show.at(7.5);
    return ["parcel0", "parcel1", "parcel1same"].map((name) => show.shown().get(name)?.material.opacity ?? 0);
  };
  const [before, middle, after] = [-0.1, 0.25, 0.51].map(taken);
  assert.deepEqual([before[0], middle[0], after], [1, 1, [1, 0, 0]]);
  for (const i of [1, 2]) assert.ok(middle[i] > 0.4 * before[i] && middle[i] < 0.6 * before[i]);
});

test("a commit gives one short pulse on each thing that it saves and on no other", () => {
  const show = stage(4);
  const list = {};
  show.models.get("warehouse").read = (numbers, lit, facts) => (list.pulse = facts.pulse);
  const pulses = (t) => {
    show.at(t);
    return [...[...show.shown()].filter(([name]) => /^parcel\d$/.test(name)).map(([, thing]) => face(thing).pulse > 0.9), list.pulse > 0.9];
  };
  assert.deepEqual([1.9, 2.05, 2.45, 7.05, 8.65, 13.05, 13.45].map(pulses), [[false, false], [true, false], [false, false], [false, true, false], [false, false, true], [true, true], [false, false]]);
});

test("the list is asked while a repeat stands at the door, also when it does not know the number", () => {
  const ask = (step, times) => {
    const show = stage(step);
    const seen = [];
    show.models.get("warehouse").read = (numbers, lit, { asked }) => seen.push([asked > 0.9, lit]);
    for (const t of times) show.at(t);
    return seen;
  };
  assert.deepEqual(ask(4, [1.3, 5.5, 5.9, 6.4, 16.5, 16.9, 17.9]), [[false, null], [false, null], [true, 1], [false, null], [false, null], [true, 2], [false, 2]]);
  assert.deepEqual(ask(3, [8.9]), [[false, 1]]);
});

test("the tall clamp stands outside the walls around the parcels and the list", () => {
  for (const view of ["front", "iso"]) {
    const show = stage(4, view);
    const warehouse = show.models.get("warehouse");
    const { places, cells } = warehouse.spots;
    const reach = (kind, t) => (show.at(t), ["left", "right"].map((side) => warehouse.group.worldToLocal(show.shown().get(side + kind).position.clone()).x));
    const [left, right] = reach("Tall", 13.1);
    assert.ok(left < -1.55 && Math.abs(left + right) < 1e-6);
    for (const [kind, t, middle] of [["Parcel", 2.1, places[0][0]], ["Parcel", 7.1, places[1][0]], ["Number", 8.7, cells[0]]]) {
      const [from, to] = reach(kind, t);
      assert.ok(Math.abs((from + to) / 2 - middle) < 1e-6, `${kind} ${t}`);
    }
  }
});

test("the repeat goes in on an arch over the edge of the floor", () => {
  const show = stage(4);
  const height = (t) => (show.at(t), show.shown().get("mail0").position.y);
  const [door, middle, inside] = [6.29, 6.45, 6.61].map(height);
  assert.ok(middle > (door + inside) / 2 + 0.05, [door, middle, inside].join());
});

test("the list is painted a few times in a story, not in each frame of a fade", () => {
  const show = stage(4);
  const { material } = show.models.get("warehouse").pickables.find(({ material }) => material.userData.face?.includes("numbers"));
  const faces = [];
  for (let t = 0; t < show.length; t += 0.01) {
    show.at(t);
    if (material.userData.face !== faces.at(-1)) faces.push(material.userData.face);
  }
  assert.ok(faces.length > 20 && faces.length < 120, String(faces.length));
});

test("the list lights the number of a repeated message only while the message is at the warehouse", () => {
  const show = stage(3);
  const lit = [];
  show.models.get("warehouse").read = (numbers, on) => lit.push(on);
  for (const t of [4.75, 8.6, 8.75, 9.5, 10.8]) show.at(t);
  assert.deepEqual(lit, [null, null, 1, 1, 1]);
});

test("the parcel, the missing number and the clamp belong to the place and the number of their order", () => {
  for (const [step, t, name, place] of [[1, 9, "parcel0", 0], [1, 9, "gap1", 1], [2, 11, "parcel1", 1]]) {
    const show = stage(step);
    show.at(t);
    const warehouse = show.models.get("warehouse");
    const thing = show.shown().get(name);
    const goal = warehouse.at(warehouse.spots.places[place]);
    assert.equal(face(thing).n, place + 1);
    assert.ok(Math.hypot(thing.position.x - goal.x, thing.position.z - goal.z) < 0.5, `step ${step}: ${name}`);
  }
  for (const [step, name] of [[1, "left"], [2, "leftBoth"]]) for (const [t, row] of [[1.75, "orders0"], [6.75, "orders1"]]) {
    const show = stage(step);
    show.at(t);
    const [jaw, tile] = [name, row].map((key) => show.models.get("db").group.worldToLocal(show.shown().get(key).position.clone()));
    assert.ok(Math.abs(jaw.z - tile.z) < 0.01, `step ${step}: ${name} is not at ${row}`);
  }
});

test("only the row of the outbox has an envelope, and a recorded row has its check mark", () => {
  const show = stage(2);
  show.at(3);
  assert.deepEqual(["orders0", "outbox0"].map((name) => face(show.shown().get(name)).message), [false, true]);
  const lines = [];
  const strokes = (facts) => {
    lines.length = 0;
    const pen = new Proxy({}, { get: (own, key) => own[key] ?? (key === "measureText" ? () => ({ width: 9 }) : key === "stroke" ? () => lines.push(pen.strokeStyle) : () => {}) });
    MARKS.draw.row(pen, MARKS.sizes.row, MARKS.inks.dark, { n: 1, message: true, open: false, boxed: true, ...facts });
    return lines.filter((colour) => colour === "#ffffff").length;
  };
  assert.deepEqual([strokes({ sent: false }), strokes({ sent: true })], [0, 1]);
  const count = (boxed) => (strokes({ sent: false, boxed }), lines.length);
  assert.equal(count(true) - count(false), 1);
});

test("an open parcel has a dashed edge and a dull body, and a saved one has neither", () => {
  const marks = (facts) => {
    const seen = { dashes: 0, fills: new Set() };
    const pen = new Proxy({}, {
      get: (own, key) => own[key] ?? { measureText: () => ({ width: 9 }), setLineDash: ([long]) => long && seen.dashes++, fillRect: () => seen.fills.add(pen.fillStyle) }[key] ?? (() => {}),
    });
    MARKS.draw.parcel(pen, MARKS.sizes.parcel, MARKS.inks.dark, { n: 1, open: false, pulse: 0, ...facts });
    return [seen.dashes, seen.fills.size];
  };
  assert.deepEqual([marks({}), marks({ pulse: 1 }), marks({ open: true })], [[0, 2], [0, 2], [1, 3]]);
});

test("the second outline of a repeated envelope stands behind it", () => {
  for (const view of ["front", "iso"]) {
    const show = stage(3, view);
    show.at(8.8);
    const local = (name) => show.models.get("warehouse").group.worldToLocal(show.shown().get(name).position.clone()).z;
    assert.ok(local("mail0twin") < local("mail0"));
  }
});

test("a shelf is lit while it holds or takes a thing", () => {
  const show = stage(2);
  const lit = (id, t) => {
    const levels = {};
    show.models.get(id).light = (name, level) => (levels[name] = level);
    show.at(t);
    return Object.keys(levels).filter((name) => levels[name] > 0.5).join();
  };
  assert.equal(lit("service", 0.4), "row");
  assert.equal(lit("relay", 3), "left");
  assert.equal(lit("relay", 3.5), "right");
  assert.equal(lit("relay", 4.7), "");
});

test("a crash shakes the shape and throws sparks, and both end", () => {
  const show = stage(2);
  const service = show.models.get("service");
  const shaken = (t) => (show.at(t), service.tick(0, 0), [service.shell.rotation.x !== 0, show.swarms() > 0]);
  assert.deepEqual(shaken(6.9), [false, false]);
  assert.deepEqual(shaken(7.1), [true, true]);
  assert.deepEqual(shaken(8.2), [false, false]);
  const later = stage(4);
  assert.deepEqual([3.3, 3.5, 4.6, 14.3, 14.5, 15.6].map((t) => (later.at(t), later.swarms())), [0, 1, 0, 0, 1, 0]);
});

test("a theme change draws the faces again", () => {
  const show = stage(1);
  const worn = () => (show.at(3), show.shown().get("orders0").material.userData.face);
  const dark = worn();
  setTheme("light");
  show.look.setTheme();
  assert.notEqual(worn(), dark);
  setTheme("dark");
  show.look.setTheme();
  assert.equal(worn(), dark);
});

test("the look prepares each kind of thing one time, before the first pose", () => {
  const models = new Map();
  const world = new THREE.Scene();
  const kinds = [];
  const look = new Look(world, (id) => models.get(id), () => world.traverse(({ name }) => name && kinds.push(name)));
  look.draw(null);
  look.draw(null);
  assert.deepEqual(kinds.sort(), [...Object.keys(MARKS.sizes), "kept", "fail", ...["", "Both", "Parcel", "Number", "Tall"].flatMap((kind) => [`left${kind}`, `right${kind}`]), "empty", "light0", "light1", "line", "same", "doubled", "tray0", "tray1"].sort());
});

test("the light of a look is on each saved row below the line, is dark on an open row and is one row long on an empty place", () => {
  const show = stage(5);
  const lit = (t) => show.at(t).split(" ").filter((name) => /light|empty/.test(name));
  assert.deepEqual([3.2, 6.9, 11.8, 14.25].map(lit), [["light1"], ["empty"], [], ["light0", "light1"]]);
  const local = (name) => show.models.get("db").group.worldToLocal(show.shown().get(name).position.clone()).z;
  show.at(6.9);
  assert.ok(local("empty") > local("line") && show.shown().get("empty").scale.z === 1);
  show.at(14.25);
  for (const place of [0, 1]) assert.ok(Math.abs(local(`light${place}`) + 0.65 - local(`outbox${place}`)) < 0.02);
});

test("the line stands above, between and below the rows, is brighter in a look, and moves in the frame of the number", () => {
  const show = stage(5);
  const local = (name) => show.models.get("db").group.worldToLocal(show.shown().get(name).position.clone()).z;
  const line = (t) => (show.at(t), show.shown().get("line"));
  line(1.9);
  assert.ok(local("line") < local("outbox0"));
  line(15.9);
  assert.ok(local("line") > local("outbox0") && local("line") < local("outbox1"));
  line(6.2);
  assert.ok(local("line") > local("outbox1"));
  const shine = (t) => line(t).material.emissiveIntensity;
  assert.ok(shine(6.65) > shine(6.2) + 0.3);
  const last = [];
  show.models.get("relay").read = (facts) => last.push(facts.last);
  const spots = [4.09, 4.12].map((t) => (line(t), local("line")));
  assert.deepEqual(last, [0, 2]);
  assert.ok(spots[1] > spots[0]);
});

test("an open row that the relay waits for is orange on both tiles, together with the pause cell", () => {
  const show = stage(5);
  const relay = [];
  show.models.get("relay").read = ({ waits }) => relay.push(waits);
  const marked = (t) => (show.at(t), [...show.shown()].filter(([, thing]) => thing.material.userData.face && face(thing).awaited).map(([name]) => name).sort());
  assert.deepEqual([11.59, 11.61, 13.19, 13.21].map(marked), [[], ["orders0", "outbox0"], ["orders0", "outbox0"], []]);
  assert.deepEqual(relay, [false, true, true, false]);
});

test("a row has a box only when its story records the sends, and an open row in the table is lighter in the story with no boxes", () => {
  const row = (step, t, name) => {
    const show = stage(step);
    show.at(t);
    return show.shown().get(name);
  };
  assert.equal(face(row(2, 3, "outbox0")).boxed, true);
  assert.equal(face(row(5, 6, "outbox0")).boxed, false);
  assert.ok(row(5, 1.9, "outbox0").material.opacity < row(2, 1.55, "outbox0").material.opacity);
});

test("two trays keep their own opacity", () => {
  const show = stage(5);
  show.at(0.95);
  const [first, second] = ["tray0", "tray1"].map((name) => show.shown().get(name).material.opacity);
  assert.ok(first !== second);
});

test("the number on the plate flashes and the left shelf lights up at the start of each look, also of one that finds nothing", () => {
  const show = stage(5);
  const relay = show.models.get("relay");
  const seen = {};
  relay.read = ({ flash }) => (seen.flash = flash);
  relay.light = (name, level) => (seen[name] = level);
  const signs = (t) => (show.at(t), [seen.flash > 0.9, seen.left > 0.9]);
  assert.deepEqual([2.79, 3, 6.49, 6.7, 11.8, 13.89, 14.1].map(signs), [[false, false], [true, true], [false, false], [true, true], [false, false], [false, false], [true, true]]);
});

test("the line and the light take the colour of the theme", () => {
  const show = stage(5);
  const colours = () => (show.at(3), show.shown().get("line").material.emissive.getHexString() + show.shown().get("light1").material.color.getHexString());
  const empty = () => (show.at(6.9), show.shown().get("empty").material.color.getHexString());
  const dark = [colours(), empty()];
  setTheme("light");
  show.look.setTheme();
  const light = [colours(), empty()];
  setTheme("dark");
  show.look.setTheme();
  assert.deepEqual([colours(), empty()], dark);
  for (const [i, part] of light.entries()) assert.notEqual(part, dark[i]);
  assert.equal(light[0], light[1].repeat(2));
});

test("the light of a row is drawn after the row and leaves its number dark", () => {
  const show = stage(5);
  show.at(3.05);
  const { outbox1, light1 } = Object.fromEntries(show.shown());
  assert.ok(light1.renderOrder > outbox1.renderOrder);
  assert.equal(light1.material.blending, THREE.MultiplyBlending);
});

test("the light on an empty place fades out before its end", () => {
  const show = stage(5);
  show.at(6.9);
  const { position, color } = show.shown().get("empty").geometry.attributes;
  const alpha = (edge) => Array.from({ length: position.count }, (_, i) => i).filter((i) => Math.abs(position.getZ(i) - edge) < 1e-6).map((i) => +color.getW(i).toFixed(6));
  assert.deepEqual([alpha(0), alpha(1.3)], [[1, 1], [0, 0]]);
});

test("a crash after the send and before the commit fades the row, and the parcel then has a red place in the database", () => {
  const show = choice("service", "send", "before");
  assert.equal(show.at(2.9), "mail0 orders0");
  const [before, after] = [3, 3.35].map((t) => (show.at(t), show.shown().get("orders0").material.opacity));
  assert.ok(after > 0 && after < 0.6 * before);
  assert.equal(show.at(3.68), "mail0");
  assert.equal(show.at(6), "hole0 parcel0");
  assert.equal(face(show.shown().get("hole0")).n, 1);
  for (const setting of ["commit", "outbox"]) assert.doesNotMatch(choice("service", setting).at(6), /hole/);
});

test("a crash before the commit and before the send takes each row and the message, and nothing red is left", () => {
  const seen = Object.fromEntries(["commit", "outbox"].map((setting) => [setting, [2.6, 3.7, 7].map((t) => choice("service", setting, "before").at(t))]));
  assert.deepEqual(seen, { commit: ["mail0 mail0cross orders0", "mail0cross", ""], outbox: ["orders0 outbox0", "", ""] });
});

test("the = on a second parcel has the red of a harm, and on a repeated envelope the calm amber", () => {
  const show = choice("warehouse", "none");
  const { signs } = show.look.stage;
  const worn = (t, name) => (show.at(t), show.shown().get(name).material.map);
  assert.equal(worn(5.9, "mail0same"), signs.same);
  assert.equal(worn(8, "parcel1same"), signs.doubled);
});

test("the first clamp of each warehouse setting closes over what its first commit saves", () => {
  const first = Object.fromEntries(["none", "parcel", "number", "both"].map((setting) => [setting, clamps(choice("warehouse", setting), 2.05)]));
  assert.deepEqual(first, { none: "leftParcel rightParcel", parcel: "leftParcel rightParcel", number: "leftNumber rightNumber", both: "leftTall rightTall" });
});

test("a copy waits at the door while its number is saved, and the crash takes its open parcel", () => {
  const show = choice("warehouse", "number");
  const spot = (t) => (show.at(t), show.shown().get("mail0").position.toArray());
  assert.deepEqual(spot(1.3), spot(2.1));
  assert.notDeepEqual(spot(2.4), spot(2.1));
  const parcel = (t) => (show.at(t), show.shown().get("parcel0"));
  assert.equal(face(parcel(3)).open, true);
  assert.ok(parcel(4.25).material.opacity < 0.6);
  assert.equal(parcel(4.6), undefined);
  assert.equal(clamps(show, 3), "");
  assert.match(show.at(8.6), /gap0/);
});

test("the pause cell of a relay that waits from the start stands in every frame", () => {
  const rules = (setting) => {
    const show = choice("relay", setting);
    const seen = new Set();
    show.models.get("relay").read = ({ rule }) => seen.add(rule);
    for (let i = 0; i < 2 * show.frames; i++) show.tick();
    return [...seen];
  };
  assert.deepEqual([rules("waits"), rules("now")], [[1], [0]]);
});
