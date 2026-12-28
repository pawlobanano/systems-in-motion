import assert from "node:assert/strict";
import { beforeEach, test } from "node:test";
import { layer, layered, travel, watch } from "../web/back.js";

let entries;
let at;
const types = {};
const later = () => new Promise((done) => setTimeout(done));
const step = () => entries[at].url;

function go(by) {
  setTimeout(() => {
    at = Math.min(Math.max(at + by, 0), entries.length - 1);
    types.popstate();
  });
}

beforeEach(() => {
  entries = [{ url: "#/a/1", state: null }, { url: "#/a/2", state: null }];
  at = 1;
  const push = (entry) => (entries = [...entries.slice(0, ++at), entry]);
  globalThis.history = {
    get state() {
      return entries[at].state;
    },
    pushState: (state) => push({ url: step(), state }),
    replaceState: (state, title, url = step()) => (entries[at] = { url, state }),
    back: () => go(-1),
  };
  globalThis.location = {
    set hash(url) {
      push({ url, state: null });
    },
  };
  globalThis.dispatchEvent = () => {};
  globalThis.addEventListener = (type, handler) => (types[type] = handler);
  watch();
});

function shown() {
  const one = { open: true };
  const forget = layer(() => {
    one.open = false;
    forget();
  });
  one.close = () => {
    one.open = false;
    forget();
  };
  return one;
}

test("back closes an open layer and keeps the step", async () => {
  const one = shown();
  go(-1);
  await later();
  assert.deepEqual([one.open, step(), at], [false, "#/a/2", 1]);
  go(-1);
  await later();
  assert.equal(step(), "#/a/1");
});

test("the entry under a layer has a mark, so it differs from a new address", async () => {
  const one = shown();
  assert.deepEqual(entries.map(({ state }) => state), [null, { layers: 0 }, { layers: 1 }]);
  one.close();
  await later();
  assert.deepEqual(history.state, { layers: 0 });
});

test("a close by the button leaves no dead back", async () => {
  const one = shown();
  one.close();
  await later();
  assert.equal(at, 1);
});

test("a choice in the list and a step under the note keep one entry for each place", async () => {
  const list = shown();
  travel("#/b/1");
  list.close();
  await later();
  assert.deepEqual([step(), at], ["#/b/1", 2]);
  const note = shown();
  travel("#/b/2");
  go(-1);
  await later();
  assert.deepEqual([note.open, step()], [false, "#/b/2"]);
});

test("back closes the upper of two layers", async () => {
  const [under, over] = [shown(), shown()];
  go(-1);
  await later();
  assert.deepEqual([under.open, over.open, step()], [true, false, "#/a/2"]);
  under.close();
  await later();
  assert.equal(at, 1);
});

test("a layer that opens in the place of another stays open with one entry, and a step waits for the way back", async () => {
  shown().close();
  const list = shown();
  await later();
  assert.deepEqual([list.open, at, history.state.layers], [true, 2, 1]);
  list.close();
  travel("#/b/1");
  await later();
  assert.deepEqual([step(), at], ["#/b/1", 2]);
  go(-1);
  await later();
  assert.equal(step(), "#/a/2");
});

test("a layer that closes while the page leaves does not hold the page back", async () => {
  const one = shown();
  types.pagehide();
  one.close();
  await later();
  assert.equal(at, 2);
  types.pageshow({ persisted: true });
  await later();
  assert.deepEqual([step(), at], ["#/a/2", 1]);
});

test("a state of the page is a layer while it lasts, and Back ends it", async () => {
  let full = true;
  const look = layered(
    () => full,
    () => (full = false),
  );
  look();
  look();
  assert.equal(at, 2);
  go(-1);
  await later();
  look();
  assert.deepEqual([full, at], [false, 1]);
  full = true;
  look();
  full = false;
  look();
  await later();
  assert.equal(at, 1);
});
