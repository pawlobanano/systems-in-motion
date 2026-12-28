import assert from "node:assert/strict";
import { test } from "node:test";
import lesson from "../web/lessons/transactional-outbox.js";
import { Story } from "../web/story.js";
import { faults } from "./rules.mjs";

const PACE = 0.8;
const STEPS = [1, 2, 3, 4, 5];
const BEGUN = { 4: [1, 0, 0, 0] };
const sceneOf = (step) => lesson.steps[step - 1].scene;

function run(step, { ready = true, paused = false } = {}) {
  const page = { ready, paused, states: [], pose: undefined };
  const story = new Story(sceneOf(step), {
    ready: () => page.ready,
    paused: () => page.paused,
    state: (id, state, back) => page.states.push(`${id} ${state}${back ? ", on the way back" : ""}`),
    pose: (pose) => (page.pose = pose),
  });
  const play = (seconds) => story.tick(seconds / PACE);
  const values = () => story.totals().map(({ value }) => value);
  const wires = () => sceneOf(step).links.map(({ id }) => story.wire(id));
  return { story, page, play, values, wires };
}

const MOMENTS = {
  1: [
    [0, "tile 1 held", "envelope 1 hand"],
    [0.6, "tile 1 flies"],
    [1.45, "tile 1 docked"],
    [1.6, "tile 1 committed", "orders 1"],
    [1.8, "envelope 1 send"],
    [2.6, "envelope 1 broker", "messages 1"],
    [2.9, "envelope 1 deliver"],
    [3.7, "envelope 1 none", "place 1 parcel", "list 1", "parcels 1"],
    [5, "tile 2 held", "envelope 2 hand"],
    [5.6, "tile 2 flies"],
    [6.45, "tile 2 docked"],
    [6.6, "tile 2 committed", "orders 2"],
    [7, "service down"],
    [7.4, "envelope 2 red", "lost 1"],
    [8, "place 2 missing"],
    [10.5, "service ok", "envelope 2 none"],
  ],
  2: [
    [0, "tile 1 held"],
    [0.5, "tile 1 flies"],
    [1.5, "tile 1 docked"],
    [1.7, "tile 1 committed", "orders 1"],
    [2.6, "envelope 1 take"],
    [3.3, "envelope 1 send"],
    [3.9, "envelope 1 broker", "check 1 flies", "messages 1"],
    [4.1, "envelope 1 deliver"],
    [4.5, "tile 1 recorded", "check 1 none"],
    [4.8, "envelope 1 none", "place 1 parcel", "list 1", "parcels 1"],
    [5, "tile 2 held"],
    [5.5, "tile 2 flies"],
    [6.5, "tile 2 docked"],
    [6.7, "tile 2 committed", "orders 2"],
    [7, "service down"],
    [7.6, "envelope 2 take"],
    [8.3, "envelope 2 send"],
    [8.9, "envelope 2 broker", "check 2 flies", "messages 2"],
    [9.1, "envelope 2 deliver"],
    [9.5, "tile 2 recorded", "check 2 none"],
    [9.8, "envelope 2 none", "place 2 parcel", "list 1,2", "parcels 2"],
    [10.5, "service ok"],
  ],
  3: [
    [0, "tile 1 held"],
    [0.4, "tile 1 flies"],
    [1.2, "tile 1 docked"],
    [1.4, "tile 1 committed", "orders 1"],
    [1.8, "envelope 1 take"],
    [2.4, "envelope 1 send"],
    [3, "envelope 1 broker", "check 1 shelf", "messages 1"],
    [3.3, "relay down"],
    [3.6, "check 1 red"],
    [4, "envelope 1 deliver"],
    [4.7, "envelope 1 none", "place 1 parcel", "list 1", "deliveries 1", "parcels 1"],
    [5.8, "relay ok", "check 1 none"],
    [6.2, "envelope 1 take ="],
    [6.8, "envelope 1 send ="],
    [7.4, "envelope 1 broker =", "check 1 flies", "messages 2"],
    [8, "tile 1 recorded", "envelope 1 deliver =", "check 1 none"],
    [8.7, "envelope 1 door =", "deliveries 2"],
    [9.4, "envelope 1 aside ="],
  ],
  4: [
    [0, "tile 1 recorded", "original 1 kept", "orders 1"],
    [0.5, "envelope 1 deliver"],
    [1.2, "envelope 1 none", "first 1 open", "deliveries 1"],
    [2, "first 1 saved", "parcels 1"],
    [2.5, "number 1 open"],
    [3.4, "warehouse down"],
    [4, "number 1 gone"],
    [4.7, "warehouse ok"],
    [4.9, "envelope 1 deliver ="],
    [5.6, "envelope 1 door =", "deliveries 2"],
    [6.3, "envelope 1 enter ="],
    [6.6, "envelope 1 none", "second 1 open"],
    [7, "second 1 saved", "parcels 2", "doubled 1"],
    [8.2, "number 1 open"],
    [8.6, "number 1 saved", "list 1"],
    [9.4, "ack 1 flies"],
    [10, "original 1 none", "ack 1 landed"],
    [10.3, "tile 1 leaves"],
    [11, "tile 2 recorded", "original 2 kept", "deliveries none", "parcels none", "doubled none"],
    [11.5, "envelope 2 deliver"],
    [12.2, "envelope 2 none", "first 2 open", "number 2 open", "deliveries 1"],
    [13, "first 2 saved", "number 2 saved", "list 1,2", "parcels 1"],
    [14.4, "warehouse down"],
    [15.7, "warehouse ok"],
    [15.9, "envelope 2 deliver ="],
    [16.6, "envelope 2 door =", "deliveries 2"],
    [17.3, "envelope 2 aside ="],
    [17.9, "ack 2 flies"],
    [18.5, "original 2 none", "ack 2 landed"],
  ],
  5: [
    [0, "tile 1 held"],
    [0.2, "tile 1 flies"],
    [0.7, "tile 2 held"],
    [0.9, "tile 1 docked", "tile 2 flies"],
    [1.6, "tile 2 docked"],
    [2.1, "tile 2 committed", "orders 1"],
    [2.8, "light on"],
    [3.1, "envelope 2 take"],
    [3.4, "light none"],
    [3.6, "envelope 2 send"],
    [4.1, "envelope 2 broker", "plate > 2", "line below row 2", "messages 1"],
    [4.8, "envelope 2 deliver"],
    [5.4, "envelope 2 none", "place 2 parcel", "list 2", "parcels 1"],
    [5.9, "tile 1 committed", "orders 2"],
    [6.5, "light on"],
    [7.1, "place 1 missing", "light none", "skipped 1"],
    [8.5, "tile 1 leaves", "tile 2 leaves", "line none"],
    [8.8, "rule moves"],
    [9.1, "tile 3 held", "orders none", "messages none", "parcels none", "skipped none"],
    [9.2, "rule wait"],
    [9.3, "tile 3 flies"],
    [9.8, "tile 4 held"],
    [10, "tile 3 docked", "tile 4 flies"],
    [10.7, "tile 4 docked"],
    [11.2, "tile 4 committed", "orders 1"],
    [11.6, "wait for row 1"],
    [13.2, "tile 3 committed", "wait none", "orders 2"],
    [13.9, "light on"],
    [14.2, "envelope 3 take"],
    [14.5, "light none"],
    [14.7, "envelope 3 send"],
    [15, "envelope 4 take"],
    [15.2, "envelope 3 broker", "plate > 3", "line below row 1", "messages 1"],
    [15.3, "envelope 3 deliver"],
    [15.6, "envelope 4 send"],
    [15.9, "envelope 3 none", "place 3 parcel", "list 2,3", "parcels 1"],
    [16.1, "envelope 4 broker", "plate > 4", "line below row 2", "messages 2"],
    [16.2, "envelope 4 deliver"],
    [16.8, "envelope 4 none", "place 4 parcel", "list 2,3,4", "parcels 2"],
  ],
};

