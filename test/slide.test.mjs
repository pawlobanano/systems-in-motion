import assert from "node:assert/strict";
import { test } from "node:test";
import { slide, valueAt } from "../web/slide.js";

const BOX = { left: 50, width: 256 };

function input(value = "6") {
  const added = [];
  const node = {
    min: "1",
    max: "16",
    value,
    changes: [],
    getBoundingClientRect: () => BOX,
    addEventListener: (type, handler) => added.push({ type, handler }),
    dispatchEvent: () => {
      node.changes.push(node.value);
      node.fire("input", { isTrusted: false });
    },
    fire(type, fields) {
      for (const entry of added) if (entry.type === type) entry.handler({ pointerType: "touch", clientX: 0, clientY: 0, ...fields });
    },
  };
  slide(node);
  return node;
}

test("valueAt: the thumb centre gives the value, and the ends hold it", () => {
  assert.equal(valueAt(58, BOX, 1, 16), 1);
  assert.equal(valueAt(298, BOX, 1, 16), 16);
  assert.equal(valueAt(138, BOX, 1, 16), 6);
  assert.equal(valueAt(0, BOX, 1, 16), 1);
  assert.equal(valueAt(900, BOX, 1, 16), 16);
});

test("a tap on the track sets the value at the release", () => {
  const node = input();
  node.fire("pointerdown", { clientX: 298, clientY: 20 });
  assert.equal(node.value, "6");
  node.fire("pointerup", { clientX: 298, clientY: 20 });
  assert.deepEqual(node.changes, ["16"]);
});

test("a sideways drag from the track follows the finger from the slop on", () => {
  const node = input();
  node.fire("pointerdown", { clientX: 200, clientY: 20 });
  node.fire("pointermove", { clientX: 205, clientY: 20 });
  assert.deepEqual(node.changes, []);
  node.fire("pointermove", { clientX: 218, clientY: 22 });
  node.fire("pointermove", { clientX: 234, clientY: 40 });
  assert.deepEqual(node.changes, ["11", "12"]);
});

test("a vertical drag and a cancelled press leave the value", () => {
  const node = input();
  node.fire("pointerdown", { clientX: 200, clientY: 20 });
  node.fire("pointermove", { clientX: 204, clientY: 60 });
  node.fire("pointermove", { clientX: 260, clientY: 60 });
  node.fire("pointerup", { clientX: 260, clientY: 60 });
  node.fire("pointerdown", { clientX: 200, clientY: 20 });
  node.fire("pointercancel");
  node.fire("pointerup", { clientX: 200, clientY: 20 });
  assert.deepEqual(node.changes, []);
});

test("a mouse and a drag that the browser follows itself are left alone", () => {
  const node = input();
  node.fire("pointerdown", { pointerType: "mouse", clientX: 200 });
  node.fire("pointermove", { pointerType: "mouse", clientX: 260 });
  node.fire("pointerup", { pointerType: "mouse", clientX: 260 });
  node.fire("pointerdown", { clientX: 138 });
  node.fire("input", { isTrusted: true });
  node.fire("pointermove", { clientX: 260 });
  node.fire("pointerup", { clientX: 260 });
  assert.deepEqual(node.changes, []);
});
