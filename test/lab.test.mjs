import assert from "node:assert/strict";
import { test } from "node:test";
import { Calls } from "../web/calls.js";
import { page } from "../web/caption.js";
import { entity } from "../web/facts.js";
import { Herds, settings } from "../web/herds.js";
import circuitBreaker from "../web/lessons/circuit-breaker.js";
import { lessons, local } from "./lessons.mjs";
import { notes } from "../web/lessons/notes.js";
import thunderingHerd from "../web/lessons/thundering-herd.js";
import transactionalOutbox from "../web/lessons/transactional-outbox.js";
import { fresh, views } from "../web/place.js";
import { Story } from "../web/story.js";
import { NUMBERS, UI } from "../web/words.js";
import { every, shown } from "./choices.mjs";
import { play as playHerd, results, trials as herds } from "./herds.mjs";
import { second, trials } from "./outages.mjs";
import { faults } from "./rules.mjs";
import { rival } from "./herd-rival.mjs";

const { lab } = transactionalOutbox;
const all = every(lab);
const breaker = circuitBreaker.lab;
const herd = thunderingHerd.lab;
const stories = [{ lab, counts: [12, 144, 3], leads: 9 }, { lab: breaker, counts: [13, 432, 4] }, { lab: herd, counts: [12, 192, 3] }].map((one) => ({ leads: one.counts[0], ...one, all: every(one.lab) }));
const hooks = { ready: () => true, paused: () => false, state() {}, pose() {} };
const run = (scene) => new (scene.story ? Story : scene.calls ? Calls : Herds)(scene, hooks);
const plain = (value) => JSON.stringify(value, (_, part) => (part instanceof Map ? [...part] : part));

function play({ scene }, t) {
  const story = new Story(scene, { ready: () => true, paused: () => false, state() {}, pose() {} });
  story.time = t;
  const { length, orders: all } = scene.story;
  const doors = all.flatMap(({ at, sends, deliveries = [] }) => [...sends, ...deliveries].flatMap(({ door }) => (door === undefined ? [] : [at + door])));
  const { orders, parcels, doubled = 0, missing = 0, stray = 0 } = Object.fromEntries(story.totals().map(({ name, value }) => [name, value]));
  return { orders, deliveries: doors.reduce((sum, door) => sum + Math.floor((t - door) / length) + 1, 0), parcels, doubled, missing, stray };
}

const WRITES = { none: [["parcel"]], parcel: [["parcel"], ["number"]], number: [["number"], ["parcel"]], both: [["parcel", "number"]] };

const ACTS = { commit: [["order"], ["message"]], send: [["message"], ["order"]], outbox: [["order", "message"]] };

function done(service, crash) {
  const acts = ACTS[service];
  const commit = acts.findIndex((act) => act.includes("order"));
  return acts.slice(0, crash === "before" ? commit : commit + 1).flat();
}

function rules({ test: chosen, service, crash: moment, relay, warehouse }) {
  const crash = chosen === "warehouse";
  const [list, parcels, saved] = [new Set(), [], new Set()];
  let deliveries = 0;
  const deliver = (n) => {
    const commits = crash ? WRITES[warehouse] : [["parcel"]];
    for (let turn = 0; ; turn++) {
      deliveries++;
      if (list.has(n)) return;
      const done = crash && turn === 0 ? commits.slice(0, 1) : commits;
      for (const what of done.flat()) what === "number" ? list.add(n) : parcels.push(n);
      if (!crash || turn > 0) return;
    }
  };
  if (chosen === "relay") {
    let last = 0;
    const look = (open) => {
      if (relay === "waits" && open) return;
      for (const n of [...saved].sort()) if (n > last) deliver((last = n));
    };
    saved.add(2);
    look(true);
    saved.add(1);
    look(false);
  } else {
    const acts = crash ? ["order", "message"] : done(service, moment);
    if (acts.includes("order")) saved.add(1);
    if (acts.includes("message")) deliver(1);
  }
  const of = (n) => parcels.filter((parcel) => parcel === n).length;
  const sum = (count) => [...saved].reduce((total, n) => total + count(of(n)), 0);
  return { orders: saved.size, deliveries, parcels: parcels.length, doubled: sum((n) => Math.max(0, n - 1)), missing: sum((n) => Number(n === 0)), stray: parcels.filter((n) => !saved.has(n)).length };
}