const tile = ({ fly, dock, commit, recorded, slide }) => (slide > 0 ? "leaves" : recorded !== null ? "recorded" : commit >= 0 ? "committed" : dock >= 0 ? "docked" : fly > 0 ? "flies" : "held");
const envelope = ({ message, lost }) => (message ? `${message.leg}${message.again ? " =" : ""}` : lost !== null ? "red" : "none");
const check = ({ record }) => (!record ? "none" : record.lost !== null ? "red" : record.k > 0 ? "flies" : "shelf");
const place = ({ parcel, missing }) => (parcel !== null ? "parcel" : missing !== null ? "missing" : "none");
const write = (item) => (!item ? "none" : item.gone >= 0 ? "gone" : item.commit >= 0 ? "saved" : "open");
const original = ({ kept, acked }) => (kept !== null && acked === null ? "kept" : "none");
const first = ({ parcels }) => write(parcels[0]);
const second = ({ parcels }) => write(parcels[1]);
const number = (order) => write(order.number);
const ack = (order) => (order.ack ? "flies" : order.acked !== null ? "landed" : "none");

function relay(asks) {
  if (!asks) return [];
  const { last, line, look, rule, waitsFor } = asks;
  return [
    ["plate", last ? `> ${last}` : "none"],
    ["line", line.to ? `below row ${line.to}` : "none"],
    ["light", look ? "on" : "none"],
    ["rule", rule === 0 ? "none" : rule < 1 ? "moves" : "wait"],
    ["wait", waitsFor.map((place) => `for row ${place + 1}`).join() || "none"],
  ];
}

