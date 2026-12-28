import assert from "node:assert/strict";
import { readFileSync, readdirSync } from "node:fs";
import { test } from "node:test";
import { UI } from "../web/words.js";

const web = new URL("../web/", import.meta.url);
const flat = (css) => css.replace(/\([^()]*\)/g, "");
const alone = (css) => [...flat(flat(css)).matchAll(/([^{};]+)\{/g)].flatMap(([, list]) => [...list.matchAll(/(?:^|,)\s*\.([\w-]+)(?=:|\[|\s*(?:,|$))/g)].map(([, name]) => name));

test("a sign of the legend and a total get no rule that another part of the page made for its own class", () => {
  const names = new Set([...Object.keys(UI.pl.legend), ...Object.keys(UI.pl.stats)]);
  for (const file of readdirSync(web).filter((name) => name.endsWith(".css"))) {
    assert.deepEqual(alone(readFileSync(new URL(file, web), "utf8")).filter((name) => names.has(name)), [], file);
  }
});
