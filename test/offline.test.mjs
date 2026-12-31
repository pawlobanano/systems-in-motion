import assert from "node:assert/strict";
import { beforeEach, test } from "node:test";
import { offline } from "../web/offline.js";

const HOUR = 60 * 60 * 1000;
const HERE = "#/circuit-breaker/2";

class Target {
  heard = {};

  addEventListener(type, run) {
    (this.heard[type] ??= []).push(run);
  }

  send(type) {
    for (const run of this.heard[type] ?? []) run({ type });
  }
}

class Worker extends Target {
  said = [];

  constructor(state) {
    super();
    this.state = state;
  }

  postMessage(word) {
    this.said.push(word);
  }

  turn(state) {
    this.state = state;
    this.send("statechange");
  }
}

let now;
let late;
let log;
let registration;
let workers;
let page;
let free;

function start({ installed = true, controlled = true, vendor = "Google Inc.", mark = null, type = "navigate" } = {}) {
  Object.assign(workers, { controller: controlled ? registration.active : null });
  page = Object.assign(new Target(), { hidden: false, querySelector: () => mark });
  Object.assign(globalThis, {
    document: page,
    history: { replaceState: (state, title, url) => log.push(url) },
    location: { reload: () => log.push("reload") },
    performance: { getEntriesByType: () => [{ type }] },
    setTimeout: (run, wait) => late.push(Object.assign(run, { wait })),
    clearTimeout: (id) => id && delete late[id - 1],
  });
  Object.defineProperty(globalThis, "navigator", { value: { serviceWorker: workers, vendor, storage: { persist: async () => log.push("persist") } }, configurable: true });
  return offline({ installed: () => installed, able: () => free, leave: () => log.push("leave") });
}

function arrives(state = "installing") {
  registration.installing = new Worker(state);
  registration.send("updatefound");
  return registration.installing;
}

function waits(worker) {
  Object.assign(registration, { installing: null, waiting: worker });
  worker.turn("installed");
}

const settle = () => new Promise((done) => setImmediate(done));

beforeEach((t) => {
  now = 1e12;
  late = [];
  free = true;
  log = [];
  t.mock.method(Date, "now", () => now);
  registration = Object.assign(new Target(), { installing: null, waiting: null, active: new Worker("activated"), update: async () => log.push("update") });
  workers = Object.assign(new Target(), {
    getRegistration: async () => registration,
    async register(name) {
      log.push(name);
      return registration;
    },
  });
});

test("the worker starts for an installed course and for a page that it already answers, and for no other", async () => {
  await start({ installed: false, controlled: false }).start();
  assert.deepEqual(log, []);
  await start({ installed: false }).start();
  assert.deepEqual(log.splice(0), ["./worker.js"]);
  await start({ controlled: false }).start();
  assert.deepEqual(log, ["./worker.js", "persist"]);
});

test("WebKit and the page of the program get no worker", async () => {
  for (const place of [{ vendor: "Apple Computer, Inc." }, { mark: {} }]) {
    const kept = start(place);
    await kept.start();
    assert.deepEqual([log, kept.seeks(true), kept.waits()], [[], false, false]);
  }
});

test("Firefox asks the reader about the storage, so the page does not ask Firefox", async () => {
  await start({ vendor: "" }).start();
  assert.deepEqual(log, ["./worker.js"]);
});

test("a browser with no workers, and one that refuses the worker, leave the page as it is", async (t) => {
  t.mock.method(console, "warn", () => {});
  workers.register = async () => Promise.reject(new Error("private window"));
  await start().start();
  workers = undefined;
  Object.defineProperty(globalThis, "navigator", { value: { vendor: "Google Inc." }, configurable: true });
  const kept = offline({ installed: () => true, able: () => free, leave() {} });
  await kept.start();
  assert.deepEqual([log, kept.seeks(true), kept.waits()], [[], false, false]);
});

test("the first snapshot is no new version", async () => {
  registration.active = null;
  const kept = start({ controlled: false });
  await kept.start();
  waits(arrives());
  assert.equal(kept.waits(), false);
});

test("a new version tells the row when it waits, and a press takes it", async () => {
  const kept = start();
  const told = [];
  kept.follow(() => told.push(kept.waits()));
  await kept.start();
  const worker = arrives();
  assert.equal(kept.waits(), false);
  waits(worker);
  assert.deepEqual([kept.waits(), told.at(-1)], [true, true]);
  let over = null;
  kept.take().then((taken) => (over = taken));
  assert.deepEqual(worker.said, ["take"]);
  worker.turn("activating");
  await settle();
  assert.equal(over, null);
  worker.turn("activated");
  await settle();
  assert.equal(over, true);
  log.length = 0;
  kept.load(HERE);
  assert.deepEqual(log, [HERE, "reload"]);
});

test("a version that does not take over ends the wait and keeps the offer", async () => {
  for (const end of [() => late.at(-1)(), (worker) => worker.turn("redundant")]) {
    registration.waiting = new Worker("installed");
    const kept = start();
    await kept.start();
    const over = kept.take();
    end(registration.waiting);
    assert.deepEqual([await over, kept.waits()], [false, true]);
  }
});