function picture({ orders, processed, asks }, totals) {
  return [
    ...orders.flatMap((order) => Object.entries({ tile, envelope, check, place, original, first, second, number, ack }).map(([name, look]) => [`${name} ${order.n}`, look(order)])),
    ["list", processed.join()],
    ...relay(asks),
    ...totals.map(({ name, value }) => [name, value || "none"]),
  ];
}

for (const step of STEPS) {
  test(`step ${step} plays the moments of the storyboard, in order and at their times`, () => {
    const { story, page, play } = run(step);
    const log = [];
    const seen = new Map();
    const half = 0.005;
    for (let i = 0; i < Math.round(sceneOf(step).story.length * 100); i++) {
      play(i ? 2 * half : half);
      const changes = page.states.splice(0);
      for (const [name, value] of picture(page.pose, story.totals())) {
        if (value !== (seen.get(name) ?? "none") && value !== "") changes.push(`${name} ${value}`);
        seen.set(name, value);
      }
      if (changes.length) log.push([i / 100, ...changes]);
    }
    assert.deepEqual(log, MOMENTS[step]);
  });
}

test("each step has the totals of the storyboard at its end and keeps them, whatever the frame length", () => {
  const ends = { 1: [2, 1, 1, 1], 2: [2, 2, 2, 0], 3: [1, 2, 2, 1], 4: [1, 2, 1, 0], 5: [2, 2, 2, 0] };
  for (const step of STEPS) {
    for (const frame of [0.004, 0.0167, 0.05]) {
      const { story, values } = run(step);
      const { length } = sceneOf(step).story;
      for (let time = 0; time < length / PACE; time += frame) story.tick(frame);
      for (const more of [0, 1, 40]) {
        story.tick(more);
        assert.deepEqual([story.now().ends, values()], [true, ends[step]], `step ${step}, frame ${frame}`);
      }
    }
  }
});

test("the totals of a story with two halves count only the half that plays", () => {
  const ends = { 4: [[1, 2, 2, 1], [1, 2, 1, 0]], 5: [[2, 1, 1, 1], [2, 2, 2, 0]] };
  for (const step of STEPS) {
    const { half, length } = sceneOf(step).story;
    assert.equal(half !== undefined, step in ends);
    if (!half) continue;
    const { story, play, values } = run(step);
    for (const [i, end] of [half - 0.01, length].entries()) {
      story.seek(end);
      play(0);
      assert.deepEqual(values(), ends[step][i], `step ${step}`);
    }
  }
});

test("each step has the legend of its marks, in order", () => {
  const legends = STEPS.map((step) => run(step).story.legend());
  assert.deepEqual(legends, [["row", "msg", "lost"], ["row", "msg", "waits", "sent"], ["row", "msg", "waits", "sent", "again", "lost"], ["msg", "sent", "again", "open", "ack"], ["row", "msg", "open", "line", "pause"]]);
});

test("the totals stand in the order of the strip, and only a lost or a skipped message or a second parcel gives a warning", () => {
  const { story, play } = run(1);
  play(7.3);
  assert.deepEqual(story.totals(), [{ name: "orders", value: 2 }, { name: "messages", value: 1 }, { name: "parcels", value: 1 }, { name: "lost", value: 0, warn: false }]);
  play(0.2);
  assert.deepEqual(story.totals().at(-1), { name: "lost", value: 1, warn: true });
  play(1);
  assert.equal(story.count("skipped"), 0);
  const twice = run(4);
  twice.play(6.9);
  assert.deepEqual(twice.story.totals(), [{ name: "orders", value: 1 }, { name: "deliveries", value: 2 }, { name: "parcels", value: 1 }, { name: "doubled", value: 0, warn: false }]);
  twice.play(0.2);
  assert.deepEqual(twice.story.totals().at(-1), { name: "doubled", value: 1, warn: true });
  const passed = run(5);
  passed.play(7);
  assert.deepEqual(passed.story.totals(), [{ name: "orders", value: 2 }, { name: "messages", value: 1 }, { name: "parcels", value: 1 }, { name: "skipped", value: 0, warn: false }]);
  passed.play(0.2);
  assert.deepEqual(passed.story.totals().at(-1), { name: "skipped", value: 1, warn: true });
});

