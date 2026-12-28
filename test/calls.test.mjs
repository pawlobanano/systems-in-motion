import assert from "node:assert/strict";
import { test } from "node:test";
import { UI } from "../web/words.js";
import { play, scenes, trials } from "./outages.mjs";

const PACE = 0.8;
const all = [...scenes, ...trials.map(({ scene }) => scene)];
const NAMES = ["opens", "again", "closes", "trial", "refused", "needless"];
const times = (length) => Array.from({ length: Math.round(length * 20) }, (_, i) => i / 20);
const still = (step) => {
  const { calls, page } = play(scenes[step - 1], { paused: true });
  calls.tick(0);
  return { ...page.pose, totals: calls.totals().map(({ value }) => value), read: (id) => calls.read(id) };
};

test("each step has its events, and only a harm is red", () => {
  const lists = scenes.map((scene) => play(scene).calls.events().slice(1).map(({ t, kind, id, harm }) => `${t} ${kind}${id.endsWith("-b") ? " B" : ""}${harm ? "!" : ""}`).join(", "));
  assert.deepEqual(lists, [
    "3 real, 3.4 silent!, 6 full, 7.8 late!, 8.8 timeout, 11 timeout, 14.8 late!, 15.2 timeout, 17.4 timeout",
    "3 real, 3.4 silent!, 6 full, 7.8 late!, 8.8 timeout, 11 opens, 12.4 refused, 15.2 timeout",
    "1.6 trial, 3.4 refused, 6.6 again!, 8 answers, 9.4 needless!, 11.2 needless!, 14.4 trial, 15.4 closes, 18.2 real",
    "5.8 timeout, 7.4 opens, 8.2 timeout B, 9 answers, 9.8 needless!, 12.6 real B",
  ]);
});

test("a slow carrier: the tape has a slow part, and a harm is a status that waits or a backup rate", () => {
  const slow = trials.filter(({ name }) => name.startsWith("slow"));
  const lists = slow.map(({ scene }) => play(scene).calls.events().slice(1).map(({ t, kind, harm, slow }) => `${t} ${kind}${harm ? "!" : ""}${slow ? " ~" : ""}`).join(", "));
  assert.deepEqual(lists, [
    "2.2 real, 5.4 real, 6 slows ~, 7.8 full ~, 10.2 late! ~, 11 late! ~, 11.5 real ~, 12.9 real ~, 14.6 late! ~, 15.4 late! ~, 17.2 quick, 18.1 real, 19.6 real, 20.8 real",
    "2.2 real, 5.4 real, 6 slows ~, 7.8 full ~, 9.4 timeout ~, 10.4 backup! ~, 10.8 opens ~, 11.4 refused ~, 11.8 backup! ~, 12.6 backup! ~, 13 refused ~, 14.2 backup! ~, 17.2 quick, 18 trial, 19 closes, 20.8 real",
    "2.2 real, 4.4 limited, 5.6 backup!, 6 slows ~, 7.8 limited ~, 9 backup! ~, 11.5 real ~, 13 limited ~, 14.2 backup! ~, 16.5 real ~, 17.2 quick, 19.6 real, 20.8 real",
  ]);
  for (const { name, scene } of slow) {
    const { calls } = play(scene);
    calls.seek(scene.calls.length - 0.01);
    assert.ok(calls.totals().every(({ value, warn }) => warn === value > 0), name);
  }
});

test("the card of the carrier says that it is slow and counts each call that runs", () => {
  const { calls } = play(trials.find(({ name }) => name === "slow long").scene);
  const reads = [9, 20].map((t) => (calls.seek(t), calls.read("carrier")));
  assert.deepEqual(reads, [{ state: ["slow"], hanging: 2 }, { state: ["answers"], hanging: 1 }]);
});

test("the second minus of a refusal by the limit is gone before the dot comes back", () => {
  const { calls } = play(trials.find(({ name }) => name === "slow limit").scene);
  calls.seek(4.79);
  assert.deepEqual([calls.pose().copies[0].free, calls.pose().things.find(({ sign }) => sign?.full).sign.age], [0, 0.39]);
});

test("the red part of the tape is the silence, also when it begins before the story", () => {
  const red = scenes.map((scene) => {
    const { calls } = play(scene);
    const events = calls.events();
    const found = events.flatMap(({ t, down }, i) => (down ? [[t, events[i + 1]?.t ?? calls.length]] : []));
    return [found[0][0], found.at(-1)[1]];
  });
  assert.deepEqual(red, [[3.4, 18.8], [3.4, 18.8], [0, 8], [0, 9]]);
});

