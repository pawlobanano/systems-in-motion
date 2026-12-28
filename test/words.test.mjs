import assert from "node:assert/strict";
import { test } from "node:test";
import { MODEL } from "../web/traffic.js";
import { DATES, MONTHS, NUMBERS, PLURALS, UI } from "../web/words.js";

const LANGS = ["pl", "en"];

const kind = (value) => (Array.isArray(value) ? "array" : value === null ? "null" : typeof value);

function tree(value, path = "", out = {}) {
  out[path] = kind(value);
  if (kind(value) === "object") for (const key of Object.keys(value)) tree(value[key], path ? `${path}.${key}` : key, out);
  return out;
}

test("pl and en have the same key tree and value kinds", () => {
  assert.deepEqual(tree(UI.pl), tree(UI.en));
});

test("every UI function returns a string or a list of strings", () => {
  const samples = {
    step: [2, 3],
    stepName: [2, "Title"],
    "outline.steps": [3],
    "outline.step": [2, "Title"],
    "outline.read": [2, 4],
    "outline.empty": ["xyz"],
    "proof.chip": [4],
    "proof.ref": ["4.2–4.4"],
    "proof.foot": ["01.12.2026"],
    "proof.summary": [3, 4, 1],
    "card.model": [MODEL],
    "time.count": [12, 17],
    asOf: ["December 2026"],
    "tips.onward": ["Circuit breaker"],
    "touch.tips.onward": ["Circuit breaker"],
    "time.pull.names.order": [2],
    "time.pull.names.message": [2],
    "compare.value": [40, "Timeout 5 s", "Timeout 3 s"],
    "compare.pick": ["Po lewej", "Timeout 5 s"],
    "compare.lead": ["Timeout 5 s", "Timeout 3 s"],
    ...Object.fromEntries(Object.keys(UI.pl.time.events).map((kind) => [`time.events.${kind}`, [2, true]])),
  };
  for (const lang of LANGS) {
    const found = [];
    const walk = (value, path) => {
      if (typeof value === "function") {
        found.push(path);
        assert.ok(path in samples, `${lang} ${path} has no sample`);
        const out = value(...samples[path]);
        const list = Array.isArray(out) ? out : [out];
        for (const item of list) assert.equal(typeof item, "string", `${lang} ${path}`);
      } else if (kind(value) === "object") for (const key of Object.keys(value)) walk(value[key], path ? `${path}.${key}` : key);
    };
    walk(UI[lang], "");
    assert.deepEqual(found.sort(), Object.keys(samples).sort());
    for (const [found, total, unknown] of [[4, 4, 0], [2, 4, 1], [0, 4, 4]]) assert.equal(typeof UI[lang].proof.summary(found, total, unknown), "string");
  }
});

test("each line of proof.foot is under 58 characters", () => {
  for (const lang of LANGS) {
    const date = DATES[lang].format(new Date("2026-12-01"));
    for (const line of [...UI[lang].proof.foot(date), ...UI[lang].proof.foot(), UI[lang].proof.keys]) assert.ok(line.length < 58, `${lang}: ${line}`);
  }
});

test("the touch set has twelve tour rows of a gesture and a result", () => {
  for (const lang of LANGS) {
    assert.equal(UI[lang].touch.tour.lines.length, 12);
    assert.ok(UI[lang].touch.tour.lines.every((row) => row.length === 2));
  }
});

test("the last touch tour line names the labels tile", () => {
  for (const lang of LANGS) assert.ok(UI[lang].touch.tour.lines.at(-1).join(" ").includes(UI[lang].wheel.names), lang);
});

test("the number of steps takes the right form of the word", () => {
  assert.deepEqual([1, 3, 4, 5, 12, 22].map(UI.pl.outline.steps), ["1 krok", "3 kroki", "4 kroki", "5 kroków", "12 kroków", "22 kroki"]);
  assert.deepEqual([1, 4].map(UI.en.outline.steps), ["1 step", "4 steps"]);
});

test("the formatters follow each language", () => {
  assert.equal(NUMBERS.pl.format(1.25), "1,3");
  assert.equal(NUMBERS.en.format(1.25), "1.3");
  assert.equal(PLURALS.pl.select(3), "few");
  assert.equal(PLURALS.en.select(3), "other");
  assert.equal(DATES.pl.format(new Date("2026-12-01T23:30:00Z")), "01.12.2026");
  assert.equal(DATES.en.format(new Date("2026-12-01T23:30:00Z")), "1 Dec 2026");
  assert.deepEqual(["pl", "en"].map((lang) => MONTHS[lang].format(new Date("2026-12-31T23:30:00Z"))), ["grudzień 2026", "December 2026"]);
});
