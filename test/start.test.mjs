import assert from "node:assert/strict";
import { existsSync, readFileSync } from "node:fs";
import { test } from "node:test";
import { runInNewContext } from "node:vm";
import "./page.mjs";

const { AUTHOR } = await import("../web/colophon.js");
const { proof } = await import("../web/proof.js");
const { UI } = await import("../web/words.js");
const file = (name) => new URL(`../web/${name}`, import.meta.url);
const page = readFileSync(file("index.html"), "utf8");
const rule = page.match(/<script>([^<]*sim:lang[^<]*)<\/script>/)[1];
const meta = (name) => page.match(new RegExp(`<meta (?:name|property)="${name}" content="([^"]*)">`))[1];

function lang(languages, getItem = () => null) {
  const document = { documentElement: { lang: "en" } };
  runInNewContext(rule, { document, navigator: { languages }, localStorage: { getItem } });
  return document.documentElement.lang;
}

test("a first visit gets the first language of the browser that the course has, else English", () => {
  const table = { "pl-PL,pl,en-US": "pl", PL: "pl", "en-US,pl": "en", "de-DE,pl,en": "pl", "de-DE,fr": "en", "plt,csb": "en" };
  for (const [languages, want] of Object.entries(table)) assert.equal(lang(languages.split(",")), want, languages);
  assert.equal(lang([]), "en");
  assert.equal(lang(undefined), "en");
});

test("a saved language wins, and a wrong or blocked one does not", () => {
  assert.equal(lang(["pl"], () => "en"), "en");
  assert.equal(lang(["en"], () => "pl"), "pl");
  assert.equal(lang(["pl"], () => "xx"), "pl");
  assert.equal(lang(["pl"], () => { throw new Error("denied"); }), "pl");
});

test("the start page knows each language of the course", () => {
  for (const id of Object.keys(UI)) {
    assert.equal(lang([id]), id);
    assert.ok(page.includes(`<div class="notice" lang="${id}" data-nosnippet>`), id);
    const [, line] = page.match(new RegExp(`<div class="about">[^]*?<p lang="${id}">([^<]+)</p>`));
    assert.equal(line.replaceAll("&nbsp;", " "), UI[id].outline.about);
  }
});

test("the first heading is in the page before a module runs", () => {
  for (const id of Object.keys(UI)) {
    const [, words] = page.match(new RegExp(`<h1>[^]*?<span lang="${id}">([^<]+)</span>`));
    assert.equal(words.replaceAll("&nbsp;", " "), UI[id].fronts.start.title);
  }
});

test("the opening names its author in the page before a module runs, with a plain link", () => {
  const [, front] = page.match(/<section class="front" id="front" role="main">([^]*?)<\/section>/);
  const [, words, home, once, name] = front.match(/<p class="byline">(.*?) <a href="([^"]+)" target="_blank" rel="noopener" onclick="([^"]+)">([^<]+)<\/a><\/p>/);
  assert.deepEqual({ home, name }, AUTHOR);
  assert.equal(words, Object.keys(UI).map((id) => `<span lang="${id}">${UI[id].outline.by}</span>`).join(""));
  assert.deepEqual([0, 1, 2].map((detail) => runInNewContext(`(() => { ${once} })()`, { event: { detail } })), [true, true, false]);
});

test("the last page does not name the author", () => assert.match(readFileSync(file("first.css"), "utf8"), /^\.front\[data-name="end"\] \.byline \{\n  display: none;\n\}/m));

test("the opening has a still picture for each screen and theme, small enough to come first", () => {
  assert.match(page, /`still-\$\{.*\? "phone" : "desk"\}-\$\{.*\}\.webp`/);
  for (const screen of ["phone", "desk"]) for (const theme of ["dark", "light"]) assert.ok(readFileSync(file(`still-${screen}-${theme}.webp`)).length < 16e3, `${screen} ${theme}`);
});

test("the page has one title and one description everywhere, and names itself as the only address", () => {
  assert.equal(page.match(/<title>([^<]+)<\/title>/)[1], UI.en.course);
  assert.equal(meta("og:title"), UI.en.course);
  assert.equal(meta("og:description"), meta("description"));
  assert.equal(page.match(/<link rel="canonical" href="([^"]+)">/)[1], meta("og:url"));
  assert.ok(UI.en.course.length <= 60 && UI.pl.course.length <= 70 && meta("description").length <= 160);
});

