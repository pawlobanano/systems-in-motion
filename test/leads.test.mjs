import assert from "node:assert/strict";
import { registerHooks } from "node:module";
import { test } from "node:test";
import { ruler } from "../web/ruler.js";
import { runOf } from "../web/runs.js";
import { lessons } from "./lessons.mjs";

const source = "export const lines = () => globalThis.guide; export const called = () => []; export const wordRings = () => () => {};";
registerHooks({ load: (url, context, next) => (/\/web\/(lines|mentions)\.js$/.test(url) ? { format: "module", source, shortCircuit: true } : next(url, context)) });

let still;
globalThis.guide = { arm: (loops, when, sign) => (still = sign) };
const { leads } = await import("../web/leads.js");

function loopOf(scene) {
  const [Run] = runOf(scene);
  const run = new Run(scene, { paused: () => true });
  return run.seek && { length: run.length, still: run.still, events: run.events() };
}

test("the sign of the still picture stands at its place on the tape", () => {
  let loop;
  const guides = leads({ run: { loop: () => loop } });
  const signs = lessons.flatMap((lesson) =>
    lesson.steps.flatMap((step) => {
      loop = loopOf(step.scene);
      if (!loop?.still) return [];
      guides.arm({ lesson, step }, "pl");
      assert.equal(still.part, ruler(loop).at(loop.still));
      return Math.abs(still.part - loop.still / loop.length);
    }),
  );
  assert.ok(Math.max(...signs) > 0.01);
});
