import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";

const web = new URL("../web/", import.meta.url);
const text = (name) => readFileSync(new URL(name, web), "utf8");
const page = text("index.html");
const names = (source, pattern) => [...source.matchAll(pattern)].map(([, name]) => name);
const { imports } = JSON.parse(page.match(/<script type="importmap">([^<]*)<\/script>/)[1]);
const asked = (id) => names(page.match(new RegExp(`<template id="${id}">([^]*?)</template>`))[1], /<link rel="modulepreload" href="([^"]+)">/g);
const entries = names(page, /<script type="module" src="([^"]+)"/g);
const engine = names(text("app.js").match(/const parts = await Promise.all\((.*)\);/)[1], /import\("\.\/([^"]+)"\)/g);

function chain(roots, seen = new Set()) {
  const walk = (name) => {
    if (seen.has(name)) return;
    seen.add(name);
    for (const to of names(text(name), /^(?:import|export)\b[^;"'=(]*["']([^"']+)["'];/gm)) {
      const part = Object.keys(imports).find((key) => to === key || (key.endsWith("/") && to.startsWith(key)));
      walk(new URL(part ? to.replace(part, imports[part]) : to, part ? web : new URL(name, web)).href.slice(web.href.length));
    }
  };
  roots.forEach(walk);
  return seen;
}

test("the page asks at once for the modules of its first view, each one once and no other", () => {
  assert.deepEqual(asked("first").toSorted(), [...chain(entries)].filter((name) => !entries.includes(name)).toSorted());
});

test("the early page asks for the modules of the engine, with three.js at the end", () => {
  const early = chain(entries);
  const rest = [...chain(engine, new Set(early))].filter((name) => !early.has(name));
  assert.deepEqual(asked("engine").toSorted(), rest.toSorted());
  assert.ok(asked("engine").slice(-2).every((name) => name.startsWith("libs/three/build/")));
});
