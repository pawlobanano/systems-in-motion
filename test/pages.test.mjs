import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { readFileSync, readdirSync } from "node:fs";
import { test } from "node:test";
import { runInNewContext } from "node:vm";
import { NARROW, TITLES, WIDE, card, face, folder, linked, pages, shot, slim } from "../tools/pages.mjs";
import { AUTHOR } from "../web/colophon.js";
import { notes } from "../web/lessons/notes.js";
import { known } from "../web/place.js";
import { DATES, UI } from "../web/words.js";
import { lessons, local } from "./lessons.mjs";

const PUBLIC = ["load-balancing/", "load-balancing/pl/", "circuit-breaker/", "circuit-breaker/pl/", "thundering-herd/", "thundering-herd/pl/", "guard/", "guard/pl/", "transactional-outbox/", "transactional-outbox/pl/"];
const LANGS = ["en", "pl"];
const home = "https://a.test/course/";
const folderOf = new URL("../docs/pictures/", import.meta.url);
const pictures = new Set(readdirSync(folderOf).map((name) => `pictures/${name}`));
const given = { lessons, notes, ui: UI, dates: DATES, home, fonts: "", pictures };
const made = pages(given);
const each = lessons.flatMap((lesson) => LANGS.map((lang) => ({ lesson, lang, html: made.get(`${folder(lesson, lang)}index.html`) })));
const all = (html, pattern) => [...html.matchAll(pattern)].map(([, found]) => found);
const plain = (text) =>
  text
    .replace(/<[^>]*>/g, " ")
    .replace(/&#(\d+);/g, (_, code) => String.fromCharCode(code))
    .replace(/\s+/g, " ");

const course = readFileSync(new URL("../web/index.html", import.meta.url), "utf8");
const joined = (text) => plain(text).replaceAll("**", "").replace(/\s/g, "");
const facts = (lesson) => lesson.steps.flatMap((step) => notes[lesson.id][step.note].items);

test("the addresses of the text pages are a promise", () => {
  assert.deepEqual([...made.keys()], [...PUBLIC.map((path) => `${path}index.html`), "sitemap.xml"]);
});

test("each page has all texts, quotes and sources of its lesson in one language", () => {
  for (const { lesson, lang, html } of each) {
    const text = plain(html);
    for (const { title, body, takeaway, alt, proof = [] } of lesson.steps) {
      const parts = [title, takeaway, alt, ...proof.map(({ claim }) => claim)].map((part) => local(part, lang));
      for (const part of [...parts, ...local(body, lang), ...proof.map(({ quote }) => quote)]) assert.ok(text.includes(part.replace(/\s+/g, " ")), part);
    }
    for (const { url } of lesson.sources) assert.ok(all(html, /href="(https[^"]+)"/g).map(plain).includes(url), url);
    assert.match(html, new RegExp(`^<!doctype html>\n<html lang="${lang}"`));
    assert.doesNotMatch(html, /undefined|\[object|\*\*/);
  }
});

test("each page has the facts of the steps with their real half, their rows and their links, and a sign only when it has a real half", () => {
  const count = { pl: 0, en: 0 };
  for (const { lesson, lang, html } of each) {
    const text = joined(html);
    const say = (value) => joined(local(value, lang));
    for (const { kind, head, text: words, real, rows = [] } of facts(lesson)) {
      const parts = [head, words, real, ...rows.flatMap(({ label, value }) => [label, value])].filter(Boolean);
      if (kind === "sign" && !real) assert.ok(!text.includes(say(words)), say(words));
      else for (const part of parts) assert.ok(text.includes(say(part)), say(part));
    }
    count[lang] += html.split(`<b>${UI[lang].kinds.real}:</b>`).length - 1;
    const links = all(html, /href="(https[^"]+)"/g).map(plain);
    for (const { note } of lesson.steps) for (const { url } of notes[lesson.id][note].links) assert.ok(links.includes(url), url);
    assert.ok(text.includes(joined({ pl: "Model jest uproszczony", en: "The model is simplified" }[lang])));
  }
  assert.deepEqual(count, { pl: 22, en: 22 });
});

test("a page sends nobody to a note, a slider or a key that it does not have", () => {
  for (const { lesson, lang, html } of each) assert.doesNotMatch(plain(html), /Shift|the slider|suwakiem|note of step|notat(ce|kę) kroku/, `${lesson.id} ${lang}`);
});

test("a quote holds only the words of its source, and the source stands after it", () => {
  for (const { lesson, html } of each) {
    const proofs = lesson.steps.flatMap(({ proof = [] }) => proof);
    assert.deepEqual(all(html, /<blockquote lang="en">([^]*?)<\/blockquote>\n<p class="cite" lang="en"><cite><a /g).map(plain), proofs.map(({ quote }) => quote.replace(/\s+/g, " ")));
  }
});

test("each step leads to its own place in 3D, from its picture and from its text, between the first step and the lab", () => {
  for (const { lesson, html } of each) {
    const steps = lesson.steps.flatMap((_, index) => [index + 1, index + 1]);
    assert.deepEqual(all(html, /class="into[^"]*" href="[./]*#\/([^"]+)"/g), [1, ...steps, "lab"].map((place) => `${lesson.id}/${place}`));
  }
});

test("a page of text and the course choose the same theme", () => {
  const rules = [each[0].html, course].map((html) => html.match(/<script>([^<]*sim:theme[^<]*)<\/script>/)[1]);
  const theme = (rule, saved, light) => {
    const documentElement = { dataset: {}, classList: { add() {} } };
    runInNewContext(rule, { document: { documentElement, querySelector: () => ({}) }, location: { hash: "#/guard/1" }, localStorage: { getItem: () => saved }, matchMedia: () => ({ matches: light }), getComputedStyle: () => ({ getPropertyValue: () => "" }), addEventListener() {} });
    return documentElement.dataset.theme;
  };
  for (const [saved, light, want] of [[null, true, "dark"], [null, false, "dark"], ["dark", true, "dark"], ["light", false, "light"], ["system", true, "light"], ["system", false, "dark"]]) assert.deepEqual(rules.map((rule) => theme(rule, saved, light)), [want, want], `${saved} ${light}`);
});

test("a link into the course saves the language of the page, and no other press does", () => {
  for (const { lang, html } of each) {
    const kept = {};
    const heard = {};
    runInNewContext(html.match(/<script>([^]*?)<\/script>/)[1], { document: { documentElement: { dataset: {}, lang }, querySelector: () => ({}) }, localStorage: { getItem: () => null, setItem: (key, value) => (kept[key] = value) }, matchMedia: () => ({}), getComputedStyle: () => ({ getPropertyValue: () => "" }), addEventListener: (type, hear) => (heard[type] = hear) });
    const press = (inside) => heard.click({ target: { closest: (name) => name === ".into" && inside } });
    press(false);
    assert.deepEqual(kept, {});
    press(true);
    assert.deepEqual([kept, heard.auxclick], [{ "sim:lang": lang }, heard.click]);
  }
});

test("the words of a card tell what its picture shows, and the page says the same to a reader who hears it", () => {
  const said = ["The load balancer routes around a broken server", "An open circuit breaker refuses at once", "One expired list floods the database.", "The guard lets one request pass, the application cache serves the rest", "The order is saved, but the message is lost."];
  assert.deepEqual(lessons.map((lesson) => local(face(lesson).line, "en")), said);
  for (const { lesson, lang, html } of each) assert.deepEqual(all(html, /og:image:alt" content="([^"]+)"/g).map(plain), [`${{ pl: "Scena 3D", en: "3D scene" }[lang]}: ${local(lesson.title, lang)}. ${local(face(lesson).line, lang)}`]);
});

test("the frame of a page comes from the version that goes out", () => {
  const AUTHOR = { name: "Another author", home: "https://author.test" };
  const [[, html]] = pages({ ...given, frame: { AUTHOR } });
  assert.match(html, /name="author" content="Another author"/);
  assert.match(html, /<a href="https:\/\/author\.test">Another author<\/a>/);
  assert.equal(linked(course, lessons, UI, { AUTHOR }).match(/<p class="byline">\S+ <a href="https:\/\/author\.test">Another author<\/a><\/p>/g).length, LANGS.length);
});

test("each page names itself, its other language and the default, and the sitemap names each page", () => {
  assert.deepEqual(all(made.get("sitemap.xml"), /<loc>([^<]+)</g), [home, ...PUBLIC.map((path) => home + path)]);
  for (const { lesson, lang, html } of each) {
    const own = home + folder(lesson, lang);
    assert.deepEqual([...all(html, /rel="canonical" href="([^"]+)"/g), ...all(html, /og:url" content="([^"]+)"/g)], [own, own]);
    assert.deepEqual(all(html, /hreflang="[\w-]+" href="(https[^"]+)"/g), ["en", "pl", "en"].map((each) => home + folder(lesson, each)));
  }
});

test("each link of a page inside the site leads to a place that is there", () => {
  for (const { lesson, lang, html } of each) {
    const here = home + folder(lesson, lang);
    const inside = all(html.replace(/<style>[^]*?<\/style>/, ""), /(?:href|src)="(\.\.[^"]+)"/g).map((path) => new URL(path, here).href);
    assert.ok(inside.length > 10 && inside.every((address) => address.startsWith(home)));
    for (const path of inside.map((address) => address.slice(home.length))) {
      const place = path === "" || PUBLIC.includes(path) || pictures.has(path) || ["favicon.svg", "hues.css"].includes(path);
      assert.ok(path.startsWith("#") ? known(path, lessons) : place, path);
    }
  }
});

test("a title has the name of the course and a term of the lesson, and a search result shows the whole description", () => {
  const heads = each.map(({ html }) => [/<title>([^<]+)</g, /name="description" content="([^"]+)"/g].map((find) => plain(all(html, find)[0])));
  for (const [title, about] of heads) {
    assert.ok(title.endsWith(" · Systems in Motion") && title.length <= 66, `${title.length} ${title}`);
    assert.ok(about.length <= 160, `${about.length} ${about}`);
  }
  assert.equal(new Set(heads.flat()).size, 2 * each.length);
  assert.deepEqual(Object.keys(TITLES), lessons.map(({ id }) => id));
  assert.throws(() => pages({ ...given, lessons: [{ ...lessons[0], id: "new" }], notes: { new: {} } }), /has no title/);
});

test("each step has a picture and each page a preview, in both languages, and no picture is left over", () => {
  const wanted = lessons.flatMap((lesson) => LANGS.flatMap((lang) => [card(lesson, lang), ...lesson.steps.flatMap((_, index) => [shot, slim].map((name) => name(lesson, index, lang)))]));
  assert.deepEqual([...pictures].toSorted(), wanted.toSorted());
  for (const name of wanted) {
    const data = readFileSync(new URL(name.replace("pictures/", ""), folderOf));
    assert.ok(data.length < 120e3, name);
    if (name.endsWith(".webp")) assert.deepEqual({ width: 1 + data.readUIntLE(24, 3), height: 1 + data.readUIntLE(27, 3) }, name.includes("narrow") ? NARROW : WIDE, name);
  }
  for (const { lesson, lang, html } of each) {
    assert.deepEqual(all(html, /<img src="[./]+(pictures\/[^"]+)"/g), lesson.steps.map((_, index) => shot(lesson, index, lang)));
    assert.deepEqual(all(html, /<source media="\(max-width: 560px\)" srcset="[./]+(pictures\/[^"]+)"/g), lesson.steps.map((_, index) => slim(lesson, index, lang)));
    assert.deepEqual(all(html, /og:image" content="([^"]+)"/g), [home + card(lesson, lang)]);
  }
});

test("a version with no pictures still gets its pages", () => {
  const [[, html]] = pages({ ...given, pictures: new Set() });
  assert.doesNotMatch(html, /<figure>/);
  assert.deepEqual([...all(html, /og:image" content="([^"]+)"/g), ...all(html, /og:image:alt" content="([^"]+)"/g)], [`${home}preview.jpg`, "3D scene: Load balancing"]);
});

test("the tool for the pictures says when no picture has the name", () => {
  const { status, stdout, stderr } = spawnSync("node", [new URL("../tools/pictures.mjs", import.meta.url).pathname, "no-such"], { encoding: "utf8" });
  assert.deepEqual([status, stdout], [1, ""]);
  assert.match(stderr, /No picture has "no-such" in its name/);
});

test("no lesson has the name of a folder of the site", () => {
  const taken = [...readdirSync(new URL("../web/", import.meta.url)), "pictures"];
  assert.deepEqual(lessons.filter(({ id }) => taken.includes(id)), []);
});

test("a start that fails still has the course in words in the HTML, with a link to each text in the language of the page", () => {
  const html = linked(course, lessons, UI);
  const [, en, pl] = html.match(/<div class="words">\n<div lang="en">([^]*?)\n<div lang="pl">([^]*?)\n<\/div>\n<\/div>/);
  for (const [lang, words] of Object.entries({ en, pl })) {
    const { fronts, outline, trouble } = UI[lang];
    assert.ok(words.includes(`<p class="byline">${outline.by} <a href="${AUTHOR.home}">${AUTHOR.name}</a></p>`));
    assert.deepEqual(all(words, /<a class="catalog-row" href="([^"]+)"/g), PUBLIC.filter((path) => path.endsWith("/pl/") === (lang === "pl")));
    const said = words.replaceAll("\u00a0", " ");
    for (const line of [fronts.start.title, fronts.start.phases.plain.line, trouble.unloaded.button, ...lessons.map(({ summary }) => summary[lang])]) assert.ok(said.includes(line.replaceAll("\u00a0", " ")), line);
    assert.ok(!words.includes(trouble.unloaded.title));
  }
  assert.equal(html.replace(/<div class="words">[^]*?<\/p>\n<\/div>\n<\/div>/, '<div class="words"></div>'), course);
  assert.equal(linked("<p>one</p>", lessons, UI), "<p>one</p>");
});