test("every choice of every lab gives a scene, a text in both languages and the same answer each time", () => {
  for (const lesson of lessons.filter((lesson) => lesson.lab)) {
    for (const values of every(lesson.lab)) {
      const step = lesson.lab.step(values);
      assert.equal(plain(lesson.lab.step(values)), plain(step));
      for (const lang of ["pl", "en"]) {
        const text = page({ lesson, index: 0, lab: true, step }, UI[lang], lang, () => true);
        assert.ok([text.title, text.lead, ...text.body, ...text.watch].every((words) => typeof words === "string" && words), plain(values));
        assert.ok(text.alt, plain(values));
      }
    }
  }
});

test("each lab starts with a design that fails", () => {
  assert.deepEqual(fresh(breaker), { test: "places", places: "long", threshold: "one", pause: "two", slow: "long" });
  assert.deepEqual(fresh(herd), { test: "cache", cache: "step", database: "free", buyers: "same" });
  assert.deepEqual(fresh(lab), { test: "warehouse", service: "commit", relay: "now", warehouse: "none", crash: "after" });
});

test("the text of each choice starts with the title of its setting, and only the note stays the same", () => {
  for (const { lab, all, counts: [settings, , tests], leads } of stories) {
    const titles = new Map(lab.controls.flatMap(({ id, options }) => options.map((option) => [`${id} ${option.id}`, option.title])));
    const steps = new Map(all.map((values) => [shown(values), lab.step(values)]));
    for (const [choice, { lead }] of steps) assert.equal(lead, titles.get(choice.split(" ").slice(0, 2).join(" ")));
    const kinds = (part) => new Set([...steps.values()].map((step) => step[part])).size;
    assert.deepEqual(["lead", "alt", "watch", "note"].map(kinds), [leads, settings, tests, 1]);
  }
});

test("the settings of one test have names of one form", () => {
  for (const { of, options } of stories.flatMap(({ lab }) => lab.controls)) for (const lang of ["pl", "en"]) assert.deepEqual(new Set(options.map(({ name }) => local(name, lang).split("\n").length)), new Set([of ? 2 : 1]));
});

test("the names of the tests of one lab fit into one row of the phone", () => {
  for (const { lab } of lessons) for (const { options } of lab.controls.filter(({ id }) => id === "test")) for (const lang of ["pl", "en"]) assert.ok(options.map(({ name }) => local(name, lang)).join("").length <= 28);
});

test("a setting that the bar does not show changes nothing", () => {
  for (const { lab, all, counts: [settings, sets] } of stories) {
    const seen = new Map();
    for (const values of all) {
      const now = plain(lab.step(values));
      assert.equal(seen.get(shown(values)) ?? now, now);
      seen.set(shown(values), now);
    }
    assert.deepEqual([all.length, seen.size, new Set(seen.values()).size], [sets, settings, settings]);
  }
});

test("each choice keeps the rules of a scene", () => {
  for (const values of all) assert.deepEqual(faults(lab.step(values).scene), [], shown(values));
});

test("each choice ends with the result of the truth table, in the still picture and at its end", () => {
  const table = {};
  for (const values of all) {
    const step = lab.step(values);
    const { still, length } = step.scene.story;
    const result = rules(values);
    assert.deepEqual(play(step, still), result, shown(values));
    assert.deepEqual(play(step, length), result, shown(values));
    table[shown(values)] = Object.values(result).join(" ");
  }
  assert.deepEqual(table, {
    "service commit before": "0 0 0 0 0 0",
    "service commit after": "1 0 0 0 1 0",
    "service send before": "0 1 1 0 0 1",
    "service send after": "1 1 1 0 0 0",
    "service outbox before": "0 0 0 0 0 0",
    "service outbox after": "1 1 1 0 0 0",
    "relay now": "2 1 1 0 1 0",
    "relay waits": "2 2 2 0 0 0",
    "warehouse none": "1 2 2 1 0 0",
    "warehouse parcel": "1 2 2 1 0 0",
    "warehouse number": "1 2 0 0 1 0",
    "warehouse both": "1 2 1 0 0 0",
  });
});

