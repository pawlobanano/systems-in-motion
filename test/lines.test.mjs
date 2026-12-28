import assert from "node:assert/strict";
import { test } from "node:test";
import { lines } from "../web/lines.js";

test("a line with no moment is not the held one, so the text does not scroll to it", () => {
  const row = { classList: { remove() {} }, cloneNode: () => ({ childNodes: [] }), replaceChildren() {} };
  const box = { classList: { contains: () => false }, querySelectorAll: () => [row] };
  const guides = lines({ box, ring() {} });
  guides.arm(() => ({}), [null]);
  assert.ok(!guides.row());
});