test("two events are at least 0.4 s apart, and each names a shape of its scene and has words", () => {
  for (const scene of all) {
    const events = play(scene).calls.events();
    events.slice(1).forEach(({ t }, i) => assert.ok(t - events[i].t >= 0.4 - 1e-6, `${t}`));
    for (const { kind, id } of events.slice(1)) {
      assert.equal(scene.entities.find((entity) => entity.id === id).kind === "breaker", NAMES.includes(kind), kind);
      for (const lang of ["pl", "en"]) assert.ok(UI[lang].time.events[kind]("X").startsWith("X: "), kind);
    }
  }
});

test("the tape stops at each opening and each closing", () => {
  for (const scene of all) {
    const { calls } = play(scene);
    const stops = calls.events().map(({ t, kind }) => `${t} ${kind}`);
    for (const { t, why } of calls.run.turns) if (["opens", "closes", "again"].includes(why)) assert.ok(stops.includes(`${t} ${why}`), `${t} ${why}`);
  }
});

test("the tape stops while the sign of a refusal or of a timeout is there", () => {
  const signs = { refused: "refused", needless: "refused", limited: "refused", timeout: "fail" };
  for (const scene of all) {
    const { calls } = play(scene);
    for (const { kind, seen } of calls.events()) {
      if (!signs[kind]) continue;
      calls.seek(seen);
      assert.ok(calls.pose().things.some(({ sign, leg }) => sign?.mark === signs[kind] && leg !== "buyer"), `${kind} at ${seen}`);
    }
  }
});

test("the totals of each step at its still picture and at its end", () => {
  const ends = scenes.map((scene, i) => {
    const { calls } = play(scene);
    calls.seek(scene.calls.length);
    return [still(i + 1).totals, calls.totals().map(({ value }) => value)];
  });
  assert.deepEqual(ends, [[[1, 0, 1], [1, 4, 2]], [[1, 2, 1], [1, 4, 1]], [[0, 2, 1], [2, 4, 2]], [[1, 4, 1], [1, 4, 1]]]);
});

test("each story counts from zero, and only a harm above zero gives a warning", () => {
  for (const scene of scenes) {
    const { calls } = play(scene);
    calls.seek(scene.calls.still);
    assert.deepEqual(calls.totals().map(({ warn }) => warn), [undefined, undefined, true]);
    calls.seek(0);
    assert.deepEqual(calls.totals().map(({ value, warn }) => [value, warn]), [[0, undefined], [0, undefined], [0, false]]);
  }
});

test("a time gives one picture, by play and by a jump, whatever the frame length", () => {
  for (const scene of all)
    for (const frame of [0.016, 0.05]) {
      const [a, b] = [play(scene), play(scene)];
      for (let i = 1; i <= 1500; i++) {
        a.calls.tick(frame);
        if (i % 100) continue;
        b.calls.seek(a.calls.time);
        b.calls.tick(0);
        assert.deepEqual(b.page.pose, a.page.pose);
        assert.ok(Math.abs(a.calls.time - Math.min(a.calls.length, i * frame * PACE)) < 1e-6);
      }
    }
});

test("nothing moves until the shapes stand", () => {
  const { calls, page } = play(scenes[1]);
  page.ready = false;
  calls.tick(1);
  assert.deepEqual([calls.time, page.pose.things, page.pose.dots, page.pose.copies[0].row], [0, [], [], [true, true]]);
  page.ready = true;
  calls.tick(0.1);
  assert.ok(calls.time > 0);
});

test("a still picture that waits for its shapes shows the breaker and no request", () => {
  const { calls, page } = play(scenes[1], { paused: true });
  page.ready = false;
  calls.tick(0);
  assert.deepEqual([page.pose.copies[0].says, page.pose.copies[0].places, page.pose.things, page.pose.dots], ["open", [null, null], [], []]);
});

test("each still picture shows what its sentence says", () => {
  const [one, two, three, four] = [1, 2, 3, 4].map(still);
  assert.ok(one.copies[0].places.every(({ kind }) => kind === "price"));
  assert.ok(one.things.some(({ kind, leg, late }) => kind === "status" && leg === "outside" && late));
  assert.deepEqual([two.copies[0].says, two.copies[0].row], ["open", [true, true, false, false]]);
  assert.ok(two.things.some(({ sign }) => sign?.mark === "refused"));
  assert.ok(two.copies[0].places.some(({ left }) => left > 0.3));
  assert.deepEqual([three.silent, three.hatch, three.copies[0].says], [false, 1, "open"]);
  assert.ok(three.things.some(({ sign }) => sign?.mark === "refused"));
  assert.deepEqual(four.copies.map(({ says }) => says), ["open", "closed"]);
  assert.deepEqual(four.things.map(({ copy, face, slot }) => [copy, face, slot]), [["service", "backup", 0], ["service-b", "real", 1]]);
});