test("each choice of the breaker lab ends with the harms of the written table, at its still picture, at its end and in a second model", () => {
  const harms = {
    "places long": [4, 0],
    "places short": [2, 0],
    "places long-breaker": [2, 2],
    "places short-breaker": [0, 1],
    "threshold one": [0, 4],
    "threshold two": [0, 1],
    "threshold four": [2, 3],
    "pause two": [1, 1],
    "pause six": [0, 1],
    "pause twelve": [0, 3],
    "slow long": [4, 0],
    "slow short": [0, 4],
    "slow limit": [0, 3],
  };
  assert.deepEqual(trials.map(({ name }) => name), Object.keys(harms));
  for (const { name, scene, settings } of trials) {
    const { still, length } = scene.calls;
    for (const t of [still, length - 0.01]) {
      const calls = run(scene);
      calls.seek(t);
      assert.deepEqual(calls.totals().map(({ value }) => value), harms[name], `${name} at ${t}`);
    }
    const found = second(settings);
    assert.deepEqual(scene.calls.totals.map((total) => found[total]), harms[name], name);
  }
});

const HERDS = {
  "cache step": { totals: [4, 2], order: 1.8, list: 3.8 },
  "cache longer": { totals: [4, 2], order: 1.8, list: 3.8 },
  "cache single": { totals: [1, 0], order: 0, list: 3.8 },
  "cache places": { totals: [4, 0], order: 0, list: 3.8 },
  "database free": { totals: [1, 0, 12.8], still: [1, 0, null], order: 0, list: 12.8 },
  "database all": { totals: [4, 2, 12.8], still: [4, 2, null], order: 3.4, list: 12.8 },
  "database one": { totals: [2, 1, 8.8], still: [2, 1, null], order: 1.8, list: 8.8 },
  "database stop": { totals: [2, 0, 9.6], still: [2, 0, null], order: 0, list: 9.6 },
  "buyers same": { totals: [5.6, 1], still: [null, 1], order: 2.4, last: 5.6 },
  "buyers later": { totals: [7.6, 1], still: [null, 1], order: 2.4, last: 7.6 },
  "buyers short": { totals: [6.5, 1], still: [null, 1], order: 1.2, last: 6.5 },
  "buyers wide": { totals: [8.3, 0], still: [null, 0], order: 0.4, last: 8.3 },
};
const micro = (value) => Math.round(value * 1e6) / 1e6;

test("each choice of the herd lab ends with the results of the written table, at its still picture and at its end", () => {
  assert.deepEqual(herds.map(({ name }) => name), Object.keys(HERDS));
  for (const { name, scene } of herds) {
    const { herds: played } = playHerd(scene);
    const { totals, still = totals } = HERDS[name];
    const at = (t) => (played.seek(t), played.totals().map(({ value }) => value));
    assert.deepEqual([at(scene.herd.still), at(scene.herd.length - 0.01)], [still, totals], name);
    const { shelf, queries } = played.run;
    const first = queries.find(({ kind }) => kind === "list")?.asked;
    const stored = shelf.find(({ t, state }) => t > 0 && state === "fresh")?.t;
    const { order, last } = results(settings(scene));
    assert.deepEqual([order, first && micro(stored - first), last[0]], [HERDS[name].order, HERDS[name].list, HERDS[name].last], name);
  }
});

