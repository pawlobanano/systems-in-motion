import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import { entity, tag } from "../web/facts.js";
import { fresh } from "../web/place.js";
import { Story } from "../web/story.js";
import { tie } from "../web/tie.js";
import { MODEL, Traffic } from "../web/traffic.js";
import { NUMBERS, UI } from "../web/words.js";
import { local } from "./lessons.mjs";
import loadBalancing from "../web/lessons/load-balancing.js";
import transactionalOutbox from "../web/lessons/transactional-outbox.js";

const labScene = (servers, rate) => loadBalancing.lab.step({ ...fresh(loadBalancing.lab), servers, rate }).scene;
const pl = UI.pl;
const glyphs = { server: "server", lb: "split", clients: "users" };
const live = (parts = {}) => ({ waiting: 2, full: false, served: 14, dropped: 0, healthy: true, down: false, slow: false, rate: MODEL.serviceRate, ...parts });
const quiet = () => {};

function hooks(scene) {
  const ends = new Map(scene.links.map((link) => [link.id, link.to]));
  const send = (link, kind, land) => land(ends.get(link));
  return { send, passed: quiet, chose: quiet, failed: quiet, missed: quiet, slowed: quiet, queued: quiet, hot: quiet, served: quiet, dropped: quiet, lost: quiet, beat: quiet, state: quiet, inFlight: () => 0, ready: () => true, paused: () => false, pose: quiet };
}

const begin = (scene) => new (scene.story ? Story : Traffic)(scene, hooks(scene));

function play(run, seconds) {
  for (let i = 0; i < seconds * 50; i++) run.tick(0.02);
}

function card(scene, run, id, { lang = "pl" } = {}) {
  const { kind, label, about, rows, hand } = scene.entities.find((e) => e.id === id);
  const seen = { kind, name: local(label, lang), about: local(about, lang), rows, hand, live: run.read(id) };
  return entity(seen, UI[lang], { model: MODEL, glyphs, number: NUMBERS[lang], tie: (text) => tie(text, lang) });
}

test("tag gives the label parts and the data-key string", () => {
  assert.deepEqual(tag(live(), pl), { key: "|14|2|0", status: null, served: 14, waiting: 2, dropped: 0 });
  assert.deepEqual(tag(live({ down: true, healthy: false, dropped: 3 }), pl), { key: "niezdrowy|14||3", status: "niezdrowy", served: 14, waiting: null, dropped: 3 });
  assert.deepEqual(tag(live({ healthy: false }), pl), { key: "niezdrowy|14|2|0", status: "niezdrowy", served: 14, waiting: 2, dropped: 0 });
  assert.equal(tag(live({ down: true }), pl).status, "nie działa");
  assert.equal(tag(live({ healthy: false }), UI.en).key, "unhealthy|14|2|0");
});

test("the tag key changes only with a shown part", () => {
  const down = tag(live({ down: true }), pl).key;
  assert.equal(tag(live({ down: true, waiting: 6, full: true }), pl).key, down);
  assert.equal(tag(live({ full: true }), pl).key, tag(live(), pl).key);
  assert.notEqual(tag(live({ served: 15 }), pl).key, tag(live(), pl).key);
  assert.notEqual(tag(live({ waiting: 3 }), pl).key, tag(live(), pl).key);
  assert.notEqual(tag(live({ dropped: 1 }), pl).key, tag(live(), pl).key);
});

test("a server card has its state, queue, served and dropped rows with raw numbers", () => {
  const scene = loadBalancing.steps[0].scene;
  const run = begin(scene);
  assert.deepEqual(card(scene, run, "app-1"), {
    glyph: "server",
    name: "app-1",
    kind: "serwer aplikacji",
    rows: [
      ["stan", "działa"],
      ["czeka w kolejce", 0],
      ["obsłużone", 0],
      ["odrzucone", 0],
    ],
    note: pl.card.model(MODEL),
    moves: [],
  });
  while (!run.read("app-1").full) play(run, 0.1);
  const { waiting, served, dropped } = run.read("app-1");
  assert.deepEqual(card(scene, run, "app-1").rows, [
    ["stan", "przeciążony · kolejka pełna"],
    ["czeka w kolejce", waiting],
    ["obsłużone", served],
    ["odrzucone", dropped],
  ]);
  assert.deepEqual(
    card(scene, run, "app-1", { lang: "en" }).rows.map(([label]) => label),
    ["state", "waiting in queue", "served", "rejected"],
  );
});