test("the cards of each still picture", () => {
  const cards = scenes.map(({ entities }, i) => entities.filter(({ kind }) => kind !== "clients").map(({ id }) => Object.values(still(i + 1).read(id)).flat().join(" ")));
  assert.deepEqual(cards, [
    ["2/2 1", "silent 2"],
    ["2/2 0", "open 2/4 5 s", "silent 1"],
    ["1/2 0", "open 2/4 3 s", "answers 0"],
    ["0/2 0", "open 2/4 1 s", "0/2 0", "closed 1/4 –", "answers 0"],
  ]);
  for (const { entities } of scenes) for (const { id, rows } of entities) assert.deepEqual(Object.keys(still(4).read(id)).sort(), [...rows].sort());
});

test("the card of a breaker keeps the old results and shows no clock until the state changes", () => {
  const card = (step, t) => {
    const { calls } = play(scenes[step - 1]);
    calls.seek(t);
    return Object.values(calls.read("breaker")).join(" ");
  };
  assert.deepEqual([[2, 11.3], [2, 11.6], [3, 6.75], [3, 6.95], [3, 15.6], [3, 15.75]].map((at) => card(...at)), ["closed 1/4 –", "open 2/4 6 s", "half-open 2/4 –", "open 2/4 6 s", "half-open 2/4 –", "closed 0/0 –"]);
});

test("the name of a state changes when the blade moves, and not before", () => {
  const { calls } = play(scenes[2]);
  const says = (t) => {
    calls.seek(t);
    return calls.pose().copies[0].says;
  };
  assert.deepEqual([1.5, 1.6, 6.8, 6.95, 15.6, 15.75].map(says), ["open", "half-open", "half-open", "open", "half-open", "closed"]);
});

test("at each stop for a change of a breaker, its label has the new state and an open contact is apart", () => {
  const STATES = { opens: "open", again: "open", closes: "closed", trial: "half-open" };
  for (const scene of all) {
    const { calls } = play(scene);
    for (const { kind, id, seen } of calls.events().filter(({ kind }) => kind in STATES)) {
      calls.seek(seen);
      const { says, lift } = calls.pose().copies.find((copy) => calls.guard(copy.id) === id);
      assert.equal(says, STATES[kind], `${kind} at ${seen}`);
      if (says === "open") assert.ok(lift > 0.75, `${kind} at ${seen} shows a blade at ${lift}`);
    }
  }
});

test("the wire behind a contact rests while the contact is apart", () => {
  const { calls } = play(scenes[3]);
  calls.seek(10);
  assert.deepEqual(scenes[3].links.map(({ id }) => calls.wire(id)), ["live", "live", "rest", "live"]);
});

test("the first request of a line stands at the step, and the next one moves up after it", () => {
  const { calls } = play(trials[0].scene);
  const line = (t) => {
    calls.seek(t);
    return calls.pose().things.filter(({ leg }) => leg === "outside").map(({ line }) => Number(line.toFixed(1)));
  };
  assert.deepEqual([9.5, 10.5, 11.7, 11.9, 12.04, 12.1].map(line), [[0], [0, 1], [0, 1], [0.6], [0, 1], [0, 1]]);
});

test("no scene is crowded", () => {
  for (const scene of all) {
    const { calls } = play(scene);
    for (const t of times(calls.length)) {
      calls.seek(t);
      const { things, dots } = calls.pose();
      const at = (name) => things.filter(({ leg }) => leg === name);
      const seats = at("place").map(({ copy, place }) => copy + place);
      assert.equal(new Set(seats).size, seats.length, `one request in a place at ${t}`);
      const line = at("outside").map(({ line }) => line);
      assert.ok(line.length <= (scenes.includes(scene) ? 1 : 2), `the line at ${t}`);
      assert.ok(line.every((spot, i) => i === 0 || spot - line[i - 1] > 1 - 1e-6), `one request in a spot of the line at ${t}`);
      assert.equal(new Set(at("buyer").map(({ slot }) => slot)).size, at("buyer").length, `one answer in a slot at ${t}`);
      assert.ok(dots.length <= 3, `three dots at ${t}`);
    }
  }
});

test("the data of each scene with calls holds its rules", () => {
  for (const { entities, links, calls } of all) {
    const { length, still: time, price, status = [], silent, slow, legend, totals } = calls;
    const rises = (list) => list.every((t, i) => !i || t > list[i - 1]);
    assert.ok(rises(price) && rises(status) && rises(silent ?? slow));
    assert.ok(time > 0 && time < length - 0.6);
    assert.equal(legend.includes("limit"), Boolean(calls.atOnce));
    const run = play({ entities, links, calls }).calls.run;
    assert.ok(run.requests.every(({ got }) => got <= length - 0.3 + 1e-6), "each answer arrives before the light goes down");
    for (const { kind, of } of entities) if (kind === "breaker") assert.equal(entities.find(({ id }) => id === of).kind, "desk");
    for (const lang of ["pl", "en"]) {
      for (const name of legend) assert.ok(UI[lang].legend[name] && UI[lang].brief[name], name);
      for (const name of totals) assert.ok(UI[lang].stats[name], name);
    }
  }
});