test("the time to the new list stands in the opening picture, waits for the list in the run and is red when only the query that hung brought it", () => {
  const written = { "database free": [12.8, true], "database all": [12.8, true], "database one": [8.8, false], "database stop": [9.6, false] };
  for (const [name, [value, warn]] of Object.entries(written)) {
    const { scene } = herds.find((one) => one.name === name);
    const time = (herds) => herds.totals().at(-1);
    const shown = { name: "renewed", unit: "s", value, warn };
    assert.deepEqual(time(playHerd(scene, { paused: true }).herds), shown, name);
    const { herds: played } = playHerd(scene);
    const seen = (t) => (played.seek(t), time(played));
    for (const t of [0, 1 + value - 0.01]) assert.deepEqual(seen(t), { ...shown, value: null, warn: false }, `${name} at ${t}`);
    for (const t of [1 + value + 0.01, scene.herd.length]) assert.deepEqual(seen(t), shown, `${name} at ${t}`);
  }
});

test("the time of the last answer stands in the opening picture, waits for that answer in the run and is never red", () => {
  const written = { "buyers same": 5.6, "buyers later": 7.6, "buyers short": 6.5, "buyers wide": 8.3 };
  for (const [name, value] of Object.entries(written)) {
    const { scene } = herds.find((one) => one.name === name);
    const time = (herds) => herds.totals()[0];
    const shown = { name: "last", unit: "s", value, warn: false };
    assert.deepEqual(time(playHerd(scene, { paused: true }).herds), shown, name);
    const { herds: played } = playHerd(scene);
    const seen = (t) => (played.seek(t), time(played).value);
    assert.deepEqual([0, 0.99 + value, 1.01 + value, scene.herd.length].map(seen), [null, null, value, value], name);
  }
});

test("a second model, written only from the words of the lesson, gives the same results for each choice of the herd lab", () => {
  const arrivals = { lists: [1, 2, 3, 4, 5, 6, 7, 8, 9], orders: [1.4, 5.6, 7.6, 9.6], expiry: 2.6, life: 10 };
  const cold = { lists: [1, 2, 3, 4], orders: [7.6, 10.6], expiry: 0, life: 10, share: true, hang: 12 };
  const returns = (...waits) => ({ orders: [4.2, 6.2], failure: 1, waits });
  const words = {
    "cache step": arrivals,
    "cache longer": { ...arrivals, expiry: 4.6, life: 12 },
    "cache single": { ...arrivals, share: true },
    "cache places": { ...arrivals, places: 4 },
    "database free": cold,
    "database all": { ...cold, patience: 5, leaves: "all" },
    "database one": { ...cold, patience: 5 },
    "database stop": { ...cold, timeout: 5 },
    "buyers same": returns(2, 2, 2, 2),
    "buyers later": returns(4, 4, 4, 4),
    "buyers short": returns(2.1, 2.5, 2.3, 2.8),
    "buyers wide": returns(2.4, 4.5, 3.5, 6.2),
  };
  for (const { name, scene } of herds) {
    const other = rival(words[name]);
    const { asked, order, delayed, buyer, last } = results(settings(scene));
    assert.deepEqual([asked, delayed, order, buyer], [other.queries, other.orderWait.filter((wait) => wait > 1).length, Math.max(...other.orderWait), Math.max(0, ...other.listWait)], name);
    if (HERDS[name].list) assert.equal(micro(other.stored - (scene.herd.fresh === undefined ? 1 : scene.herd.fresh === 4.6 ? 5 : 3)), HERDS[name].list, name);
    assert.equal(other.last ?? undefined, last[0], name);
  }
});

test("the rule that all ask is named after the one limit of nginx that stores no answer, and the note tells it from the other limit", () => {
  const step = herd.step({ ...fresh(herd), test: "database", database: "all" });
  const limits = [
    ["pl", /jak w nginx z samym limitem proxy_cache_lock_timeout/, /proxy_cache_lock_age\) .*zapisuje jego odpowiedź.*proxy_cache_lock_timeout\) .*odpowiedzi nie zapisuje/],
    ["en", /as in nginx with proxy_cache_lock_timeout alone/, /proxy_cache_lock_age\) .*stores its answer.*proxy_cache_lock_timeout\) .*does not store the answer/],
  ];
  for (const [lang, said, told] of limits) {
    assert.match(step.alt[lang], said);
    assert.ok(notes[thunderingHerd.id][thunderingHerd.steps[1].note].items.some(({ text }) => told.test(text[lang])), lang);
  }
});