test("the numbers are those of the orders, and the list holds each number with a parcel", () => {
  const seen = (step, t) => {
    const { page, play } = run(step);
    play(t);
    return [page.pose.orders.map(({ n }) => n), page.pose.processed];
  };
  assert.deepEqual(STEPS.map((step) => seen(step, 10)), [[[1, 2], [1]], [[1, 2], [1, 2]], [[1], [1]], [[1], [1]], [[3, 4], [2]]]);
  assert.deepEqual(STEPS.map((step) => seen(step, 30)), [[[1, 2], [1]], [[1, 2], [1, 2]], [[1], [1]], [[2], [1, 2]], [[3, 4], [2, 3, 4]]]);
});

test("the list follows the saved numbers", () => {
  const { story, page, play } = run(4);
  const list = (t) => {
    story.seek(t);
    play(0);
    return page.pose.processed;
  };
  assert.deepEqual([8.5, 8.7, 12.4, 13.4, 19.4].map(list), [[], [1], [1], [1, 2], [1, 2]]);
});

test("at the end the rows, the parcels and the envelope that lies aside still stand", () => {
  const { page, play } = run(3);
  play(30);
  const [{ message, slide, parcel }] = page.pose.orders;
  assert.deepEqual([message.leg, message.k, slide, parcel > 0], ["aside", 0, 0, true]);
  const later = run(4);
  later.play(30);
  assert.deepEqual(later.page.pose.orders.map(({ n, message, slide }) => [n, message.leg, slide]), [[2, "aside", 0]]);
});

function change(step, edit) {
  const scene = structuredClone(sceneOf(step));
  edit(scene);
  let pose;
  const story = new Story(scene, { ready: () => true, paused: () => false, state() {}, pose: (next) => (pose = next) });
  const at = (t) => {
    story.time = t;
    story.tick(0);
    return { story, pose, values: story.totals().map(({ value }) => value) };
  };
  return { at };
}

function other(change) {
  const scene = structuredClone(sceneOf(4));
  change(scene.story.orders);
  let pose;
  const story = new Story(scene, { ready: () => true, paused: () => false, state() {}, pose: (next) => (pose = next) });
  return (t) => {
    story.time = t;
    story.tick(0);
    const [order] = pose.orders;
    return [first(order), second(order), number(order), ...story.totals().slice(2).map(({ value }) => value)];
  };
}

test("an order that a crash takes before its commit goes with its rows, and no total counts it", () => {
  const { at } = change(2, ({ story }) => {
    const [order] = story.orders;
    Object.assign(story, { breaks: { service: [2.4, 4.6] }, totals: ["orders", "messages", "parcels", "missing"] });
    story.orders[0] = { at: 0, leave: order.leave, dock: order.dock, gone: 3, sends: [] };
  });
  assert.deepEqual([1, 2.5, 3.1, 4.9].map((t) => [at(t).pose.orders[0].commit, at(t).pose.orders[0].gone, ...at(t).values].map((value) => (value > 0 ? +value.toFixed(1) : value))), [
    [-Infinity, null, 0, 0, 0, 0],
    [-Infinity, null, 0, 0, 0, 0],
    [-Infinity, 0.1, 0, 0, 0, 0],
    [-Infinity, 1.9, 0, 0, 0, 0],
  ]);
});

test("each red place counts as a missing parcel, also when the warehouse got the message", () => {
  const { at } = change(4, ({ story }) => {
    story.totals = ["parcels", "missing"];
    story.orders[0] = { ...story.orders[0], deliveries: [{ out: 0.5, door: 1.2, enter: 2.2, number: { open: 1.2, commit: 2 }, parcel: { open: 2.5, gone: 4 } }, { out: 4.9, door: 5.6, aside: 6.3 }], ack: { send: 6.9, land: 7.5 }, missing: 7.8 };
  });
  assert.deepEqual([7.7, 7.9].map((t) => at(t).values), [[0, 0], [0, 1]]);
  assert.deepEqual(at(7.9).story.totals().at(-1), { name: "missing", value: 1, warn: true });
});

