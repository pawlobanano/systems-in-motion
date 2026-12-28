import assert from "node:assert/strict";
import { readdirSync, readFileSync } from "node:fs";
import { test } from "node:test";
import { runInNewContext } from "node:vm";
import { HUES } from "../web/hues.js";
import { lessons } from "../web/lessons/index.js";
import { where } from "../web/place.js";
import { apart, contrast } from "./colour.mjs";
import { box, go } from "./page.mjs";

const { EMBLEMS } = await import("../web/emblem.js");
const read = (name) => readFileSync(new URL(`../web/${name}`, import.meta.url), "utf8");
const [sheet, base, page] = ["hues.css", "style.css", "index.html"].map(read);
const ids = lessons.map(({ id }) => id);
const stage = where("#/start", lessons).lesson.id;
const THEMES = ["light", "dark"];
const SURFACES = { "on-fill": ["fill"], word: ["paper", "tint", "page"], quiet: ["paper", "tint", "page"] };
const STATES = ["fail", "hot", "ping", "solution", "req"];
const APART = 7;

const SELECTORS = {
  light: (id) => `:is([data-theme="light"][data-lesson="${id}"], [data-theme="light"] [data-lesson="${id}"]) {`,
  dark: (id) => `\n[data-lesson="${id}"] {`,
};
const colours = (css, selector) => {
  const at = css.indexOf(selector);
  return at < 0 ? {} : Object.fromEntries([...css.slice(at).split("}")[0].matchAll(/--([\w-]+): (#\w{6});/g)].map(([, name, value]) => [name, value]));
};
const tokens = (id, theme) => colours(sheet, SELECTORS[theme](id));
const RIMS = { light: '[data-theme="light"],\n[data-theme="light"] [data-lesson] {', dark: ":root,\n[data-lesson] {" };
const rim = (theme) => sheet.split(RIMS[theme])[1].match(/--rim: ([^;]+);/)[1];
const states = { dark: colours(base, ":root {"), light: colours(base, '[data-theme="light"] {') };

test("each lesson has a ground, an emblem and the colours of its page in both themes", () => {
  for (const id of ids) {
    assert.ok(HUES[id], `the lesson "${id}" has no ground: add it to web/hues.js`);
    assert.ok(EMBLEMS[id], `the lesson "${id}" has no emblem: add it to web/emblem.js`);
    for (const theme of THEMES) for (const name of ["page", "fill", "on-fill", "word", "tint", "hem", "paper", "quiet"]) assert.ok(tokens(id, theme)[name], `the lesson "${id}" has no --${name} for the ${theme} theme: add it to web/hues.css`);
  }
  assert.deepEqual([Object.keys(HUES), Object.keys(EMBLEMS)].map((own) => own.filter((id) => !ids.includes(id))), [[], []]);
});

test("the page and the scene have the same colour where they meet", () => {
  for (const id of ids) for (const theme of THEMES) assert.equal(HUES[id][theme].page, tokens(id, theme).page, `${id}, ${theme}`);
});

test("a page with no lesson of its own has the colours of the lesson that the opening shows", () => {
  assert.ok(sheet.includes(`:root,${SELECTORS.dark(stage)}`));
  assert.ok(sheet.includes(`[data-theme="light"],\n${SELECTORS.light(stage)}`));
  assert.ok(page.includes(`<meta name="theme-color" content="${tokens(stage, "dark").page}">`));
});

test("the sheet of the lesson colours comes last, so that the change of the colour also runs in the phone layout", () => {
  assert.equal([...page.matchAll(/<link rel="stylesheet" href="([^"]+)"/g)].at(-1)[1], "hues.css");
});

test("the words of a lesson have a contrast of 4.5 to 1 on each surface where they stand", () => {
  for (const id of ids) for (const theme of THEMES) {
    const own = tokens(id, theme);
    for (const [ink, grounds] of Object.entries(SURFACES)) for (const ground of grounds) {
      const found = contrast(own[ink], own[ground]);
      assert.ok(found >= 4.5, `${id}, ${theme}: --${ink} on --${ground} is ${found.toFixed(2)}`);
    }
  }
});

test("a button of a lesson, or its edge, has a contrast of 3 to 1 to the panel", () => {
  for (const id of ids) for (const theme of THEMES) {
    const own = tokens(id, theme);
    const edge = own[rim(theme).slice("var(--".length, -1)];
    const found = Math.max(contrast(own.fill, own.paper), edge ? contrast(edge, own.paper) : 0);
    assert.ok(found >= 3, `${id}, ${theme}: ${found.toFixed(2)}`);
  }
});

test("each surface with the bright colour of a lesson has the edge of a button", () => {
  const sheets = readdirSync(new URL("../web/", import.meta.url)).filter((name) => name.endsWith(".css"));
  for (const name of sheets) for (const [, selector, rule] of read(name).matchAll(/([^{}]+)\{([^{}]*)\}/g)) {
    if (rule.includes("background: var(--fill);")) assert.ok(rule.includes("var(--rim)"), `${name}: ${selector.trim()}`);
  }
});

test("each row in the list of lessons has the colour of its lesson", () => {
  box("where").click();
  const rows = document.body.children.find((at) => at.classes?.has("outline")).all().filter(({ classes }) => classes.has("outline-row"));
  assert.deepEqual(rows.map(({ dataset }) => dataset.lesson), ids);
});

test("the colour of a lesson does not look like a state: failure, load, health or a request", () => {
  for (const id of ids) for (const theme of THEMES) for (const ink of ["fill", "word"]) for (const state of STATES) {
    const found = apart(tokens(id, theme)[ink], states[theme][state]);
    assert.ok(found >= APART, `${id}, ${theme}: --${ink} is ${found.toFixed(1)} from --${state}`);
  }
});

test("a lab that compares two settings has a colour for the second one, far from the first one and from each state", () => {
  for (const { id, lab } of lessons) if (lab.controls.some(({ pair }) => pair)) for (const theme of THEMES) {
    const { rival, word, paper } = tokens(id, theme);
    assert.ok(rival, `the lesson "${id}" has no --rival for the ${theme} theme: add it to web/hues.css`);
    assert.ok(apart(rival, word) >= 3 * APART && contrast(rival, paper) >= 3, `${id}, ${theme}`);
    for (const state of STATES) assert.ok(apart(rival, states[theme][state]) >= APART, `${id}, ${theme}: --rival and --${state}`);
  }
});

test("a change of the lesson gives its colour to the page, to the text panel and to the scene", () => {
  const seen = [];
  const { tint } = world;
  world.tint = (hue) => seen.push(hue);
  for (const id of ["guard", "circuit-breaker"]) {
    go(`#/${id}/2`);
    assert.deepEqual([document.documentElement.dataset.lesson, box("caption").dataset.lesson], [id, id]);
    assert.equal(seen.at(-1), HUES[id]);
  }
  go("#/start");
  assert.deepEqual([document.documentElement.dataset.lesson, seen.at(-1)], [stage, HUES[stage]]);
  world.tint = tint;
});

test("the head of the page sets theme, lesson and still picture before the first paint, also with a blocked storage", () => {
  const script = page.match(/<script>([^<]*sim:theme[^<]*)<\/script>/)[1];
  const first = (hash, kept, phone = false) => {
    const classes = [];
    const root = { dataset: {}, classList: { add: (name) => classes.push(name) }, style: { setProperty: (_, value) => classes.push(value) } };
    const document = { documentElement: root, head: { append() {} }, createElement: () => ({}), querySelector: () => ({}) };
    const matchMedia = (query) => ({ matches: query.includes("light") || phone });
    runInNewContext(script, { document, location: { hash }, matchMedia, getComputedStyle: () => ({ getPropertyValue: () => "" }), localStorage: { getItem: (key) => kept[key] } });
    return [root.dataset.theme, root.dataset.lesson, ...classes];
  };
  const blocked = new Proxy({}, { get() { throw new Error("denied"); } });
  assert.deepEqual(first("", {}), ["dark", "start", "fronted", "url(still-desk-dark.webp)"]);
  assert.deepEqual(first("", blocked, true), ["dark", "start", "fronted", "url(still-phone-dark.webp)"]);
  assert.deepEqual(first("#/start", { "sim:place": "#/guard/2", "sim:theme": "system" }), ["light", "start", "fronted", "url(still-desk-light.webp)"]);
  assert.deepEqual(first("", { "sim:place": "#/guard/2", "sim:theme": "light" }), ["light", "guard"]);
  assert.deepEqual(first("#/circuit-breaker/lab?test=calls", blocked), ["dark", "circuit-breaker"]);
  assert.deepEqual(first("#/lab", {}), ["dark", where("#/lab", lessons).lesson.id]);
});