test("inside one test of the herd lab only the named setting changes", () => {
  const changes = { cache: ["fresh", "life", "rule", "places"], database: ["limit", "then", "stop"], buyers: ["breaks", "base"] };
  for (const [test, names] of Object.entries(changes)) {
    const same = herds.filter(({ name }) => name.startsWith(test)).map(({ scene }) => Object.fromEntries(Object.entries(settings(scene)).filter(([name]) => name !== "still" && !names.includes(name))));
    for (const rest of same) assert.deepEqual(rest, same[0], test);
  }
});

test("the numbers in the sentence of each still picture of the herd lab are results of the model", () => {
  const said = { "database free": ["list"], "database all": ["order"], "database one": ["list", "order"], "database stop": ["list"], "buyers same": ["order"], "buyers later": ["order"], "buyers short": ["order"], "buyers wide": ["order", "last"] };
  for (const [name, keys] of Object.entries(said)) {
    const [chosen, setting] = name.split(" ");
    const { alt } = herd.step({ ...fresh(herd), test: chosen, [chosen]: setting });
    for (const key of keys) assert.ok(alt.pl.includes(`${String(HERDS[name][key]).replace(".", ",")} s`) && alt.en.includes(`${HERDS[name][key]} s`), `${name} ${key}`);
  }
});

test("each still picture of the herd lab shows what its sentence says", () => {
  const seen = Object.fromEntries(herds.map(({ name, scene }) => {
    const { herds: played, page } = playHerd(scene);
    played.seek(scene.herd.still);
    played.tick(0);
    const { shelf, stuck, stops, things } = page.pose;
    const marks = ({ same, hung, late }) => `${same === null ? "" : "="}${hung === null ? "" : " hangs"}${late === null ? "" : " late"}`;
    return [name, [shelf.state, stuck, ...stops.map(({ place }) => `stop ${place}`), ...things.filter(({ leg }) => leg !== "rail").map((thing) => `${thing.leg} ${thing.kind}${marks(thing)}`).sort()].join(", ")];
  }));
  assert.deepEqual(seen, {
    "cache step": "fresh, false, bay list=, bay list=, row order late, walk list",
    "cache longer": "fresh, false, bay list=, bay list=, row order late",
    "cache single": "empty, false, back order, bay list, ledge list, ledge list, ledge list",
    "cache places": "empty, false, bay list, bay list, bay list, bay order, down list",
    "database free": "empty, true, bay list hangs, ledge list, ledge list, ledge list",
    "database all": "empty, true, bay list, bay list hangs, row list, row order late",
    "database one": "empty, true, bay list, bay list hangs, ledge list, ledge list, row order late",
    "database stop": "empty, false, stop 0, down list, ledge list, ledge list, ledge list",
    "buyers same": "fresh, false, bay own, bay own, row order, row order late",
    "buyers later": "fresh, false, bay own, bay own, row order late",
    "buyers short": "fresh, false, back own, bay own, bay own, row order late, row own",
    "buyers wide": "fresh, false, bay order, bay own, rest own, rest own, rest own",
  });
});

test("a query that hangs fills no podium, and its sign and the word on the database come when a healthy query would end", () => {
  const { herds: played, page } = playHerd(herds.find(({ name }) => name === "database stop").scene);
  const at = (t) => {
    played.seek(t);
    played.tick(0);
    const { leg, fill, hung } = page.pose.things.find(({ key }) => key === "list 0");
    return [leg, fill, hung, page.pose.stops, page.pose.stuck];
  };
  assert.deepEqual([at(4.3), at(4.5), at(6.5), at(7.2)[0], at(7.7).slice(2)], [["bay", 0, null, [], false], ["bay", 0, 0.1, [], true], ["up", 0, 2.1, [{ place: 0, age: 0.1 }], false], "bay", [null, [], false]]);
});

