import assert from "node:assert/strict";
import { test } from "node:test";
import { box, find, go, key, media, run } from "./page.mjs";

const { DATES, UI } = await import("../web/words.js");
const { NEWS } = await import("../web/news.js");
const { VERSION } = await import("../web/version.js");

const { step, lab } = UI.pl.send;
const LAB = "#/circuit-breaker/lab";
let out = [];

function device(phone) {
  out = [];
  media.touch = phone;
  Object.defineProperty(globalThis, "navigator", { value: { languages: [], clipboard: { writeText: async (text) => out.push(text) }, share: phone ? async (page) => out.push(page) : undefined }, configurable: true });
}

const words = (text) => text.replaceAll("\u00a0", " ").replaceAll("\u2060", "");
const icon = () => find("caption", (at) => at.classes.has("title")).children[1].children[0];
const row = () => find("caption", (at) => at.classes.has("worded")).children[0];

test("the chain beside the title of a step copies its plain address on a computer, also in a pause", async () => {
  device(false);
  go("#/guard/3");
  run(2);
  key(" ");
  assert.equal(icon().title, step.name);
  await icon().onclick();
  assert.deepEqual(out, ["http://sim.test/#/guard/3"]);
  key(" ");
});

test("on a phone it opens the sheet of the phone, and the text names the step and the lesson", async () => {
  device(true);
  go("#/guard/2");
  assert.equal(icon().title, step.sent);
  await icon().onclick();
  const [{ title, text, url }] = out;
  assert.deepEqual([url, title.startsWith(text.split(" · ")[0]), text.endsWith(" · Strażnik przed aplikacją")], ["http://sim.test/#/guard/2", true, true]);
});

test("the chain of a lab reads the settings at the press, and names the lab", async () => {
  device(true);
  go(LAB);
  assert.equal(icon().title, lab.sent);
  const chain = icon();
  await chain.onclick();
  const other = find("lab", (at) => at.ariaPressed === "false" && at.title);
  other.click();
  await chain.onclick();
  const [before, after] = out;
  assert.ok(before.url.startsWith(`http://sim.test/${LAB}?test=`));
  assert.notEqual(before.url, after.url);
  assert.ok(!after.url.includes("at="));
  assert.equal(after.text, "Laboratorium: Circuit breaker");
});

test("the address that goes out has no query of the site that sent the reader", async () => {
  device(false);
  const { href } = location;
  location.href = "http://sim.test/course/?fbclid=1#/guard/1";
  go("#/guard/1");
  await icon().onclick();
  location.href = href;
  assert.deepEqual(out, ["http://sim.test/course/#/guard/1"]);
});

test("a browser that refuses to copy gets the address in a field beside the title", async () => {
  device(false);
  go("#/thundering-herd/1");
  navigator.clipboard.writeText = () => Promise.reject(new Error("denied"));
  await icon().onclick();
  const field = find("caption", (at) => at.classes.has("title")).children[1].parentElement.children.find((at) => at.classes.has("address"));
  assert.equal(field.value, "http://sim.test/#/thundering-herd/1");
});

test("a closed sheet and a second tap on an open one say nothing, and a sheet that fails copies the address", async () => {
  device(true);
  go("#/guard/3");
  for (const name of ["AbortError", "InvalidStateError"]) {
    navigator.share = () => Promise.reject(Object.assign(new Error("closed"), { name }));
    await icon().onclick();
  }
  assert.deepEqual(out, []);
  navigator.share = () => Promise.reject(new Error("denied"));
  await icon().onclick();
  await new Promise(setImmediate);
  assert.deepEqual(out, ["http://sim.test/#/guard/3"]);
});

test("the row under the text copies the whole text of the step, and stands before the way on and the sources", async () => {
  device(false);
  go("#/guard/4");
  const scroll = find("caption", (at) => at.classes.has("scroll"));
  const names = scroll.children.map(({ classes }) => [...classes][0]);
  assert.deepEqual(names.slice(names.indexOf("body")), ["body", "copy", "ahead", "sources"]);
  assert.equal(row().title, UI.pl.copy.step);
  assert.deepEqual(row().children.at(-1).children, [UI.pl.copy.step]);
  await row().onclick();
  assert.ok(out[0].includes("Źródła:"));
  go(LAB);
  assert.equal(row().title, UI.pl.copy.lab);
});

const dialog = (name) => document.body.children.find((at) => at.classes?.has(name));
const version = (list) => list.all().find(({ textContent }) => textContent === `wersja ${VERSION}`);

test("the version opens the card of the news over the lesson menu, and its button closes only the card", () => {
  device(false);
  key("/");
  const [menu, card] = [dialog("outline"), dialog("news-card")];
  version(menu).onclick();
  assert.deepEqual([menu.open, card.open], [true, true]);
  const all = card.all();
  const texts = all.map(({ textContent }) => words(textContent ?? ""));
  for (const text of [UI.pl.news.name, `Wersja ${NEWS.version} · ${DATES.pl.format(new Date(NEWS.date))}`, UI.pl.news.all]) assert.ok(texts.includes(text), text);
  const lines = all.filter(({ children }) => children.length === 2 && typeof children[1] === "string").map(({ children: [lead, rest] }) => [words(lead.textContent), words(rest).trim()]);
  assert.deepEqual(lines, NEWS.pl);
  assert.ok(all.find(({ href }) => href).href.endsWith("/blob/main/CHANGELOG.md"));
  all.find(({ title }) => title === UI.pl.proof.close).onclick();
  assert.deepEqual([menu.open, card.open], [true, false]);
  menu.close();
});

test("the version in the lesson sheet of a phone opens the same card", () => {
  device(true);
  const frame = box("frame");
  frame.getBoundingClientRect = () => ({ left: 0, top: 0, right: 400, bottom: 400, width: 400, height: 400 });
  box("where").onclick();
  const [sheet, card] = [dialog("course"), dialog("news-card")];
  version(sheet).onclick();
  assert.deepEqual([sheet.open, card.open], [true, true]);
  card.close();
  sheet.close();
  delete frame.getBoundingClientRect;
  device(false);
});

test("the news has one to three lines, the same number in each language, and its version stands in the changelog with its date", async () => {
  const { readFile } = await import("node:fs/promises");
  const log = await readFile(new URL("../CHANGELOG.md", import.meta.url), "utf8");
  assert.ok(NEWS.pl.length >= 1 && NEWS.pl.length <= 3);
  assert.equal(NEWS.en.length, NEWS.pl.length);
  assert.deepEqual(Object.keys(NEWS).filter((name) => Array.isArray(NEWS[name])), Object.keys(UI));
  assert.ok(log.includes(`\n## v${NEWS.version}\n\n${NEWS.date}\n`));
});
