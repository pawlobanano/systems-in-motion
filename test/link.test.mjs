import assert from "node:assert/strict";
import { test } from "node:test";
import { address, opened } from "../web/link.js";
import { lessons } from "./lessons.mjs";
import { fresh, where } from "../web/place.js";
import { tested } from "../web/pair.js";
import { every } from "./choices.mjs";

const lesson = lessons.find(({ id }) => id === "transactional-outbox");
const STEP = { lab: false, lesson, index: 0 };
const LAB = { lab: true, lesson, index: 0 };

test("the address of a step names the event, and a person can read it", () => {
  assert.equal(address(STEP, { at: "lost-2+0.4" }), "#/transactional-outbox/1?at=lost-2+0.4");
  assert.equal(address(STEP, { at: "lost-2", view: "iso", turn: [-35, 12] }), "#/transactional-outbox/1?at=lost-2&view=45&turn=-35,12");
});

test("the address of a lab holds only the settings that matter for the test", () => {
  const values = { ...fresh(lesson.lab), test: "service", service: "send", crash: "before" };
  assert.equal(address(LAB, { values, at: "stray-1" }), "#/transactional-outbox/lab?test=service&service=send&crash=before&at=stray-1");
  assert.equal(address(LAB, { values: { ...values, test: "relay" }, at: "orders-2" }), `#/transactional-outbox/lab?test=relay&relay=${values.relay}&at=orders-2`);
});

test("each lab setting of each lesson comes back from its address, in the same place", () => {
  for (const lesson of lessons.filter(({ lab }) => lab)) {
    const place = { lab: true, lesson, index: 0 };
    for (const values of every(lesson.lab)) {
      const hash = address(place, { values, at: "start" });
      assert.deepEqual(where(hash, lessons), place);
      const link = opened(hash, place);
      assert.equal(address(place, { values: link.values, at: link.at }), hash);
      for (const id of hash.matchAll(/[?&](\w+)=/g).map(([, id]) => id).filter((id) => id !== "at")) assert.equal(link.values[id], values[id]);
    }
  }
});

test("a turned view comes back too", () => {
  const { at, turn, view } = opened(address(STEP, { at: "service-down+1.2", view: "iso", turn: [20, -4] }), STEP);
  assert.deepEqual({ at, turn, view }, { at: "service-down+1.2", turn: [20, -4], view: "iso" });
});

test("a plain address is no link, and a damaged link does no harm", () => {
  assert.equal(opened("#/transactional-outbox/1", STEP), null);
  assert.deepEqual(opened("#/transactional-outbox/lab?test=nothing&loop=x&turn=a,b&at=%E0%A4%A&&=", LAB), { values: fresh(lesson.lab), compare: undefined, at: "", view: undefined, turn: null });
});

const PARTS = ["compare", "at", "view", "turn"];

test("the parts of the address keep their names, because links hold them, and no setting of a lab takes one", () => {
  const all = address(STEP, { compare: "x", at: "start", view: "iso", turn: [1, 2] });
  assert.deepEqual([...new URLSearchParams(all.split("?")[1]).keys()], PARTS);
  for (const { lab } of lessons) for (const { id } of lab?.controls ?? []) assert.ok(!PARTS.includes(id));
});

const breaker = lessons.find(({ id }) => id === "circuit-breaker");
const BREAKER = { lab: true, lesson: breaker, index: 0 };

test("the second setting of a comparison stands beside the first one, with the name that the lab gives it", () => {
  const values = { ...fresh(breaker.lab), test: "places", places: "long" };
  const hash = address(BREAKER, { values, compare: "long-breaker", at: "service-late.4+0.2", view: "iso" });
  assert.equal(hash, "#/circuit-breaker/lab?test=places&places=long&compare=long-breaker&at=service-late.4+0.2&view=45");
  assert.equal(opened(hash, BREAKER).compare, "long-breaker");
});

test("each two settings of a test with a pair come back from their address, and no other two", () => {
  let count = 0;
  for (const lesson of lessons.filter(({ lab }) => lab)) {
    const place = { lab: true, lesson, index: 0 };
    for (const values of every(lesson.lab)) {
      const test = tested(lesson.lab, values);
      for (const { id } of lesson.lab.controls.flatMap(({ options = [] }) => options)) {
        const compare = opened(address(place, { values, compare: id, at: "start" }), place).compare;
        const fits = Boolean(test?.pair) && id !== values[test.id] && test.options.some((option) => option.id === id);
        assert.equal(compare, fits ? id : undefined, `${lesson.id} ${values.test} ${id}`);
        count += fits;
      }
    }
  }
  assert.ok(count > 0);
});

test("an unknown, an equal and a missing second setting, and one of a step, do nothing", () => {
  const plain = opened("#/circuit-breaker/lab?places=long&at=start", BREAKER);
  for (const part of ["compare=nothing", "compare=long", "compare=", "compare", "compare=twelve"]) assert.deepEqual(opened(`#/circuit-breaker/lab?places=long&${part}&at=start`, BREAKER), plain, part);
  assert.equal(plain.compare, undefined);
  assert.equal(opened("#/circuit-breaker/2?at=breaker-opens&compare=long-breaker", { lab: false, lesson: breaker, index: 1 }).compare, undefined);
});

test("a setting that the address does not name has its start value, and a step takes no settings", () => {
  assert.deepEqual(opened("#/transactional-outbox/lab?service=send", LAB).values, { ...fresh(lesson.lab), service: "send" });
  assert.deepEqual(opened("#/transactional-outbox/1?service=send&at=lost-2", STEP).values, {});
});

test("a count in an address is a whole number, or the start value stands", () => {
  const balancing = lessons.find(({ id }) => id === "load-balancing");
  const servers = (value) => opened(`#/load-balancing/lab?servers=${value}`, { lab: true, lesson: balancing, index: 0 }).values.servers;
  assert.equal(servers("2"), 2);
  assert.equal(servers("2.5"), fresh(balancing.lab).servers);
});
