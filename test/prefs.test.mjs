import assert from "node:assert/strict";
import { test } from "node:test";
import { flip, load, save, scheme, shows } from "../web/prefs.js";

const memory = (items = {}) => {
  const data = new Map(Object.entries(items));
  return { getItem: (key) => (data.has(key) ? data.get(key) : null), setItem: (key, value) => data.set(key, String(value)), data };
};

test("load returns an allowed value, else the fallback", () => {
  const store = memory({ "sim:lang": "en", "sim:view": "side" });
  assert.equal(load("sim:lang", ["pl", "en"], "pl", () => store), "en");
  assert.equal(load("sim:view", ["front", "iso"], "front", () => store), "front");
  assert.equal(load("sim:theme", ["light", "dark", "system"], "dark", () => store), "dark");
});

test("load gives the fallback for any storage error", () => {
  const broken = { getItem: () => { throw new Error("blocked"); } };
  assert.equal(load("sim:lang", ["pl", "en"], "pl", () => broken), "pl");
  assert.equal(load("sim:lang", ["pl", "en"], "pl", () => { throw new Error("denied"); }), "pl");
  assert.equal(load("sim:lang", ["pl", "en"], "pl"), "pl");
});

test("save writes the value and ignores storage errors", () => {
  const store = memory();
  save("sim:tour", "done", () => store);
  assert.equal(store.data.get("sim:tour"), "done");
  assert.doesNotThrow(() => save("sim:tour", "done", () => ({ setItem: () => { throw new Error("full"); } })));
  assert.doesNotThrow(() => save("sim:tour", "done", () => { throw new Error("denied"); }));
  assert.doesNotThrow(() => save("sim:tour", "done"));
});

test("shows tells which readout parts are on", () => {
  const table = { both: [true, true], strip: [true, false], labels: [false, true], none: [false, false] };
  for (const [readout, [strip, labels]] of Object.entries(table)) {
    assert.equal(shows(readout, "strip"), strip, readout);
    assert.equal(shows(readout, "labels"), labels, readout);
  }
});

test("flip switches one readout part", () => {
  const table = {
    both: { strip: "labels", labels: "strip" },
    strip: { strip: "none", labels: "both" },
    labels: { strip: "both", labels: "none" },
    none: { strip: "strip", labels: "labels" },
  };
  for (const [readout, parts] of Object.entries(table)) for (const [part, next] of Object.entries(parts)) assert.equal(flip(readout, part), next, `${readout} ${part}`);
});

test("scheme follows the choice, and system follows the light flag", () => {
  assert.equal(scheme("light", false), "light");
  assert.equal(scheme("dark", true), "dark");
  assert.equal(scheme("system", true), "light");
  assert.equal(scheme("system", false), "dark");
});