test("the database has a word for a query that hangs in each scene where one can hang", () => {
  for (const { name, scene } of herds) assert.equal(Boolean(scene.entities.find(({ kind }) => kind === "db").stuck), Boolean(scene.herd.hang), name);
});

test("inside one test of the breaker lab only the named setting changes", () => {
  const changes = { places: ["timeout", "breaker"], threshold: ["ratio"], pause: ["pause"], slow: ["timeout", "atOnce", "legend"] };
  for (const [test, names] of Object.entries(changes)) {
    const same = trials.filter(({ name }) => name.startsWith(test)).map(({ settings }) => Object.fromEntries(Object.entries(settings).filter(([name]) => name !== "still" && !names.includes(name))));
    for (const rest of same) assert.deepEqual(rest, same[0], test);
  }
});

test("each still picture of the breaker lab shows what its sentence says", () => {
  const seen = Object.fromEntries(trials.map(({ name, scene }) => {
    const calls = run(scene);
    calls.seek(scene.calls.still);
    const { silent, copies: [{ says, places, row }], things } = calls.pose();
    return [name, { silent, says, row: row.map((good) => (good ? "✓" : "✕")).join(""), places: places.filter(Boolean).length, outside: things.filter(({ leg, late }) => leg === "outside" && late).length, refused: things.some(({ sign }) => sign?.mark === "refused") }];
  }));
  assert.deepEqual(seen, {
    "places long": { silent: true, says: "closed", row: "✓✓✓✓", places: 2, outside: 2, refused: false },
    "places short": { silent: true, says: "closed", row: "✓✓✓✓", places: 2, outside: 1, refused: false },
    "places long-breaker": { silent: false, says: "half-open", row: "✓✓✕✕", places: 2, outside: 0, refused: true },
    "places short-breaker": { silent: false, says: "closed", row: "✓", places: 0, outside: 0, refused: false },
    "threshold one": { silent: false, says: "open", row: "✓✓✓✕", places: 1, outside: 0, refused: true },
    "threshold two": { silent: false, says: "closed", row: "✓", places: 0, outside: 0, refused: false },
    "threshold four": { silent: false, says: "open", row: "✕✕✕✕", places: 1, outside: 0, refused: true },
    "pause two": { silent: false, says: "closed", row: "✓", places: 0, outside: 0, refused: false },
    "pause six": { silent: false, says: "closed", row: "✓", places: 0, outside: 0, refused: false },
    "pause twelve": { silent: false, says: "open", row: "✓✓✕✕", places: 1, outside: 0, refused: true },
    "slow long": { silent: false, says: "closed", row: "✓✓✓✓", places: 2, outside: 2, refused: false },
    "slow short": { silent: false, says: "open", row: "✓✓✕✕", places: 1, outside: 0, refused: false },
    "slow limit": { silent: false, says: "closed", row: "✓✓✓", places: 2, outside: 0, refused: false },
  });
});

test("each warehouse setting has the transactions that its name says, in this order", () => {
  for (const values of all.filter(({ test: chosen }) => chosen === "warehouse")) {
    const [{ parcel, number }] = lab.step(values).scene.story.orders[0].deliveries;
    const ends = Object.entries({ parcel, number }).filter(([, write]) => write).map(([what, { commit, gone }]) => [what, commit ?? gone]);
    const times = [...new Set(ends.map(([, end]) => end))].sort((a, b) => a - b);
    assert.deepEqual(times.map((time) => ends.filter(([, end]) => end === time).map(([what]) => what)), WRITES[values.warehouse], shown(values));
  }
});

test("inside one test the crash, the late commit and the repeat come at equal times", () => {
  const events = ({ breaks, looks, length, totals, orders }) => plain([breaks, looks, length, totals, orders.map(({ at, dock, deliveries, commit }) => [at, dock, breaks.service ? null : commit, deliveries?.map(({ out, door }) => [out, door])])]);
  const seen = {};
  for (const values of all) (seen[values.test] ??= new Set()).add(events(lab.step(values).scene.story));
  assert.deepEqual(Object.values(seen).map(({ size }) => size), [1, 1, 1]);
});