test("a version that waited before this start shows at once", async () => {
  registration.waiting = new Worker("installed");
  const kept = start();
  await kept.start();
  assert.equal(kept.waits(), true);
});

test("a window whose version another window replaced keeps the offer, and its press waits for nothing", async () => {
  const kept = start();
  await kept.start();
  workers.send("controllerchange");
  assert.deepEqual([kept.waits(), await kept.take()], [true, true]);
});

test("a page that comes back asks for a new version one time an hour, and again after a dead network", async () => {
  await start().start();
  log.length = 0;
  const back = async (after) => {
    now += after;
    page.send("visibilitychange");
    await settle();
    return log.splice(0);
  };
  assert.deepEqual(await back(HOUR - 1), []);
  page.hidden = true;
  assert.deepEqual(await back(1), []);
  page.hidden = false;
  const { update } = registration;
  registration.update = () => Promise.reject(new Error("no network"));
  assert.deepEqual(await back(0), []);
  registration.update = update;
  assert.deepEqual([await back(0), await back(0), await back(HOUR)], [["update"], [], ["update"]]);
});

test("only a page of the worker looks for an unknown address, and not after its own reload", () => {
  assert.deepEqual([start().seeks(true), start({ type: "reload" }).seeks(true), start({ type: "reload" }).seeks(false), start({ controlled: false }).seeks(true)], [true, false, true, false]);
});

test("the search for an address waits for the files of a new version, and opens the address in it", async () => {
  const kept = start();
  let worker;
  registration.update = async () => (worker = arrives());
  const found = kept.seek();
  await settle();
  waits(worker);
  assert.equal(await found, true);
  kept.load(HERE);
  assert.deepEqual(log, [HERE, "reload"]);
});

test("the search ends with no new version, with a broken one, with a dead network and with one that never answers", async () => {
  assert.equal(await start().seek(), false);

  let worker;
  registration.update = async () => (worker = arrives());
  const broken = start().seek();
  await settle();
  registration.installing = null;
  worker.turn("redundant");
  assert.equal(await broken, false);

  registration.update = () => Promise.reject(new Error("no network"));
  assert.equal(await start().seek(), false);

  registration.update = () => new Promise(() => {});
  late.length = 0;
  const silent = start().seek();
  await settle();
  late.shift()();
  assert.equal(await silent, false);

  workers.getRegistration = async () => undefined;
  assert.equal(await start().seek(), false);
});

const AWAY = 3000;
const goes = (hidden) => {
  page.hidden = hidden;
  page.send("visibilitychange");
};
const rests = () => late.findLast((run) => run?.wait === AWAY);

async function waiting() {
  registration.waiting = new Worker("installed");
  await start().start();
  log.length = 0;
  return registration.waiting;
}

test("a version that waits takes over some seconds after the reader left, and the page loads again", async () => {
  const worker = await waiting();
  assert.equal(rests(), undefined);
  goes(true);
  rests()();
  assert.deepEqual([worker.said, log], [["take"], []]);
  worker.turn("activated");
  await settle();
  assert.deepEqual(log, ["leave"]);
});

test("a version that comes while the reader is away takes over too", async () => {
  await start().start();
  goes(true);
  assert.equal(rests(), undefined);
  const worker = arrives();
  waits(worker);
  rests()();
  assert.deepEqual(worker.said, ["take"]);
});

test("a version that takes over at once, because no window has the old worker, comes at the next absence too", async () => {
  const kept = start({ controlled: false });
  await kept.start();
  const worker = arrives();
  worker.turn("activated");
  registration.installing = null;
  assert.equal(kept.waits(), true);
  goes(true);
  rests()();
  await settle();
  assert.equal(log.at(-1), "leave");
});

test("a short look at another window changes nothing", async () => {
  const worker = await waiting();
  goes(true);
  goes(false);
  assert.equal(rests(), undefined);
  assert.deepEqual(worker.said, []);
});

test("a reader who comes back before the version took over keeps the page, and it loads at the next absence", async () => {
  const worker = await waiting();
  goes(true);
  rests()();
  goes(false);
  registration.waiting = null;
  worker.turn("activated");
  workers.send("controllerchange");
  await settle();
  assert.deepEqual(log, []);
  goes(true);
  rests()();
  await settle();
  assert.deepEqual(log, ["leave"]);
});

test("the version waits while a load would lose something, before it takes over and after", async () => {
  const worker = await waiting();
  free = false;
  goes(true);
  rests()();
  assert.deepEqual(worker.said, []);
  free = true;
  rests()();
  free = false;
  worker.turn("activated");
  await settle();
  assert.deepEqual([worker.said, log], [["take"], []]);
});

test("a window that still loads while another one takes the new version starts again, so it mixes no two versions", async () => {
  const kept = start();
  workers.send("controllerchange");
  assert.deepEqual(log.splice(0), ["reload"]);
  registration.waiting = new Worker("installed");
  await kept.seek();
  log.length = 0;
  kept.take();
  workers.send("controllerchange");
  assert.deepEqual([log, kept.waits()], [[], true]);
});