test("the pause cell is away with no waits, and stands from the start when the relay always waits", () => {
  const cells = (waits) => {
    const { at } = change(5, ({ story }) => (story.waits = waits));
    return [0, 1, 8.9, 17.8].map((t) => at(t).pose.asks.rule > 0);
  };
  assert.deepEqual(cells(undefined), [false, false, false, false]);
  assert.deepEqual(cells(0), [true, true, true, true]);
  assert.deepEqual(cells(8.8), [false, false, true, true]);
});

test("a parcel that a crash takes leaves its place to the next one, and only a saved parcel makes a second one", () => {
  const at = other(([order]) => {
    order.deliveries = [
      { out: 0.5, door: 1.2, parcel: { open: 1.2, gone: 4 }, number: { open: 1.2, gone: 4 } },
      { out: 4.9, door: 5.6, enter: 6.3, parcel: { open: 6.6, commit: 7 }, number: { open: 6.6, commit: 7 } },
    ];
  });
  assert.deepEqual([3, 4.2, 6.8, 7.2].map(at), [["open", "none", "open", 0, 0], ["gone", "none", "gone", 0, 0], ["open", "none", "open", 0, 0], ["saved", "none", "saved", 1, 0]]);
});

test("the pose has the last break that began, and each break stops the wire of the shape", () => {
  const { story, page, play, wires } = run(4);
  const at = (t) => {
    story.time = t;
    play(0);
    const { broke, back } = page.pose.breaks.warehouse;
    return [+broke.toFixed(1), +back.toFixed(1), wires()[3]];
  };
  assert.deepEqual([1, 3.5, 14.3, 14.5, 15.8].map(at), [[-2.4, -3.7, "live"], [0.1, -1.2, "rest"], [10.9, 9.6, "live"], [0.1, -1.2, "rest"], [1.4, 0.1, "live"]]);
});

test("the plate shows the greatest number that the broker has", () => {
  const plate = (t) => {
    const { story, page, play } = run(5);
    play(t);
    assert.equal(story.read("relay").last, page.pose.asks.last);
    return page.pose.asks.last;
  };
  assert.deepEqual([1, 4.5, 15.5, 17].map(plate), [0, 2, 3, 4]);
});

test("the line keeps the place that it left, and its age starts again at each move", () => {
  const { story, page, play } = run(5);
  const line = (t) => {
    story.time = t;
    play(0);
    const { from, to, age } = page.pose.asks.line;
    return [from, to, +age.toFixed(3)];
  };
  assert.deepEqual([1, 4.2, 8.4, 8.6, 15, 15.3, 16.2, 17.8].map(line), [[0, 0, 1], [0, 2, 0.1], [0, 2, 4.3], [2, 0, 0.1], [2, 0, 6.5], [0, 1, 0.1], [1, 2, 0.1], [1, 2, 1.7]]);
});

test("the wait starts with a look and ends at the commit of the open row", () => {
  for (const commit of [3, 4.1, 4.3]) {
    const scene = structuredClone(sceneOf(5));
    scene.story.orders[2].commit = commit;
    let pose;
    const story = new Story(scene, { ready: () => true, paused: () => false, state() {}, pose: (next) => (pose = next) });
    const waits = [];
    for (let i = 0; i < 1780; i++) {
      story.time = (i + 0.5) / 100;
      story.tick(0);
      if (pose.asks.waitsFor.length) waits.push(i / 100);
      assert.ok(!pose.asks.look || !pose.asks.waitsFor.length);
    }
    assert.deepEqual([waits[0], waits.at(-1)], [11.6, +(9.1 + commit - 0.01).toFixed(2)]);
  }
});

test("a place holds one order at a time, and the next order takes it", () => {
  const { page, play } = run(5);
  for (let i = 0; i < 400; i++) {
    play(0.1);
    const places = page.pose.orders.map(({ place }) => place);
    assert.equal(new Set(places).size, places.length);
  }
});

test("a pause holds the pose, the totals and the wires, and play goes on from there", () => {
  for (const step of STEPS) {
    const { page, play, values, wires } = run(step);
    play(7.2);
    const held = structuredClone([page.pose, values(), wires()]);
    page.paused = true;
    for (let i = 0; i < 5; i++) play(0);
    assert.deepEqual([page.pose, values(), wires()], held);
    page.paused = false;
    play(0.1);
    assert.ok(Math.abs(page.pose.orders[0].age - held[0].orders[0].age - 0.1) < 1e-9);
    assert.deepEqual(page.states, sceneOf(step).story.breaks.service ? ["service down"] : []);
  }
});

