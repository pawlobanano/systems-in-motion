import assert from "node:assert/strict";
import { test } from "node:test";
import { find, go, key, media, run } from "./page.mjs";

const { UI } = await import("../web/words.js");

const { step, lab } = UI.pl.send;
const LAB = "#/circuit-breaker/lab";
let out = [];

function device(phone) {
  out = [];
  media.touch = phone;
  Object.defineProperty(globalThis, "navigator", { value: { languages: [], clipboard: { writeText: async (text) => out.push(text) }, share: phone ? async (page) => out.push(page) : undefined }, configurable: true });
}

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
