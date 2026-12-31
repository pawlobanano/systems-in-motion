import assert from "node:assert/strict";
import { test } from "node:test";

const ADDRESS = "#/transactional-outbox/lab?test=service&service=send&crash=before&at=stray-1+0.2&view=45";
const labs = { "transactional-outbox": { test: "service", service: "send", crash: "before", relay: "now", warehouse: "gone" }, "load-balancing": { rate: 9, servers: 4 } };
globalThis.address = ADDRESS;
globalThis.session = { "sim:return": JSON.stringify({ address: ADDRESS, height: "peek", top: 120, page: 0, speed: 1.5, paused: false, plays: true, linked: false, labs }) };

const { box, find, go, key, run } = await import("./page.mjs");
const { default: outbox } = await import("../web/lessons/transactional-outbox.js");
const title = (control, id) => outbox.lab.controls.find((each) => each.id === control).options.find((each) => each.id === id).title.pl;
const pressed = (control, id) => find("lab", (at) => at.title === title(control, id))?.ariaPressed;
const time = () => world.time();
const [START] = outbox.lab.controls.filter(({ id }) => id === "warehouse").map(({ start }) => start);

test("after the load the story goes on from its second, at its speed, with a plain address and no ring", () => {
  const from = time();
  assert.ok(from > 1, `${from}`);
  assert.deepEqual([box("pause").ariaLabel, location.hash, document.documentElement.classes.has("arrived")], ["Pauza", "#/transactional-outbox/lab", false]);
  run(2);
  assert.ok(time() > from);
  assert.equal(find("drawer", (at) => at.classes.has("speed")).title, "Tempo: 1,5×");
});

test("the text stands where it was", () => {
  assert.equal(box("caption").querySelector(".scroll").scrollTop, 120);
});

test("the settings of all labs are back, and one that the new version does not know has its start value", () => {
  assert.deepEqual([pressed("service", "send"), pressed("crash", "before")], ["true", "true"]);
  find("lab", (at) => at.title === title("test", "relay")).click();
  assert.equal(pressed("relay", "now"), "true");
  find("lab", (at) => at.title === title("test", "warehouse")).click();
  assert.equal(pressed("warehouse", START), "true");
  go("#/load-balancing/lab");
  assert.ok(find("lab", (at) => String(at.value) === "9"));
});

test("the record serves one load", () => {
  assert.equal(sessionStorage.getItem("sim:return"), "");
  key(" ");
});
