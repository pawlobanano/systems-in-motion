import assert from "node:assert/strict";
import { test } from "node:test";
import { again } from "../web/again.js";

function page(t) {
  t.mock.timers.enable({ apis: ["setTimeout"] });
  const added = [];
  const listen = (node) => ({ addEventListener: (type, handler, capture = false) => added.push({ node, type, handler, capture }) });
  const steps = [];
  const button = { closest: () => button, click: () => fire("click", { isTrusted: false, timeStamp: 0 }) };
  globalThis.window = listen("window");
  globalThis.addEventListener = window.addEventListener;
  const fire = (type, fields) => {
    const event = { pointerId: 1, pointerType: "touch", isPrimary: true, isTrusted: true, clientX: 100, clientY: 600, target: button, stopped: false, ...fields };
    event.stopPropagation = () => (event.stopped = true);
    event.preventDefault = () => {};
    const run = (node, capture) => added.filter((entry) => entry.node === node && entry.type === type && entry.capture === capture).forEach((entry) => entry.handler(event));
    run("window", true);
    if (event.stopped) return;
    run("dock", false);
    if (type === "click") steps.push(event.isTrusted ? "browser" : "again");
  };
  again(listen("dock"));
  const press = (at, { click = true, ...fields } = {}) => {
    fire("pointerdown", { timeStamp: at, ...fields });
    fire("pointerup", { timeStamp: at + 40, ...fields });
    if (click) fire("click", { timeStamp: at + 41, ...fields });
  };
  return { steps, press, fire };
}

test("one tap is one click of the browser", (t) => {
  const { steps, press } = page(t);
  press(1000);
  assert.deepEqual(steps, ["browser"]);
});

test("a quick second tap clicks once, with and without a click of the browser", (t) => {
  for (const click of [true, false]) {
    const { steps, press } = page(t);
    press(1000);
    press(1150, { click });
    assert.deepEqual(steps, ["browser", "again"], `${click}`);
    t.mock.timers.reset();
  }
});

test("a slow second tap and a mouse stay with the browser", (t) => {
  const { steps, press } = page(t);
  press(1000);
  press(1500);
  press(2000, { pointerType: "mouse" });
  press(2100, { pointerType: "mouse" });
  assert.deepEqual(steps, ["browser", "browser", "browser", "browser"]);
});

test("a key after a quick second tap still clicks", (t) => {
  const { steps, press, fire } = page(t);
  press(1000);
  press(1150, { click: false });
  fire("keydown", { timeStamp: 1300 });
  fire("click", { timeStamp: 1301 });
  assert.deepEqual(steps, ["browser", "again", "browser"]);
});
