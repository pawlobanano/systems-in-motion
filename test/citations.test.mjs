import assert from "node:assert/strict";
import { test } from "node:test";
import { citations } from "../web/citations.js";
import { lessons } from "./lessons.mjs";
import { UI } from "../web/words.js";

const prefs = { ui: UI.en, lang: "en", tie: (text) => text };

test("each step names its sources with the number of the text, the quote and the address", () => {
  for (const lesson of lessons) {
    lesson.steps.forEach((step, index) => {
      const { items, where } = citations({ lesson, index }, prefs, false);
      assert.equal(items.length, (step.proof ?? []).length);
      assert.ok(where.endsWith(step.title.en));
      for (const { number, claim, quote, url } of items) {
        assert.match(number, /^\d+\.\d+$/);
        assert.ok(claim && quote && url.startsWith("https://"));
      }
    });
  }
});

test("the foot tells the day of the last check, today after a new check, and the keys only to a mouse", () => {
  const [lesson] = lessons;
  const mouse = citations({ lesson, index: 0 }, prefs, false);
  const finger = citations({ lesson, index: 0 }, prefs, true);
  assert.match(mouse.foot[0], /^Checked .*20\d\d/);
  assert.equal(mouse.fresh()[0], UI.en.proof.foot()[0]);
  assert.deepEqual([mouse.foot.at(-1), finger.foot.length], [UI.en.proof.keys, mouse.foot.length - 1]);
});