test("the widest scene of the service test has each shape of its other designs", () => {
  const shapes = (values) => lab.step({ ...fresh(lab), test: "service", ...values }).scene.entities.map(({ id }) => id);
  const most = shapes(lab.widest);
  for (const service of Object.keys(ACTS)) for (const id of shapes({ service })) assert.ok(most.includes(id), `${service} ${id}`);
});

test("the pose of each choice has a number at every moment", () => {
  for (const values of all.filter((values, i) => all.findIndex((other) => shown(other) === shown(values)) === i)) {
    const { scene } = lab.step(values);
    const holes = new Set();
    const story = new Story(scene, { ready: () => true, paused: () => false, state() {}, pose: (pose) => JSON.stringify(pose, (key, value) => (Number.isNaN(value) && holes.add(key), value)) });
    for (let i = 0; i < scene.story.length * 50; i++) {
      story.time = i / 50;
      story.tick(0);
    }
    assert.deepEqual([...holes], [], shown(values));
  }
});

test("a hand on a shape of another test chooses that test, and no other shape has a hand", () => {
  for (const values of all) {
    const hands = lab.step(values).scene.entities.map(({ id, hand }) => [id, hand?.set?.test]);
    for (const [id, set] of hands) assert.equal(set, id !== values.test && id in values ? id : undefined);
  }
  const hands = Object.fromEntries(trials.map(({ name, scene }) => [name.split(" ")[0], scene.entities.map(({ id, hand, tested }) => [id, tested ? "tested" : hand?.set.test])]));
  assert.deepEqual(hands, {
    places: [["buyers", undefined], ["service", "tested"], ["breaker", "threshold"], ["carrier", "slow"]],
    threshold: [["buyers", undefined], ["service", "places"], ["breaker", "tested"], ["carrier", "slow"]],
    pause: [["buyers", undefined], ["service", "places"], ["breaker", "tested"], ["carrier", "slow"]],
    slow: [["buyers", undefined], ["service", "places"], ["breaker", "threshold"], ["carrier", "tested"]],
  });
  const owners = Object.fromEntries(herds.map(({ name, scene }) => [name.split(" ")[0], scene.entities.map(({ tested, hand }) => (tested ? "tested" : hand.set.test))]));
  assert.deepEqual(owners, { cache: ["buyers", "tested", "database"], database: ["buyers", "cache", "tested"], buyers: ["tested", "cache", "database"] });
});

test("the legend keeps the room of each scene that one press reaches, and a lab with no options needs none", () => {
  const legends = new Set(views(lab, fresh(lab)).flatMap(({ story }) => story.legend));
  assert.deepEqual([...legends].sort(), ["ack", "again", "line", "lost", "msg", "open", "pause", "row", "sent"]);
  const { lab: slider } = lessons[0];
  const plain = { ...slider, controls: slider.controls.filter(({ options }) => !options) };
  assert.deepEqual(views(plain, fresh(plain)), []);
});

test("each total, legend row, card row and hand of the lab has a word in both languages", () => {
  for (const lang of ["pl", "en"]) {
    const { stats, legend, brief, card } = UI[lang];
    for (const scene of stories.flatMap(({ lab }) => views(lab, fresh(lab)))) {
      const { entities } = scene;
      const story = scene.story ?? scene.calls ?? scene.herd;
      for (const name of story.totals) assert.ok(stats[name], name);
      for (const name of story.legend) assert.ok(legend[name] && (brief[name] ?? legend[name]), name);
      const live = run(scene);
      for (const { id, kind, rows, hand } of entities) {
        for (const name of rows) assert.ok(card[name] ?? stats[name], name);
        const seen = { kind, name: id, about: "", rows, hand, live: live.read(id) };
        const { moves } = entity(seen, UI[lang], { model: {}, glyphs: {}, number: NUMBERS[lang], tie: (text) => text });
        assert.deepEqual(moves, hand ? [{ ...hand, icon: "flask" }] : []);
        assert.ok(!hand || (hand.hint[lang] && hand.label[lang]));
      }
    }
  }
});
