import assert from "node:assert/strict";
import { mock, test } from "node:test";

const lifts = [];
const lift = (event) => lifts.forEach((act) => act(event));
globalThis.addEventListener = (type, act) => type === "pointerup" && lifts.push(act);
const { presses } = await import("../web/presses.js");

function stand({ front = false, shape = null, hushed = false, frame = null } = {}) {
  const heard = {};
  const done = [];
  const cards = { touching: ({ pointerType }) => pointerType !== "mouse", press: () => done.push("press"), at: () => shape, open: () => done.push("open"), pinned: { clear: () => {} } };
  presses({ addEventListener: (type, act) => (heard[type] ??= []).push(act) }, { cards, space: { frame: () => frame, hidden: () => false }, face: { on: front }, hushed: () => hushed, home: () => done.push("home"), escape: () => {}, menu: () => done.push("menu") });
  const send = (type, event) => heard[type].forEach((act) => act({ pointerType: "mouse", button: 0, clientX: 0, clientY: 0, preventDefault: () => {}, ...event }));
  return { done, send };
}

test("a mouse press that stays in its place acts on the shape, and a turn of the camera does not", () => {
  const { done, send } = stand();
  send("pointerdown");
  send("pointerup", { clientX: 4 });
  send("pointerdown");
  send("pointerup", { clientX: 6 });
  send("pointerdown");
  send("pointerup", { button: 2 });
  assert.deepEqual(done, ["press"]);
});

test("a press that a thing in front hands to the scene opens nothing behind it, with a mouse and with a pen", () => {
  const { done, send } = stand({ shape: "broker", frame: {} });
  const pen = { pointerType: "pen", pointerId: 1, isPrimary: true, timeStamp: 0 };
  for (const isTrusted of [false, true]) {
    send("pointerdown", { isTrusted });
    send("pointerup");
    send("pointerdown", { ...pen, isTrusted });
    lift({ ...pen, clientX: 0, clientY: 0, timeStamp: 40 });
    assert.deepEqual(done.splice(0), isTrusted ? ["press", "open"] : []);
  }
});

test("a finger that rests beside a pen on a ring opens no menu, and a finger alone does", () => {
  mock.timers.enable({ apis: ["setTimeout"] });
  for (const beside of [true, false]) {
    const { done, send } = stand({ shape: "broker", frame: {} });
    const pen = { pointerType: "pen", pointerId: 1, isPrimary: true, timeStamp: 0 };
    const finger = { pointerType: "touch", pointerId: 2, isPrimary: true, timeStamp: 40, clientX: 200 };
    if (beside) send("pointerdown", { ...pen, isTrusted: false });
    send("pointerdown", { ...finger, isTrusted: true });
    mock.timers.tick(600);
    lift({ ...finger, clientY: 0, timeStamp: 700 });
    lift({ ...pen, clientX: 0, clientY: 0, timeStamp: 800 });
    assert.deepEqual(done, beside ? [] : ["menu"]);
  }
  mock.timers.reset();
});

test("the opening takes no press on a shape", () => {
  const { done, send } = stand({ front: true });
  send("pointerdown");
  send("pointerup");
  assert.deepEqual(done, []);
});

test("a double press on the empty floor resets the view, and on a shape it does not", () => {
  for (const [shape, seen] of [[null, ["home"]], ["broker", []]]) {
    const { done, send } = stand({ shape });
    send("pointerdown");
    send("dblclick");
    assert.deepEqual(done, seen);
  }
});

test("the press that takes the circle of the end away does nothing else, with a mouse and with a finger", () => {
  for (const hushed of [false, true]) {
    const { done, send } = stand({ shape: "broker", frame: {}, hushed });
    send("pointerdown");
    send("pointerup");
    const finger = { pointerType: "touch", pointerId: 1, isPrimary: true, timeStamp: 0 };
    send("pointerdown", finger);
    lift({ ...finger, clientX: 0, clientY: 0, timeStamp: 40 });
    assert.deepEqual(done, hushed ? [] : ["press", "open"]);
  }
});
