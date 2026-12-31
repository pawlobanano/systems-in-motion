import assert from "node:assert/strict";
import { beforeEach, test } from "node:test";

const NEW = "#/a-new-lesson/2";
const HERE = "#/thundering-herd/2";
const LAB = "#/load-balancing/lab";

class Target {
  heard = {};

  addEventListener(type, run) {
    (this.heard[type] ??= []).push(run);
  }

  send(type) {
    for (const run of this.heard[type] ?? []) run({ type });
  }
}

const log = [];
const registration = Object.assign(new Target(), { active: {}, installing: null, waiting: null, update: async () => {} });
const serviceWorker = Object.assign(new Target(), { controller: {}, getRegistration: async () => registration, register: async () => registration });
Object.defineProperty(globalThis, "navigator", { value: { vendor: "", userAgent: "", languages: [], maxTouchPoints: 0, serviceWorker }, configurable: true });

const { box, go, key, run } = await import("./page.mjs");
const { UI } = await import("../web/words.js");
const late = [];
Object.assign(globalThis, { setTimeout: (run) => late.push(run) });
location.reload = () => log.push(["load", location.hash]);

const settled = () => new Promise(setImmediate);
const words = (root) => [root.textContent, ...root.children.flatMap(words)].filter(Boolean);
const signs = () => document.body.children.filter((at) => at.classes?.has("sleep")).flatMap(words);
const list = document.body.children.find((at) => at.classes?.has("outline"));
const row = () => list.all().find((at) => at.classes.has("offer-row"));

function newVersion() {
  const worker = Object.assign(new Target(), { state: "installed", postMessage: (word) => log.push(word) });
  registration.waiting = worker;
  return (state) => {
    Object.assign(worker, { state });
    worker.send("statechange");
  };
}

beforeEach(async () => {
  registration.waiting = null;
  go(HERE);
  await settled();
  log.length = late.length = 0;
});

test("an unknown address waits under the sign of a lesson that loads, and opens in the new version", async () => {
  const turn = newVersion();
  go(NEW);
  await settled();
  assert.deepEqual([log, signs()], [["take"], [UI.pl.opens]]);
  turn("activated");
  await settled();
  assert.deepEqual(log, ["take", ["load", NEW]]);
});

test("a new version that never takes over ends in the sentence that the address is not in the course", async () => {
  newVersion();
  go(NEW);
  await settled();
  assert.ok(!list.open);
  late.at(-1)();
  await settled();
  assert.deepEqual([list.open, signs(), log, row().hidden], [true, [], ["take"], false]);
  assert.ok(list.all().find(({ id }) => id === "outline-astray").textContent);
});

test("a reader who goes to another place stays there when the new version takes over", async () => {
  const turn = newVersion();
  go(NEW);
  await settled();
  go("#/thundering-herd/3");
  assert.deepEqual(signs(), []);
  turn("activated");
  await settled();
  assert.deepEqual([log, location.hash], [["take"], "#/thundering-herd/3"]);
});

test("a reader who goes on before the search ends does not take the new version", async () => {
  newVersion();
  go(NEW);
  go("#/thundering-herd/3");
  await settled();
  assert.deepEqual(log, []);
});

test("a press on the row waits under the same sign, and opens the list again when nothing comes", async () => {
  const turn = newVersion();
  const press = async () => {
    key("/");
    row().onclick();
    list.send("close");
    await settled();
  };
  await press();
  assert.deepEqual([log, signs()], [["take"], [UI.pl.opens]]);
  late.at(-1)();
  await settled();
  assert.deepEqual([list.open, signs()], [true, []]);
  list.close();
  await press();
  turn("activated");
  await settled();
  assert.deepEqual(log, ["take", "take", ["load", `${HERE}?at=start&view=45`]]);
  assert.equal(JSON.parse(sessionStorage.getItem("sim:return")).address, `${HERE}?at=start&view=45`);
});

test("the hint of the installation comes one time ever, so it waits while the new version loads", async (t) => {
  let now = 0;
  t.mock.method(performance, "now", () => now);
  const comes = () =>
    Array.from({ length: 15 }, () => {
      now += 1000;
      run(1);
      return box("hint").all().some((at) => at.classes.has("asks"));
    }).includes(true);
  dispatchEvent({ type: "beforeinstallprompt" });
  for (const step of [1, 2, 3]) go(`#/load-balancing/${step}`);
  newVersion();
  go(LAB);
  go(NEW);
  await settled();
  assert.deepEqual([signs(), comes()], [[UI.pl.opens], false]);
  go(LAB);
  assert.deepEqual([signs(), comes()], [[], true]);
});