test("a server card says that the server is broken and then that the load balancer skips it", () => {
  const scene = labScene(2, 6);
  const run = begin(scene);
  const state = () => card(scene, run, "app-1").rows[0][1];
  assert.equal(state(), "działa");
  run.toggle("app-1");
  assert.equal(state(), "nie działa");
  play(run, 2 * MODEL.checkEvery + 0.1);
  assert.equal(state(), "nie działa · niezdrowy: load balancer go omija");
  run.toggle("app-1");
  assert.equal(state(), "niezdrowy: load balancer go omija");
});

test("the reader can break, repair and slow a shape that has the hand of the lab, and no other shape", () => {
  const words = pl.card;
  const scene = labScene(2, 6);
  const run = begin(scene);
  const crash = { act: "toggle", hint: words.turnOff, label: words.breakServer, icon: "hammer", tool: "break" };
  assert.deepEqual(card(scene, run, "app-1").moves, [crash, { act: "drag", hint: words.slowDown, label: words.slowServer, icon: "clock" }]);
  run.drag("app-1");
  assert.deepEqual(card(scene, run, "app-1").moves, [crash, { act: "drag", hint: words.speedUp, label: words.speedServer, icon: "clock" }]);
  run.toggle("app-1");
  assert.deepEqual(card(scene, run, "app-1").moves, [{ act: "toggle", hint: words.turnOn, label: words.repairServer, icon: "wrench", tool: "repair" }]);
  assert.deepEqual(card(scene, run, "lb").moves, []);
  const [step] = loadBalancing.steps;
  assert.deepEqual(card(step.scene, begin(step.scene), "app-1").moves, []);
});

test("a slow server says so on its card, with its own rate", () => {
  const scene = labScene(2, 1);
  const run = begin(scene);
  run.drag("app-1");
  for (const [lang, word, note] of [["pl", "spowolniony", "Model uproszczony: 1 żądanie/s, w kolejce najwyżej 7."], ["en", "slowed", "Simplified model: 1 request/s, at most 7 waiting."]]) {
    const { rows, note: said } = card(scene, run, "app-1", { lang });
    assert.deepEqual([rows[0][1], said], [word, note]);
  }
  const state = () => card(scene, run, "app-1").rows[0][1];
  run.toggle("app-1");
  assert.equal(state(), "nie działa");
  run.toggle("app-1");
  assert.equal(state(), "spowolniony");
});

test("the load balancer and the clients have their own rows and no model note", () => {
  const scene = labScene(3, 7.8);
  const run = begin(scene);
  const lb = card(scene, run, "lb");
  assert.deepEqual([lb.glyph, lb.kind, lb.note], ["split", "rozdziela żądania między serwery", null]);
  assert.deepEqual(lb.rows, [["algorytm", "round robin"], ["zdrowe serwery", "3/3"]]);
  assert.deepEqual(card(scene, run, "clients").rows, [["żądań na sekundę", "7,8"]]);
  assert.deepEqual(card(scene, run, "clients", { lang: "en" }).rows, [["requests per second", "7.8"]]);
  assert.equal(entity(null, pl, {}), null);
});

function cards(step, seconds, lang) {
  const { scene } = transactionalOutbox.steps[step];
  const run = begin(scene);
  play(run, seconds / 0.8);
  return Object.fromEntries(
    scene.entities.map(({ id }) => {
      const { kind, rows, note, moves } = card(scene, run, id, { lang });
      assert.deepEqual([note, moves], [null, []]);
      return [id, [kind, ...rows.map((row) => row.join(": "))]];
    }),
  );
}

test("the cards of the outbox lesson hold their line and their rows in Polish", () => {
  assert.deepEqual(cards(0, 8, "pl"), {
    service: ["przyjmuje zamówienia i\u00a0zapisuje je w\u00a0bazie danych", "stan: nie działa"],
    db: ["baza serwisu zamówień: przechowuje wiersze zatwierdzonych transakcji", "zamówienia: 2"],
    broker: ["przekazuje wiadomości do magazynu", "przyjęte wiadomości: 1"],
    warehouse: ["konsument: pakuje paczkę, gdy przyjdzie wiadomość", "paczki: 1"],
  });
  assert.deepEqual(cards(1, 8, "pl"), {
    service: ["przyjmuje zamówienia i\u00a0zapisuje je w\u00a0bazie danych", "stan: nie działa"],
    db: ["baza serwisu zamówień: przechowuje wiersze zatwierdzonych transakcji", "zamówienia: 2", "czekające wiadomości: 1"],
    relay: ["wysyła wiadomości z\u00a0outboxa do brokera", "stan: działa"],
    broker: ["przekazuje wiadomości do magazynu", "przyjęte wiadomości: 1"],
    warehouse: ["konsument: pakuje paczkę, gdy przyjdzie wiadomość", "paczki: 1"],
  });
});

