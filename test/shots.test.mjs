import assert from "node:assert/strict";
import { test } from "node:test";
import { moments, shot, spread } from "../tools/shots.mjs";

test("a lesson alone means all its steps and its lab", () => {
  assert.deepEqual(spread("load-balancing"), ["load-balancing/1", "load-balancing/2", "load-balancing/3", "load-balancing/lab"]);
  assert.deepEqual(spread("guard/2"), ["guard/2"]);
  assert.ok(spread("all").length > spread("guard").length);
});

test("a second of a story becomes the address of that moment, and a later one is its end", () => {
  assert.deepEqual(shot("guard/2@4.5", "iso"), { name: "guard-2-4.5", hash: "#/guard/2?at=guard-lowered+0.9&view=45" });
  assert.equal(shot("guard/2@15.3", "front").hash, shot("guard/2@10.8", "front").hash);
});

test("a scene with no story plays for the seconds", () => {
  assert.deepEqual(shot("load-balancing/2@3", "iso"), { name: "load-balancing-2-3", hash: "#/load-balancing/2", wait: 3 });
});

test("an address of the page is a place, with the settings of its lab", () => {
  assert.match(shot("http://127.0.0.1:8585/#/guard/lab?guard=twice@6", "iso").hash, /^#\/guard\/lab\?test=guard&guard=twice&at=/);
});

test("a wrong place and a wrong setting say what is there", () => {
  assert.throws(() => shot("gard/1"), /Lessons: load-balancing/);
  assert.throws(() => shot("guard/lab?guard=thrice"), /Options: default, two/);
  assert.throws(() => shot("load-balancing/lab?servers=99"), /From/);
});

test("the moments of a step have their seconds and their names", () => {
  assert.match(moments("guard/2"), /3\.60 {2}guard-lowered\n/);
  assert.match(moments("load-balancing/1"), /no tape/);
});