test("the time stands and the pose is null while the shapes rise", () => {
  const { page, play, values } = run(1, { ready: false });
  for (let i = 0; i < 9; i++) play(1);
  assert.equal(page.pose, null);
  assert.deepEqual(values(), [0, 0, 0, 0]);
  page.ready = true;
  play(0);
  assert.equal(page.pose.orders[0].age, 0);
});

test("a pause while the shapes rise holds the start of the story, and play goes on from there", () => {
  const { page, play, values } = run(1, { ready: false });
  play(1);
  page.paused = true;
  play(0);
  assert.deepEqual(values(), [0, 0, 0, 0]);
  page.ready = true;
  play(0);
  assert.deepEqual(page.pose.orders.map(({ n, age }) => [n, age]), [[1, 0]]);
  page.paused = false;
  play(2);
  assert.deepEqual(values(), [1, 0, 0, 0]);
  assert.deepEqual(page.states, []);
});

test("a run that opens paused shows its still picture, and play starts the story at zero", () => {
  const still = {
    1: { totals: [2, 1, 1, 1], wires: ["rest", "rest", "live"], broken: "service", look: { "envelope 2": "red", "place 1": "parcel", "place 2": "missing" } },
    2: { totals: [2, 1, 1, 0], wires: ["rest", "live", "live", "live"], broken: "service", look: { "tile 2": "committed", "envelope 2": "take", "place 1": "parcel" } },
    3: { totals: [1, 2, 2, 1], wires: ["live", "live", "live", "live"], look: { "envelope 1": "aside =", "place 1": "parcel", list: "1" } },
    4: { totals: [1, 2, 2, 1], wires: ["live", "live", "live", "live"], look: { "original 1": "kept", "first 1": "saved", "second 1": "saved", "number 1": "gone", "ack 1": "none", list: "" } },
    5: { totals: [2, 1, 1, 1], wires: ["live", "live", "live", "live"], look: { "tile 1": "committed", "place 1": "missing", "place 2": "parcel", plate: "> 2", line: "below row 2", light: "none" } },
  };
  for (const step of STEPS) {
    const { story, page, play, values, wires } = run(step, { paused: true, ready: false });
    const { broken, look, totals, wires: ends } = still[step];
    const shown = () => sceneOf(step).entities.filter(({ id }) => story.read(id).down).map(({ id }) => id);
    assert.deepEqual(shown(), broken ? [broken] : []);
    play(0);
    assert.equal(page.pose, null);
    page.ready = true;
    play(0);
    const seen = Object.fromEntries(picture(page.pose, story.totals()));
    for (const [name, value] of Object.entries(look)) assert.equal(seen[name], value, `step ${step}, ${name}`);
    assert.deepEqual(values(), totals);
    assert.deepEqual(wires(), ends);
    assert.deepEqual(page.states, []);
    page.paused = false;
    play(0.01);
    assert.deepEqual(values(), BEGUN[step] ?? [0, 0, 0, 0]);
    assert.deepEqual(shown(), []);
    assert.equal(page.pose.orders.length, 1);
    assert.ok(Math.abs(page.pose.orders[0].age - 0.01) < 1e-9);
    assert.deepEqual(page.states, broken ? [`${broken} ok, on the way back`] : []);
  }
});

test("a new run starts from zero", () => {
  const old = run(2);
  old.play(31);
  assert.notDeepEqual(old.values(), [0, 0, 0, 0]);
  const { page, play, values } = run(2);
  play(0);
  assert.deepEqual(values(), [0, 0, 0, 0]);
  assert.deepEqual([page.pose.orders.map(({ n, age }) => [n, age]), page.pose.processed], [[[1, 0]], []]);
});

test("a break and a return reach the shape one time each, also in a long frame", () => {
  const { story, page, play } = run(3);
  for (let i = 0; i < 1140; i++) play(0.01);
  assert.deepEqual(page.states, ["relay down", "relay ok"]);
  const long = run(1);
  long.play(8);
  assert.equal(long.story.read("service").down, true);
  long.play(3);
  assert.deepEqual(long.page.states, ["service down", "service ok"]);
  long.play(30);
  assert.deepEqual(long.page.states, ["service down", "service ok"]);
  assert.deepEqual(long.values(), [2, 1, 1, 1]);
  assert.equal(story.read("relay").down, false);
});

