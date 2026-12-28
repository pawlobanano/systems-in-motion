import assert from "node:assert/strict";
import { test } from "node:test";
import { link } from "../web/dom.js";

test("only the first click of a double click opens a link", () => {
  globalThis.document = { createElement: () => ({ append: () => {} }) };
  const { onclick } = link("https://example.com", "text");
  const prevented = (detail) => {
    let stopped = false;
    const result = onclick({ detail, preventDefault: () => (stopped = true) });
    return stopped || result === false;
  };
  assert.deepEqual([0, 1, 2, 3].map(prevented), [false, false, true, true]);
});
