import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import { atStart, bare, fresh, href, key, known, where } from "../web/place.js";
import { lessons } from "./lessons.mjs";

const host = lessons.find((lesson) => lesson.lab);
const first = lessons[0];
const last = first.steps.length - 1;

test("where gives back every place that href writes", () => {
  for (const lesson of lessons) {
    for (let index = 0; index < lesson.steps.length; index++) {
      const place = { lab: false, lesson, index };
      assert.equal(href(place), `#/${lesson.id}/${index + 1}`);
      assert.deepEqual(where(href(place), lessons), place);
    }
  }
  const lab = { lab: true, lesson: host, index: 0 };
  assert.equal(href(lab), `#/${host.id}/lab`);
  assert.deepEqual(where(href(lab), lessons), lab);
});

test("href needs no lab for a lesson step", () => {
  assert.equal(href({ lesson: first, index: 0 }), `#/${first.id}/1`);
});

test("#/lab gives the host lesson, else the first lesson", () => {
  assert.deepEqual(where("#/lab", lessons), { lab: true, lesson: host, index: 0 });
  const plain = lessons.map(({ lab, ...lesson }) => lesson);
  assert.deepEqual(where("#/lab", plain), { lab: false, lesson: plain[0], index: 0 });
});

test("#/lab opens the lesson that has a lab, also when it is not the first", () => {
  const { lab, ...plain } = host;
  const list = [{ ...plain, id: "plain" }, host];
  assert.deepEqual(where("#/lab", list), { lab: true, lesson: host, index: 0 });
  assert.deepEqual(where(`#/${host.id}/2`, list), { lab: false, lesson: host, index: 1 });
});

test("each lesson with a lab has its own address, and a lesson with no lab opens its first step", () => {
  const other = { ...host, id: "other" };
  const plain = { ...host, id: "plain", lab: undefined };
  const list = [plain, host, other];
  for (const lesson of [host, other]) assert.deepEqual(where(`#/${lesson.id}/lab`, list), { lab: true, lesson, index: 0 });
  assert.deepEqual(where("#/plain/lab", list), { lab: false, lesson: plain, index: 0 });
  assert.deepEqual(where("#/unknown/lab", list), { lab: false, lesson: plain, index: 0 });
  assert.deepEqual(where("#/lab", list), { lab: true, lesson: host, index: 0 });
});

test("a lesson address with no step, or with a wrong one, opens that lesson", () => {
  const { id } = lessons[1];
  for (const hash of [`#/${id}`, `#/${id}/`, `#/${id}/x`, `#/${id}/1/2`, `#/${id}/-1`]) assert.deepEqual(where(hash, lessons), { lab: false, lesson: lessons[1], index: 0 }, hash);
});

test("a bare address names no lesson", () => {
  for (const hash of ["", "#", "#/"]) assert.equal(bare(hash), true, hash);
  for (const hash of ["#/lab", "#/x", `#/${first.id}/1`]) assert.equal(bare(hash), false, hash);
});

test("an address with an id that no lesson has is not known", () => {
  for (const hash of ["", "#", "#/", "#/lab", "#/start", "#/end", `#/${first.id}`, `#/${first.id}/`, `#/${first.id}/99`]) assert.equal(known(hash, lessons), true, hash);
  for (const hash of ["#/x", "#/x/2", "#/lab/1", `#/${first.id}x/1`]) assert.equal(known(hash, lessons), false, hash);
});

test("a hash with no step gives step 0 of the first lesson", () => {
  for (const hash of ["", "#", "#/", "#/x", "#/lab/1", `#/${first.id}`, `#/${first.id}/`, `#/${first.id}/x`, "#/load-balancing/0/1"]) {
    assert.deepEqual(where(hash, lessons), { lab: false, lesson: first, index: 0 }, hash);
  }
});

test("an unknown or soon id keeps its step in the first lesson", () => {
  assert.deepEqual(where("#/soon/3", lessons), { lab: false, lesson: first, index: 2 });
  assert.deepEqual(where("#/x/2", lessons), { lab: false, lesson: first, index: 1 });
  assert.deepEqual(where("#/x/4", lessons), { lab: false, lesson: first, index: last });
});

test("the step is clamped to the lesson", () => {
  for (const step of [0, -1, -99]) assert.equal(where(`#/${first.id}/${step}`, lessons).index, 0);
  assert.equal(where(`#/${first.id}/99`, lessons).index, last);
  assert.equal(where(`#/${first.id}/${last + 1}`, lessons).index, last);
});

test("key for a lesson step and for the lab", () => {
  assert.equal(key({ lab: false, lesson: first, index: 1 }), `${first.id}/1`);
  assert.equal(key({ lab: true, lesson: host, index: 0 }), `${host.id}/lab`);
});

test("fresh gives new values at the start of each control", () => {
  const values = fresh(host.lab);
  assert.deepEqual(values, { algorithm: "round robin", rate: 6, servers: 3 });
  values.rate = 12;
  assert.deepEqual(fresh(host.lab), { algorithm: "round robin", rate: 6, servers: 3 });
});

test("the values are at the start when each control is", () => {
  const values = { algorithm: "round robin", rate: 6, servers: 3 };
  assert.equal(atStart(host.lab, values), true);
  assert.equal(atStart(host.lab, { ...values, rate: 12 }), false);
  assert.equal(atStart(host.lab, { ...values, servers: 1 }), false);
});

test("place.js imports nothing", () => {
  const source = readFileSync(new URL("../web/place.js", import.meta.url), "utf8");
  assert.doesNotMatch(source, /^import /m);
  assert.doesNotMatch(source, /\b(window|document|location|matchMedia)\b/);
});

test("the moment in an address changes no place", () => {
  const { id } = lessons[1];
  for (const place of [`#/${id}`, `#/${id}/2`, `#/${id}/lab`]) {
    assert.deepEqual(where(`${place}?at=start+1&loop=2`, lessons), where(place, lessons));
    assert.ok(known(`${place}?at=start`, lessons));
  }
});