test("a link shows a picture that is in the published folder, with its true size", () => {
  const home = meta("og:url");
  const picture = meta("og:image");
  assert.ok(picture.startsWith(home));
  const data = readFileSync(file(picture.slice(home.length)));
  const at = data.indexOf(Buffer.from([0xff, 0xc0, 0, 17, 8]));
  assert.deepEqual([data.readUInt16BE(at + 7), data.readUInt16BE(at + 5)], [Number(meta("og:image:width")), Number(meta("og:image:height"))]);
  assert.ok(data.length < 300e3, `${data.length} bytes`);
});

test("the published folder turns off Jekyll, so GitHub sends the files as they are", () => assert.ok(existsSync(file(".nojekyll"))));

test("the sources have a check only when the page has one to give", () => {
  const bars = (verify) => {
    const { children } = document.body;
    proof(() => ({}), () => {}, verify);
    return children.at(-1).all().filter((at) => at.classes.has("proof-bar")).length;
  };
  assert.deepEqual([bars(null), bars(async () => [])], [0, 1]);
});

test("a page that cannot start says so, and a page that runs does not", () => {
  const classes = new Set(["boot"]);
  const boot = { className: "boot", classList: { contains: (name) => classes.has(name) } };
  let fail;
  runInNewContext(page.match(/<script>(\s*function stuck[^<]*)<\/script>/)[1], { document: { getElementById: () => boot }, addEventListener: (_, hear) => (fail = hear), navigator: {} });
  classes.add("gone");
  fail();
  assert.equal(boot.className, "boot");
  classes.delete("gone");
  fail();
  assert.equal(boot.className, "boot stuck");
});

test("a page whose worker changes before it stands starts again, and one that stands goes on", () => {
  const [, script] = page.match(/<script>(\s*function stuck[^<]*)<\/script>/);
  const loads = (boot) => {
    let [count, change] = [0, null];
    const serviceWorker = { addEventListener: (type, run) => type === "controllerchange" && (change = run) };
    runInNewContext(script, { document: { getElementById: () => boot }, addEventListener() {}, location: { reload: () => count++ }, navigator: { serviceWorker } });
    change();
    return count;
  };
  const stands = (on) => ({ classList: { contains: () => on } });
  assert.deepEqual([loads(null), loads(stands(false)), loads(stands(true))], [1, 1, 0]);
});

test("the button of a page that did not start takes a newer version first", async () => {
  const [, script] = page.match(/<script>(\s*function stuck[^<]*)<\/script>/);
  const presses = async ({ waiting, installing, update = async () => {}, controller = {} }) => {
    const log = [];
    const boot = { className: "boot stuck" };
    const worker = (name) => name && { postMessage: (word) => log.push(`${word} ${name}`) };
    const own = { waiting: worker(waiting), installing: null, update: () => update().then(() => (own.installing = worker(installing))) };
    const heard = {};
    const world = { document: { getElementById: () => boot }, addEventListener() {}, location: { reload: () => log.push("load") }, setTimeout: (run) => (heard.late = run), navigator: { serviceWorker: controller && { controller, getRegistration: async () => own, addEventListener: (type, run) => (heard[type] = run) } } };
    runInNewContext(script, world);
    world.reload();
    await new Promise(setImmediate);
    return { log, boot, heard };
  };
  const taken = await presses({ waiting: "good", installing: "newest" });
  assert.deepEqual([taken.log, taken.boot.className], [["take good"], "boot"]);
  taken.heard.controllerchange();
  assert.deepEqual(taken.log, ["take good", "load"]);
  const silent = await presses({ waiting: "good" });
  silent.heard.late();
  assert.deepEqual(silent.log, ["take good", "load"]);
  assert.deepEqual((await presses({ installing: "newest" })).log, ["take newest"]);
  assert.deepEqual((await presses({})).log, ["load"]);
  assert.deepEqual((await presses({ update: () => Promise.reject(new Error("no network")) })).log, ["load"]);
  assert.deepEqual((await presses({ waiting: "good", controller: null })).log, ["load"]);
  assert.equal(page.match(/onclick="reload\(\)"/g).length, 2);
});

test("the page has a way on before its script, and it leads to the first lesson in the words of the script", async () => {
  const { lessons } = await import("./lessons.mjs");
  assert.equal(page.match(/location\.hash = "([^"]+)"/)[1], `#/${lessons[0].id}/1`);
  const [, words] = page.match(/<button type="button" onclick="leave\(\)">(.*?)<\/button>/);
  for (const lang of ["pl", "en"]) assert.equal(words.match(new RegExp(`lang="${lang}">([^<]+)`))[1], UI[lang].fronts.start.phases.plays.ways[0].name);
});
