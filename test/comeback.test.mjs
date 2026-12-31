import assert from "node:assert/strict";
import { beforeEach, test } from "node:test";

const AWAY = 3000;
const STEP = "#/transactional-outbox/2";
const LAB = "#/transactional-outbox/lab";

class Target {
  heard = {};

  addEventListener(type, run) {
    (this.heard[type] ??= []).push(run);
  }

  send(type) {
    for (const run of this.heard[type] ?? []) run({ type });
  }
}

const worker = Object.assign(new Target(), { state: "activated", said: 0, postMessage: () => worker.said++ });
const registration = Object.assign(new Target(), { active: {}, installing: null, waiting: worker, update: async () => {} });
const serviceWorker = Object.assign(new Target(), { controller: {}, getRegistration: async () => registration, register: async () => registration });
Object.defineProperty(globalThis, "navigator", { value: { vendor: "", userAgent: "", languages: [], maxTouchPoints: 0, serviceWorker }, configurable: true });

const { box, click, find, go, key, run } = await import("./page.mjs");
const { default: outbox } = await import("../web/lessons/transactional-outbox.js");
const { default: balancing } = await import("../web/lessons/load-balancing.js");
const settled = () => new Promise(setImmediate);
let timers = [];
let loads = [];
Object.assign(globalThis, { setTimeout: (run, wait) => timers.push({ run, wait }) });
location.reload = () => loads.push(location.hash);
const record = () => JSON.parse(sessionStorage.getItem("sim:return"));

async function leaves() {
  timers = [];
  loads = [];
  worker.said = 0;
  document.hidden = true;
  document.send("visibilitychange");
  timers.find(({ wait }) => wait === AWAY).run();
  await settled();
  for (const send of worker.heard.statechange ?? []) send({});
  await settled();
  document.hidden = false;
  document.send("visibilitychange");
  return loads;
}

const pressed = ({ title }) => find("lab", (at) => at.title === title.pl);
const option = (control, id) => outbox.lab.controls.find((each) => each.id === control).options.find((each) => each.id === id);

beforeEach(() => {
  if (box("pause").ariaLabel === "Wznów") key(" ");
  go(STEP);
  run(0.1);
});

test("a reader who left while the story ran gets the same second back, and the story goes on", async () => {
  run(3);
  const [address] = await leaves();
  assert.match(address, /^#\/transactional-outbox\/2\?at=.+&view=45$/);
  const { plays, paused, linked, speed } = record();
  assert.deepEqual([plays, paused, linked, speed], [true, false, false, 1]);
  assert.equal(record().address, address);
});

test("a pause of the reader stays a pause, and a second of the tape stays a second of the tape", async () => {
  run(3);
  key(" ");
  assert.equal((await leaves()).length, 1);
  assert.deepEqual([record().plays, record().paused], [false, true]);
  key(" ");
  key(".");
  run(1);
  assert.equal((await leaves()).length, 1);
  assert.deepEqual([record().plays, record().paused], [false, false]);
});

test("a lab goes out with its settings, also those of the other tests and of the other labs", async () => {
  go(LAB);
  pressed(option("test", "relay")).click();
  pressed(option("relay", "now")).click();
  pressed(option("test", "service")).click();
  pressed(option("service", "send")).click();
  run(1);
  const [address] = await leaves();
  assert.match(address, /^#\/transactional-outbox\/lab\?test=service&service=send&/);
  const { test, relay, service } = record().labs["transactional-outbox"];
  assert.deepEqual([test, relay, service], ["service", "now", "send"]);
  go("#/guard/1");
  run(1);
  await leaves();
  assert.equal(record().labs["transactional-outbox"].relay, "now");
});

test("the opening and the last page load at their own plain address", async () => {
  for (const place of ["#/start", "#/end"]) {
    go(place);
    run(1);
    assert.deepEqual(await leaves(), [place]);
  }
});

test("the version waits while a layer, a comparison or the large scene is open", async () => {
  const waits = async () => [(await leaves()).length, worker.said];
  key("/");
  assert.deepEqual(await waits(), [0, 0]);
  document.body.children.find((at) => at.classes?.has("outline")).close();
  key("f");
  assert.deepEqual(await waits(), [0, 0]);
  key("f");
  go("#/circuit-breaker/lab");
  run(1);
  key("c");
  run(1);
  assert.deepEqual(await waits(), [0, 0]);
  key("c");
  run(1);
  assert.deepEqual(await waits(), [1, 1]);
});

test("a lesson with no story waits only while its reader has paused it or changed its lab", async () => {
  go("#/load-balancing/2");
  run(2);
  assert.deepEqual(await leaves(), ["#/load-balancing/2"]);
  key(" ");
  assert.deepEqual(await leaves(), []);
  key(" ");
  go("#/load-balancing/lab");
  run(1);
  assert.equal((await leaves()).length, 1);
  const [{ id }] = balancing.lab.step({ rate: 6, servers: 3, algorithm: "round robin" }).scene.entities.filter(({ kind }) => kind === "server");
  click(id);
  assert.deepEqual(await leaves(), []);
});
