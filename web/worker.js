const VERSION = "";
const FILES = {};

const OURS = `sim:${registration.scope}#`;
const NAME = OURS + VERSION;

const wanted = ([name, integrity]) => new Request(name, { integrity, cache: "no-cache" });

async function fill() {
  const cache = await caches.open(NAME);
  await cache.addAll(Object.entries(FILES).map(wanted));
}

async function clear() {
  if (registration.installing || registration.waiting) return;
  const names = await caches.keys();
  await Promise.all(names.filter((name) => name.startsWith(OURS) && name !== NAME).map((name) => caches.delete(name)));
}

function fileOf({ method, url }) {
  if (method !== "GET" || !url.startsWith(registration.scope)) return "";
  const [name] = url.slice(registration.scope.length).split(/[?#]/);
  return name === "" || name === "index.html" ? "./" : name;
}

async function recall(name) {
  const kept = await caches.match(name, { cacheName: NAME });
  return kept && new Response(await kept.blob(), kept);
}

async function answer(request, name) {
  const kept = await recall(name).catch(() => {});
  return kept ?? fetch(request);
}

addEventListener("install", (event) => event.waitUntil(fill()));
addEventListener("activate", (event) => event.waitUntil(clear()));
addEventListener("message", ({ data }) => {
  if (data === "take") skipWaiting();
});
addEventListener("fetch", (event) => {
  const name = fileOf(event.request);
  if (Object.hasOwn(FILES, name)) event.respondWith(answer(event.request, name));
});
