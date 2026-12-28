import assert from "node:assert/strict";
import { test } from "node:test";
import { UI } from "../web/words.js";
import { box, go, key, run } from "./page.mjs";

const BEAT = 0.2;
const hint = () => box("hint").children[0]?.children.at(-1).replaceAll("\u00a0", " ") ?? "";
const onward = (title) => UI.pl.tips.onward(title).replaceAll("\u00a0", " ");

test("with no change the way on comes after a minute in the lab, and never beside a comparison", () => {
  go("#/circuit-breaker/lab");
  key("c");
  for (let t = 0; t < 90; t += BEAT) {
    run(0);
    assert.notEqual(hint(), onward("The thundering herd problem"));
  }
  go("#/circuit-breaker/4");
  go("#/circuit-breaker/lab");
  let at = 0;
  while (at < 90 && hint() !== onward("The thundering herd problem")) {
    run(0);
    at += BEAT;
  }
  assert.ok(at > 59 && at < 71, String(at));
});
