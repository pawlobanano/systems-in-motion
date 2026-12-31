import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import { runInNewContext } from "node:vm";

const read = (name) => readFileSync(new URL(`../${name}`, import.meta.url), "utf8");
const SCOPE = "https://site.test/course/";
const OURS = `sim:${SCOPE}#`;
const own = read("web/worker.js");
const full = own.replace('VERSION = "";', 'VERSION = "two";').replace("FILES = {};", 'FILES = { "./": "sha256-page", "app.js": "sha256-app" };');

function start(source, { kept = {}, names = [], broken = false, ...own } = {}) {
  const heard = {};
  const log = { gone: [], added: [], opened: [], asked: [], skips: 0, left: 0 };
  const caches = {
    keys: async () => names,
    delete: async (name) => log.gone.push(name),
    async open(name) {
      log.opened.push(name);
      return { addAll: async (list) => log.added.push(...list) };
    },
    async match(name, { cacheName }) {
      log.asked.push(cacheName);
      if (broken) throw new Error("no storage");
      return kept[name] && { headers: { type: "text" }, blob: async () => `whole ${kept[name]}` };
    },
  };
  function Request(url, options) {
    Object.assign(this, { url, ...options });
  }
  function Response(body, { headers }) {
    Object.assign(this, { body, headers });
  }
  runInNewContext(source, {
    caches,
    Request,
    Response,
    registration: { scope: SCOPE, ...own, unregister: async () => log.left++ },
    fetch: async ({ url }) => `network ${url}`,
    skipWaiting: () => log.skips++,
    addEventListener: (type, act) => (heard[type] = act),
  });
  const send = (type, event = {}) => {
    let work;
    const keep = (promise) => (work = promise);
    heard[type]?.({ ...event, waitUntil: keep, respondWith: keep });
    return work;
  };
  return { ...log, log, send, get: (url, method = "GET") => send("fetch", { request: { url, method } }) };
}

test("the file of the repository has an empty list, and such a worker answers nothing", async () => {
  const { send, get, added } = start(own);
  await send("install");
  assert.deepEqual(added, []);
  for (const url of [SCOPE, `${SCOPE}index.html`, `${SCOPE}app.js`]) assert.equal(get(url), undefined);
});

test("the installation takes each file of the list with its hash, past the cache of the browser", async () => {
  const { send, added, opened } = start(full);
  await send("install");
  assert.deepEqual(opened, [`${OURS}two`]);
  assert.deepEqual(added.map((file) => ({ ...file })), [
    { url: "./", integrity: "sha256-page", cache: "no-cache" },
    { url: "app.js", integrity: "sha256-app", cache: "no-cache" },
  ]);
});

test("a new version clears only the old snapshots of its own address", async () => {
  const { send, gone } = start(full, { names: [`${OURS}one`, `${OURS}two`, "sim:https://site.test/#one", "sim:https://site.test/course/fork/#one", "other"] });
  await send("activate");
  assert.deepEqual(gone, [`${OURS}one`]);
});

test("a version that takes over while a newer one loads or waits clears nothing, because that one fills its snapshot", async () => {
  for (const newer of [{ installing: {} }, { waiting: {} }]) {
    const { send, gone } = start(full, { names: [`${OURS}one`, `${OURS}two`, `${OURS}three`], ...newer });
    await send("activate");
    assert.deepEqual(gone, []);
  }
});

test("the page and its other name come from one file of the snapshot, with any query, and the worker reads the file whole first", async () => {
  const { get, log } = start(full, { kept: { "./": "page", "app.js": "app" } });
  for (const url of [SCOPE, `${SCOPE}?from=chat`, `${SCOPE}#/guard/2`, `${SCOPE}index.html`, `${SCOPE}index.html?a=1#/end`]) assert.deepEqual({ ...(await get(url)) }, { body: "whole page", headers: { type: "text" } }, url);
  assert.equal((await get(`${SCOPE}app.js?v=1`)).body, "whole app");
  assert.ok(log.asked.every((name) => name === `${OURS}two`));
});

test("what the list does not name stays with the browser: other files, other pages of the host, other hosts, other methods", () => {
  const { get } = start(full);
  for (const url of [`${SCOPE}preview.jpg`, `${SCOPE}toString`, `${SCOPE}another/`, "https://site.test/other/app.js", "https://else.test/course/app.js"]) assert.equal(get(url), undefined, url);
  assert.equal(get(`${SCOPE}app.js`, "POST"), undefined);
});

test("a file that the storage lost comes from the network", async () => {
  for (const broken of [false, true]) assert.equal(await start(full, { broken }).get(`${SCOPE}app.js`), `network ${SCOPE}app.js`);
});

test("a new version waits until the page asks it to take over", async () => {
  const { send, log } = start(full);
  await send("install");
  send("message", { data: "other" });
  assert.equal(log.skips, 0);
  send("message", { data: "take" });
  assert.equal(log.skips, 1);
});

test("the leaving worker takes over at once, removes the snapshots of its address and then itself", async () => {
  const { send, get, log, gone } = start(read("tools/leaving.js"), { names: [`${OURS}one`, `${OURS}two`, "sim:https://site.test/#one", "other"] });
  await send("install");
  assert.equal(log.skips, 1);
  await send("activate");
  assert.deepEqual([gone, log.left], [[`${OURS}one`, `${OURS}two`], 1]);
  assert.equal(get(`${SCOPE}app.js`), undefined);
});