test("a move back over a break says that it goes back, so the shape plays no crash and no start", () => {
  const { story, page, play } = run(1);
  for (const t of [9, 11, 9, 1, 8]) {
    story.seek(t);
    play(0);
  }
  assert.deepEqual(page.states, ["service down", "service ok", "service down, on the way back", "service ok, on the way back", "service down"]);
});

test("a wire rests while one of its ends is broken, and it never turns down", () => {
  const expected = { 1: ["rest", "rest", "live"], 2: ["rest", "live", "live", "live"], 3: ["live", "rest", "rest", "live"] };
  for (const step of [1, 2, 3]) {
    const { play, wires } = run(step);
    const { links, story } = sceneOf(step);
    const [[from, to]] = Object.values(story.breaks);
    play(from - 0.05);
    assert.deepEqual(wires(), links.map(() => "live"));
    play(0.1);
    assert.deepEqual(wires(), expected[step]);
    play(to - from);
    assert.deepEqual(wires(), links.map(() => "live"));
  }
});

test("each shape reads its state and the counts of the run", () => {
  const { story, play } = run(3);
  play(3.5);
  assert.deepEqual(story.read("relay"), { down: true, state: ["broken"], orders: 1, messages: 1, parcels: 0, listed: 0, repeated: 0, unsent: 1, held: 1, last: 1 });
  assert.deepEqual(story.read("db").state, ["running"]);
  play(4);
  assert.deepEqual([story.read("db").unsent, story.read("warehouse").repeated], [1, 0]);
  play(2);
  assert.deepEqual([story.read("db").unsent, story.read("warehouse").repeated, story.read("warehouse").parcels], [0, 1, 1]);
});

test("the parcel, its number on the list and the total change in one frame", () => {
  for (const step of [1, 2, 3]) {
    const { story, page, play, values } = run(step);
    for (let i = 0; i < 100; i++) {
      play(0.137);
      const standing = page.pose.orders.filter(({ parcel }) => parcel !== null).map(({ n }) => n);
      assert.equal(values()[story.totals().findIndex(({ name }) => name === "parcels")], standing.length);
      assert.deepEqual(page.pose.processed, standing);
    }
  }
});

test("the data of each step keeps the rules of a scene", () => {
  for (const step of STEPS) assert.deepEqual(faults(sceneOf(step)), [], `step ${step}`);
});

