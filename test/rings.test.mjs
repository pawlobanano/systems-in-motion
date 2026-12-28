import assert from "node:assert/strict";
import { test } from "node:test";
import { mentions } from "../web/mentions.js";
import { lessons, local } from "./lessons.mjs";
import { rings } from "../web/rings.js";

test("one shape has the ring: the tap card wins, then the pointer, a pressed word, the held line and the link", () => {
  const marks = [];
  const ring = rings((id) => marks.push(id));
  ring("link", "db");
  ring("held", "cache");
  ring("over", "buyers");
  ring("over");
  ring("pin", "db");
  ring("held");
  ring("pin");
  ring("link");
  assert.deepEqual(marks, ["db", "cache", "buyers", "cache", "db", null]);
});

test("the ring of the envelope is the last one", () => {
  const marks = [];
  const ring = rings((id) => marks.push(id));
  ring("thing", "thing");
  assert.ok(ring.wins("thing"));
  ring("held", "cache");
  assert.ok(!ring.wins("thing"));
  ring("held");
  assert.ok(ring.wins("thing"));
  assert.deepEqual(marks, ["thing", "cache", "thing"]);
});

test("a scene that comes later gets the ring that is on", () => {
  const marks = [];
  const ring = rings((id) => marks.push(id));
  ring.again();
  ring("link", "db");
  ring.again();
  assert.deepEqual(marks, [null, "db", "db"]);
});

test("a word gets its shape in each Polish case, one time, and not inside another word", () => {
  const names = { carrier: { pl: "przewoźni\\p{L}+" }, breaker: { pl: "(circuit )?breaker\\p{L}*" }, db: { pl: "baz[aąeęyo]|bazie" } };
  const found = (text) => mentions(text, Object.entries(names), "pl").map(({ id, from, to }) => `${id} ${text.slice(from, to)}`);
  assert.deepEqual(found("Circuit breaker pyta przewoźnika, a potem przewoźnik milczy."), ["breaker Circuit breaker", "carrier przewoźnika"]);
  assert.deepEqual(found("Podbazy nie ma, jest w bazie."), ["db bazie"]);
  assert.deepEqual(found("Nic."), []);
});

test("the text of each step names one shape of its scene or more, in both languages", () => {
  for (const lesson of lessons)
    for (const [i, step] of lesson.steps.entries())
      for (const lang of ["pl", "en"]) {
        const names = Object.entries(step.names ?? lesson.names).filter(([id]) => step.scene.entities.some((shape) => shape.id === id));
        assert.ok(mentions(local(step.body, lang).join(" "), names, lang).length > 0, `${lesson.id} ${i + 1} ${lang}`);
      }
});
