import assert from "node:assert/strict";
import { test } from "node:test";
import { press } from "../web/press.js";

globalThis.getComputedStyle = () => ({ scale: "0.96" });

function page() {
  const heard = {};
  press({ addEventListener: (type, handler) => (heard[type] = handler) });
  const fire = (type, node, fields) => heard[type]({ isPrimary: true, button: 0, clientX: 100, clientY: 100, target: { closest: () => node }, ...fields });
  return { fire };
}

function control() {
  const names = new Set();
  const runs = [];
  return {
    names,
    runs,
    classList: { add: (name) => names.add(name), remove: (name) => names.delete(name) },
    animate(frames, options) {
      const run = { frames, options, cancelled: false, cancel: () => (run.cancelled = true) };
      runs.push(run);
      return run;
    },
  };
}

test("a control is pressed at the touch and goes back after the lift", () => {
  const { fire } = page();
  const node = control();
  fire("pointerdown", node);
  assert.ok(node.names.has("pressed"));
  fire("pointerup", node);
  assert.deepEqual(node.runs[0].frames, [{ "--press": 1, scale: "0.96" }, { "--press": 0, scale: "1" }]);
  node.runs[0].onfinish();
  assert.equal(node.names.has("pressed"), false);
});

test("a new press stops the way back", () => {
  const { fire } = page();
  const node = control();
  fire("pointerdown", node);
  fire("pointerup", node);
  fire("pointerdown", node);
  assert.ok(node.runs[0].cancelled);
  assert.ok(node.names.has("pressed"));
});

test("a scroll and a finger that moves away end the press once", () => {
  for (const [type, fields] of [["pointercancel", {}], ["pointermove", { clientY: 111 }]]) {
    const { fire } = page();
    const node = control();
    fire("pointerdown", node);
    fire(type, node, fields);
    fire("pointerup", node);
    assert.equal(node.runs.length, 1, type);
  }
});

test("a second finger, a right button and an empty place press nothing", () => {
  const { fire } = page();
  const node = control();
  fire("pointerdown", node, { isPrimary: false });
  fire("pointerdown", node, { button: 2 });
  fire("pointerdown", null);
  fire("pointerup", node);
  assert.equal(node.names.size + node.runs.length, 0);
});