test("wrong data breaks the rule that it touches", () => {
  const wrong = (step, change) => {
    const scene = structuredClone(sceneOf(step));
    change(scene);
    return new Set(faults(scene));
  };
  const only = (...names) => new Set(names);
  assert.deepEqual(wrong(1, ({ story }) => (story.breaks.relay = [1, 2])), only("no shape relay"));
  assert.deepEqual(wrong(1, ({ story }) => (story.still = 11.6)), only("still < length"));
  assert.deepEqual(wrong(1, ({ links }) => links.splice(1, 1)), only("no link service to broker"));
  assert.deepEqual(wrong(2, ({ links }) => links.splice(1, 1)), only("no link db to relay"));
  assert.deepEqual(wrong(2, ({ story }) => (story.breaks.relay = [8, 8.5])), only("relay works while it is broken"));
  assert.deepEqual(wrong(1, ({ story }) => (story.orders[1].sends[0].lost = 1.9)), only("service loses a thing while it runs"));
  assert.deepEqual(wrong(2, ({ story }) => (story.orders[1].sends[0].door = 6.5)), only("a moment after the end"));
  assert.deepEqual(wrong(2, ({ story }) => (story.orders[0].sends[0].take = 1.6)), only("a send before the commit"));
  assert.deepEqual(wrong(1, ({ story }) => (story.orders[0].sends[0].send = 1.5)), only());
  assert.deepEqual(wrong(3, ({ story }) => (story.orders[0].records[1].show = 7.3)), only("a record without its send"));
  const half = (index, change) => wrong(4, ({ story }) => change(story.orders[index], story));
  assert.deepEqual(half(1, (order) => (order.sends = [{ ...order.sends[0], out: -0.5 }])), only("a kept message with a way of its own", "two halves with other times"));
  assert.deepEqual(half(1, ({ deliveries }) => (deliveries[1].aside = 5.5)), only("order of a delivery"));
  assert.deepEqual(half(0, ({ ack }) => (ack.land = 4.8)), only("a delivery after the ack", "order of the ack"));
  assert.deepEqual(half(1, ({ ack }) => (ack.send = 6.2)), only("an ack before the work is done"));
  assert.deepEqual(half(0, ({ ack }) => (ack.send = 8.5)), only("an ack before the work is done"));
  assert.deepEqual(half(0, ({ deliveries }) => (deliveries[1] = { out: 4.9, door: 5.6, aside: 6.3 })), only("an unknown message goes aside"));
  assert.deepEqual(half(1, ({ deliveries }) => (deliveries[1] = { out: 4.9, door: 5.6, enter: 6.3, parcel: { open: 6.6, commit: 6.8 } })), only("a known message gives a parcel"));
  assert.deepEqual(half(0, ({ deliveries }) => (deliveries[1].parcel.open = 6.2)), only("a write before the message"));
  assert.deepEqual(half(0, ({ deliveries }) => (deliveries[1].parcel.commit = 6.5)), only("order of a write"));
  assert.deepEqual(half(0, ({ deliveries }) => (deliveries[0].number.gone = 3)), only("a write goes while the warehouse runs"));
  assert.deepEqual(half(0, ({ deliveries }) => (deliveries[0].number = { open: 2.5, commit: 4.8 })), only("a commit after a crash", "a known message gives a parcel"));
  assert.deepEqual(half(0, ({ deliveries }) => (deliveries[0].number.open = 3.5)), only("warehouse works while it is broken"));
  assert.deepEqual(half(1, ({ deliveries }) => (deliveries[1].door = 5.7)), only("two halves with other times"));
  assert.deepEqual(half(1, ({ deliveries }) => (deliveries[1].out = 4.5)), only("the broker sends to a broken warehouse", "two halves with other times"));
  assert.deepEqual(half(0, (_, { breaks }) => (breaks.warehouse[1][0] = 14.3)), only("two halves with other times"));
  assert.deepEqual(half(0, (_, { breaks }) => breaks.warehouse.reverse()), only("break of warehouse", "two halves with other times"));
  assert.deepEqual(half(1, ({ ack }) => (ack.land = 8.5)), only("a moment after the end"));
  assert.deepEqual(half(1, (order) => (order.missing = 7.8)), only("a red place beside a parcel"));
  assert.deepEqual(wrong(1, ({ story }) => delete story.orders[1].missing), only("a saved order with no parcel and no red place"));
  const lost = (change) => wrong(2, ({ story }) => (story.orders[1] = { at: 5, leave: 0.5, dock: 1.5, gone: 2.6, sends: [], ...change }));
  assert.deepEqual(lost({}), only());
  assert.deepEqual(lost({ gone: 1.9 }), only("the rows go while the service runs"));
  assert.deepEqual(lost({ commit: 1.7 }), only("a saved row goes", "a saved order with no parcel and no red place", "no look passes the skipped row"));
  assert.deepEqual(lost({ missing: 3 }), only("a red place with no order"));
  assert.deepEqual(wrong(5, ({ entities }) => delete entities[2].asks), only("looks with no plate"));
  assert.deepEqual(wrong(5, ({ story }) => story.looks.push(18)), only("order of the looks"));
  assert.deepEqual(wrong(5, ({ story }) => (story.orders[0].sends = [{ take: 6.7, send: 7.2, land: 7.5, out: 7.7, door: 8.3 }])), only("a take above the line", "a take in a look that finds nothing", "a red place beside a parcel"));
  assert.deepEqual(wrong(5, ({ story }) => (story.orders[3].sends[0].take = 2.5)), only("a take in a wait", "a look leaves a saved row"));
  assert.deepEqual(wrong(5, ({ story }) => (story.looks[0] = 2)), only("a take in a look that finds nothing"));
  assert.deepEqual(wrong(5, ({ story }) => (story.orders[3].sends[0].take = 5.5)), only("a take outside a look"));
  assert.deepEqual(wrong(5, ({ story }) => (story.orders[2].commit = 2.4)), only("a look leaves a saved row"));
  assert.deepEqual(wrong(5, ({ story }) => (story.orders[2].at = story.half = 9)), only("two orders in one place"));
  assert.deepEqual(wrong(5, ({ story }) => (story.half = 9.5)), only("a half with no order at its start"));
  assert.deepEqual(wrong(5, ({ story }) => (story.orders[3].slide = 6.9)), only("a moment after the end"));
  assert.deepEqual(wrong(5, ({ story }) => (story.orders[0].missing = 6.7)), only("no look passes the skipped row"));
});
