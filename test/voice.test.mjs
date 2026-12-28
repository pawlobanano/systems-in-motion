import assert from "node:assert/strict";
import { test } from "node:test";
import loadBalancing from "../web/lessons/load-balancing.js";
import thunderingHerd from "../web/lessons/thundering-herd.js";
import { box, click, find, go, key, media, run } from "./page.mjs";

await import("../web/app.js");

const { sums } = await import("../web/voice.js");
const { NUMBERS, UI } = await import("../web/words.js");
const said = () => box("voice").children[0];

test("a new step is said once with its number and title, and a new lesson with its name", () => {
  go("#/load-balancing/1");
  go("#/load-balancing/2");
  assert.equal(said(), "Krok 2/3. Load balancer przed pulą serwerów");
  go("#/thundering-herd/1");
  assert.equal(said(), `${thunderingHerd.title}. Krok 1/${thunderingHerd.steps.length}. ${thunderingHerd.steps[0].title.pl}`);
  key("l");
  assert.match(said(), /^Laboratorium\. /);
});

test("a lab choice says the sentence of its result, and running totals are never said", () => {
  go("#/thundering-herd/lab");
  const next = find("lab", (at) => at.onclick && at.ariaPressed === "false");
  next.click();
  const result = said();
  assert.ok(result.length > 20);
  assert.doesNotMatch(result, /^Laboratorium/);
  run(5);
  assert.equal(said(), result);
});

test("a stepper says its new value", () => {
  go("#/load-balancing/lab");
  find("lab", (at) => at.title === "Dodaj serwer").click();
  assert.equal(said(), `${loadBalancing.lab.controls.at(-1).name.pl}: 4`);
});

test("a hand on a still picture makes it the present, so play goes on from there", () => {
  media.calm = true;
  go("#/load-balancing/1");
  go("#/load-balancing/lab");
  const total = (name) => Number(box("hud").all().find((at) => at.id === `stat-${name}`).textContent);
  const served = total("served");
  assert.equal(box("pause").ariaLabel, "Wznów");
  assert.ok(served > 0);
  click("app-2");
  assert.equal(said(), "app-2: nie działa");
  key(" ");
  run(2);
  assert.ok(total("served") > served);
  assert.ok(total("failed") > 0);
  media.calm = false;
});

test("the results of a comparison name the side of each number", () => {
  const waited = (value) => [{ name: "waited", value }];
  assert.equal(sums(waited(4), waited(2), UI.en, NUMBERS.en), "statuses that waited: Left 4, Right 2");
  assert.equal(sums([{ name: "renewed", unit: "s", value: 1.24 }], [], UI.pl, NUMBERS.pl), "od 1. zapytania do nowej listy: 1,2\u00a0s");
});
