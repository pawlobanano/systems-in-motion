import assert from "node:assert/strict";
import { readdirSync } from "node:fs";
import { test } from "node:test";
import { heads } from "../web/lessons/heads.js";
import { fresh } from "../web/place.js";
import { UI } from "../web/words.js";
import { lessons } from "./lessons.mjs";

const web = new URL("../web/", import.meta.url);

test("the head of each lesson says the same as the lesson", async () => {
  assert.deepEqual(heads.map(({ id }) => id), lessons.map(({ id }) => id));
  for (const head of heads) {
    const { default: lesson } = await import(new URL(`lessons/${head.id}.js`, web));
    const { lab, steps, ...rest } = head;
    assert.deepEqual(rest, Object.fromEntries(Object.keys(rest).map((name) => [name, lesson[name]])));
    assert.deepEqual(lab, lesson.lab.step(fresh(lesson.lab)).title);
    assert.deepEqual(steps, lesson.steps.map(({ short, chapter, title }) => ({ short, chapter, title })));
  }
});

test("each lesson and its notes have a head", () => {
  const files = readdirSync(new URL("lessons/", web)).filter((name) => name.endsWith("-notes.js"));
  assert.deepEqual(files.map((name) => name.replace("-notes.js", "")).sort(), heads.map(({ id }) => id).sort());
});

test("the opening says how many lessons there are and how long they take", () => {
  const minutes = heads.reduce((sum, each) => sum + each.minutes, 0);
  for (const { fronts } of Object.values(UI)) {
    for (const phase of ["stopped", "whole"]) {
      const [{ name, more }] = fronts.start.phases[phase].ways;
      assert.deepEqual([name, more].map((words) => Number(words.match(/\d+/)[0])), [heads.length, minutes]);
    }
  }
});
