import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import { cut, runs, tie } from "../web/tie.js";

const NB = " ";

test("tie joins one-letter Polish words to the next word, also in chains", () => {
  assert.equal(tie("a w domu", "pl"), `a${NB}w${NB}domu`);
  assert.equal(tie("W domu", "pl"), `W${NB}domu`);
  assert.equal(tie("Z i O u", "pl"), `Z${NB}i${NB}O${NB}u`);
  assert.equal(tie("tak, a potem", "pl"), `tak, a${NB}potem`);
  assert.equal(tie("(w domu)", "pl"), `(w${NB}domu)`);
  assert.equal(tie("„z serwera”", "pl"), `„z${NB}serwera”`);
});

test("tie keeps words that only end in a one-letter word", () => {
  assert.equal(tie("stado krów stoi", "pl"), "stado krów stoi");
  assert.equal(tie("trzy serwerów jest", "pl"), "trzy serwerów jest");
  assert.equal(tie("app-3 i", "pl"), "app-3 i");
  assert.equal(tie("krok 2 a", "pl"), "krok 2 a");
});

test("tie joins one-letter words only in Polish", () => {
  assert.equal(tie("a cat in a box", "en"), "a cat in a box");
});

test("tie joins a number to its unit of time in each language", () => {
  assert.equal(tie("waits 0.4 s, then 20 ms more", "en"), `waits 0.4${NB}s, then 20${NB}ms more`);
  assert.equal(tie("losowe 0–5 s", "pl"), `losowe 0–5${NB}s`);
  assert.equal(tie("tu 4 są, a 3 stoją", "pl"), `tu 4 są, a${NB}3 stoją`);
  assert.equal(tie("4 seconds", "en"), "4 seconds");
});

test("tie splits only on U+0020", () => {
  assert.equal(tie("a\tdomu", "pl"), "a\tdomu");
  assert.equal(tie(`w${NB}domu`, "pl"), `w${NB}domu`);
  assert.equal(tie("a  b", "pl"), `a${NB} b`);
});

test("runs keeps hyphen names whole with their tied words", () => {
  const parts = runs(tie("Ruch do app-3 i w app-4 teraz", "pl"));
  assert.deepEqual(parts, ["Ruch do ", "app-3", " ", `i${NB}w${NB}app-4`, " teraz"]);
  assert.deepEqual(runs("bez nazw"), ["bez nazw"]);
  assert.deepEqual(runs(`w${NB}app-3`), ["", `w${NB}app-3`, ""]);
  for (const text of ["a b-c d", "x-y", "p q r-s t u-v w"]) {
    const items = runs(text);
    assert.equal(items.length % 2, 1);
    items.forEach((item, i) => assert.equal(/\S+-\S+/.test(item), i % 2 === 1, `${text} ${i}`));
    assert.equal(items.join(""), text);
  }
});

test("cut splits after the last space", () => {
  assert.deepEqual(cut("słowo"), ["", "słowo"]);
  assert.deepEqual(cut("a b c"), ["a b ", "c"]);
  assert.deepEqual(cut(`w${NB}domu`), ["", `w${NB}domu`]);
  assert.deepEqual(cut("koniec "), ["koniec ", ""]);
});

test("the source uses escapes and no lookbehind", () => {
  const source = readFileSync(new URL("../web/tie.js", import.meta.url), "utf8");
  assert.ok(source.includes("\\u00a0"));
  assert.ok(!source.includes(NB));
  assert.ok(!/\(\?<[=!]/.test(source));
});
