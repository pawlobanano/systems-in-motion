import assert from "node:assert/strict";
import { registerHooks } from "node:module";
import { test } from "node:test";

const broken = ["lessons/guard.js", "lessons/notes.js"];
registerHooks({
  load(url, context, next) {
    if (broken.some((name) => url.endsWith(name))) throw new Error(`no ${url}`);
    return next(url, context);
  },
});
const warned = [];
console.warn = (error) => warned.push(error.message);

const { box, go, key } = await import("./page.mjs");
const { UI } = await import("../web/words.js");
const settled = () => new Promise(setImmediate);
const words = (root) => [root.textContent, ...root.children.flatMap(words)].filter(Boolean);
const signs = () => document.body.children.filter((at) => at.classes?.has("sleep")).flatMap(words);

test("a lesson that does not come leaves the page as it stands and says what to do", async () => {
  go("#/thundering-herd/2");
  const { title } = document;
  go("#/guard/1");
  assert.deepEqual([document.title, signs()], [title, [UI.pl.opens]]);
  await settled();
  const { title: head, button } = UI.pl.trouble.lesson;
  assert.equal(document.title, title);
  assert.deepEqual([signs()[0], signs().at(-1)], [head, button]);
  key("l");
  assert.equal(location.hash, "#/thundering-herd/lab");
  assert.deepEqual(signs(), []);
});

test("notes that do not come say so in their own place", () => {
  assert.ok(warned.some((message) => message.endsWith("notes.js")));
  assert.ok(words(box("model")).includes(UI.pl.trouble.note.button));
});
