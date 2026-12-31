import assert from "node:assert/strict";
import { beforeEach, test } from "node:test";
import { offers } from "../web/offers.js";
import { UI } from "../web/words.js";

let own;
let log;
let late;
let invitation;

const phone = { share: null };
Object.assign(globalThis, { matchMedia: () => ({ matches: Boolean(phone.share) }), location: { href: "https://sim.test/course/#/guard/3" }, setTimeout: (run) => late.push(run), clearTimeout() {} });

function device({ share, writes = true }) {
  phone.share = share;
  Object.defineProperty(globalThis, "navigator", { value: { share, clipboard: { writeText: async (text) => (writes ? log.push(text) : Promise.reject(new Error("no"))) } }, configurable: true });
}

beforeEach(() => {
  log = [];
  own = { way: "", taken: true, inside: false };
  late = [];
  invitation = offers({
    words: { ui: UI.pl, tie: (text) => text },
    install: { way: () => own.way, inside: () => own.inside, follow: () => log.push("installation"), ask: async () => own.taken },
    asked: () => log.push("asked"),
    steps: () => log.push("steps"),
  });
});

const leave = (then) => {
  log.push("leave");
  then?.();
};

test("the link offers the installation in the words of this browser, and nothing where there is none", () => {
  const { name, anywhere, apart } = UI.pl.install;
  assert.equal(invitation.read(), null);
  own.way = "prompt";
  assert.deepEqual(invitation.read(), { glyph: "install", name, line: anywhere });
  own.way = "iphone";
  assert.deepEqual(invitation.read(), { glyph: "install", name, line: apart });
});

test("a press asks the browser, and the list closes only when the reader agrees", async () => {
  own.way = "prompt";
  invitation.press(leave);
  await null;
  await null;
  assert.deepEqual(log, ["asked", "leave"]);
  log.length = 0;
  own.taken = false;
  invitation.press(leave);
  await null;
  await null;
  assert.deepEqual(log, ["asked"]);
});

test("in Safari the list closes and the steps open", () => {
  own.way = "mac";
  invitation.press(leave);
  assert.deepEqual(log, ["asked", "leave", "steps"]);
});

test("the link hears when the browser gives its offer or takes it back", () => {
  invitation.follow(() => {});
  assert.deepEqual(log, ["installation"]);
});

const { share } = UI.pl.outline;
const { done, failed, text } = UI.pl.fronts.end.share;

test("in the window of the application the same place passes the course on, in the words of the last page", () => {
  own.way = "prompt";
  own.inside = true;
  assert.deepEqual(invitation.read(), { glyph: "link", name: share, line: "" });
  for (const lang of ["pl", "en"]) assert.equal(UI[lang].outline.share, UI[lang].fronts.end.ways.at(-1).name);
});

test("a phone gets its own sheet with the bare address and one sentence, and the list stays as it is", async () => {
  own.inside = true;
  const sent = [];
  for (const share of [async (page) => sent.push(page), () => Promise.reject(Object.assign(new Error("closed"), { name: "AbortError" }))]) {
    device({ share });
    await invitation.press(leave);
    assert.equal(invitation.read().glyph, "link");
  }
  assert.deepEqual([sent, log], [[{ title: "Systems in Motion", text, url: "https://sim.test/course/" }], []]);
});

test("a computer copies the bare address and says so for a moment, also when it cannot", async () => {
  own.inside = true;
  const seen = [];
  invitation.follow(() => seen.push(invitation.read()));
  log.length = 0;
  for (const [writes, said] of [[true, { glyph: "check", name: done, line: "", told: true }], [false, { glyph: "link", name: failed, line: "", told: true }]]) {
    device({ writes });
    await invitation.press(leave);
    assert.deepEqual(seen.splice(0), [said]);
    late.pop()();
    assert.deepEqual(seen.splice(0), [{ glyph: "link", name: share, line: "" }]);
  }
  assert.deepEqual(log, ["https://sim.test/course/"]);
});