test("the cards of the third outbox step name the idempotent consumer and the repeated messages", () => {
  assert.deepEqual(cards(2, 9.5, "en"), {
    service: ["takes the orders and saves them in the database", "state: running"],
    db: ["the order service's own database: keeps the rows of committed transactions", "orders: 1", "waiting messages: 0"],
    relay: ["sends the messages from the outbox to the broker", "state: running"],
    broker: ["passes the messages to the warehouse", "messages received: 2"],
    warehouse: ["idempotent consumer: a repeated message changes nothing", "parcels: 1", "repeated messages: 1"],
  });
  assert.deepEqual(cards(2, 4, "pl").relay, ["wysyła wiadomości z\u00a0outboxa do brokera", "stan: nie działa"]);
});

test("the cards of the step with two writes count the messages with no ack and the numbers on the list", () => {
  const { service, db, relay, broker, warehouse } = cards(3, 8, "pl");
  assert.deepEqual([service, db, relay], [cards(1, 1, "pl").service, [cards(1, 1, "pl").db[0], "zamówienia: 1", "czekające wiadomości: 0"], cards(1, 1, "pl").relay]);
  assert.deepEqual(broker, ["trzyma wiadomość, dopóki magazyn nie odeśle ack", "przyjęte wiadomości: 1", "czekają na ack: 1"]);
  assert.deepEqual(warehouse, ["konsument: zapisuje paczkę i\u00a0numer wiadomości we własnej bazie", "stan: działa", "paczki: 2", "numery na liście: 0"]);
  assert.deepEqual(cards(3, 14.5, "en").warehouse, ["consumer: saves the parcel and the message number in its own database", "state: down", "parcels: 1", "numbers on the list: 2"]);
  assert.equal(cards(3, 9, "pl").broker.at(-1), "czekają na ack: 1");
  assert.deepEqual(cards(3, 18.9, "en").broker, ["keeps a message until the warehouse sends the ack", "messages received: 1", "waiting for the ack: 0"]);
});

test("the cards of the last outbox step show the last number of the relay and count no waiting messages", () => {
  const { db, relay, warehouse } = cards(4, 15.4, "pl");
  assert.deepEqual(db.slice(1), ["zamówienia: 2"]);
  assert.deepEqual(relay, ["pamięta ostatni wysłany numer i\u00a0szuka w\u00a0outboxie większych", "ostatni wysłany numer: 3"]);
  assert.deepEqual(warehouse, ["konsument: pakuje paczkę, gdy przyjdzie wiadomość", "paczki: 0"]);
  assert.deepEqual(cards(4, 1, "en").relay, ["remembers the last number that it sent and looks in the outbox for greater ones", "last number sent: 0"]);
});

test("each total, legend row, card row and state of both lessons has a word in both languages", () => {
  const states = new Set();
  const watch = (scene, act = quiet) => {
    const run = begin(scene);
    for (const lang of ["pl", "en"]) {
      const { stats, legend, brief } = UI[lang];
      for (const { name } of run.totals()) assert.equal(typeof stats[name], "string", `${lang} ${name}`);
      for (const name of run.legend()) assert.equal(typeof (brief[name] ?? legend[name]), "string", `${lang} ${name}`);
      for (const name of run.legend()) assert.equal(typeof legend[name], "string", `${lang} ${name}`);
    }
    for (let i = 0; i < 30; i++) {
      act(run, i);
      play(run, 0.5);
      for (const { id } of scene.entities) {
        for (const state of run.read(id).state ?? []) states.add(state);
        for (const lang of ["pl", "en"]) for (const [label, value] of card(scene, run, id, { lang }).rows) assert.match(`${label}: ${value}`, /^(?!undefined)[^:]+: (?!undefined).+$/);
      }
    }
  };
  for (const { steps } of [loadBalancing, transactionalOutbox]) for (const { scene } of steps) watch(scene);
  watch(labScene(2, 12), (run, i) => i % 10 === 9 && run.toggle("app-1"));
  watch(labScene(1, 4), (run, i) => i === 9 && run.drag("app-1"));
  assert.deepEqual([...states].sort(), ["broken", "full", "overloaded", "running", "slowed", "unhealthy"]);
});

test("the label parts of a jammed server show its dropped requests", () => {
  const run = begin(labScene(3, 12));
  play(run, 10);
  const parts = tag(run.read("app-1"), pl);
  assert.match(parts.key, /^\|\d+\|\d+\|\d+$/);
  assert.ok(parts.dropped > 0);
});

test("facts.js imports nothing", () => {
  const source = readFileSync(new URL("../web/facts.js", import.meta.url), "utf8");
  assert.doesNotMatch(source, /^import /m);
  assert.doesNotMatch(source, /\b(window|document|location|matchMedia)\b/);
});
