import assert from "node:assert/strict";
import { beforeEach, test } from "node:test";
import { offers } from "../web/offers.js";
import { UI } from "../web/words.js";

let own;
let log;
let version;
let installation;

beforeEach(() => {
  log = [];
  own = { way: "", waits: false, taken: true };
  ({ version, installation } = offers({
    words: { ui: UI.pl, tie: (text) => text },
    install: { way: () => own.way, follow: () => log.push("installation"), ask: async () => own.taken },
    kept: { waits: () => own.waits, follow: () => log.push("version") },
    renew: () => log.push("renew"),
    asked: () => log.push("asked"),
    steps: () => log.push("steps"),
  }));
});

const leave = (then) => {
  log.push("leave");
  then?.();
};

test("the link offers the installation in the words of this browser, and nothing where there is none", () => {
  const { name, anywhere, apart } = UI.pl.install;
  assert.equal(installation.read(), null);
  own.way = "prompt";
  assert.deepEqual(installation.read(), { glyph: "install", name, line: anywhere });
  own.way = "iphone";
  assert.deepEqual(installation.read(), { glyph: "install", name, line: apart });
});

test("the row offers a new version only while one waits", () => {
  assert.equal(version.read(), null);
  own.waits = true;
  assert.deepEqual(version.read(), { glyph: "renew", ...UI.pl.update });
  version.press(leave);
  assert.deepEqual(log, ["leave", "renew"]);
});

test("a press asks the browser, and the list closes only when the reader agrees", async () => {
  own.way = "prompt";
  installation.press(leave);
  await null;
  await null;
  assert.deepEqual(log, ["asked", "leave"]);
  log.length = 0;
  own.taken = false;
  installation.press(leave);
  await null;
  await null;
  assert.deepEqual(log, ["asked"]);
});

test("in Safari the list closes and the steps open", () => {
  own.way = "mac";
  installation.press(leave);
  assert.deepEqual(log, ["asked", "leave", "steps"]);
});

test("each place hears of its own offer", () => {
  installation.follow(() => {});
  version.follow(() => {});
  assert.deepEqual(log, ["installation", "version"]);
});
