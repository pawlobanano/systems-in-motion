import assert from "node:assert/strict";
import { test } from "node:test";
import { box, find, go, key, run } from "./page.mjs";
import { FRAME, LEFT, WIDE, clock, counter, film, having, loopOf, name, now, parts, pause, said, send, shown, tap, time } from "./hand.mjs";

const STEPS = [1, 2, 3, 4, 5, "lab"];
const styles = {};
counter.style.setProperty = (key, value) => (styles[key] = value);
const together = () => {
  const ends = box("pause").ariaLabel === "Od nowa: Obejrzyj jeszcze raz";
  assert.deepEqual(having("now"), ends ? [] : [now()]);
  assert.deepEqual(having("past"), Array.from({ length: ends ? parts().length : now() - 1 }, (_, i) => i + 1));
};
const right = (step) => {
  const { events } = loopOf("transactional-outbox", step);
  together();
  assert.equal(shown(), `${events.filter(({ t }) => t <= time() + 1e-3).length}/${events.length}`);
};
const step = (sign) => {
  key(sign);
  run(1.5);
};

test("the buttons go over each event of the counter and stop at the first and the last one", () => {
  for (const lesson of STEPS) {
    pause(lesson);
    step(",");
    const all = parts().length;
    const seen = [shown(), ...Array.from({ length: all }, () => (step("."), shown()))];
    assert.deepEqual(seen, [...Array.from({ length: all }, (_, i) => `${i + 1}/${all}`), `${all}/${all}`]);
    together();
  }
});

test("the counter and the parts follow a tap, a pull and two fingers", () => {
  pause(4, 4);
  right(4);
  for (const part of [0.8, 0.2]) {
    const old = shown();
    tap(LEFT + part * WIDE);
    run(1.5);
    right(4);
    assert.notEqual(shown(), old);
  }
  send("pointerdown", LEFT + 20);
  for (let x = 40; x <= WIDE; x += 6) {
    send("pointermove", LEFT + x);
    run(FRAME);
    right(4);
  }
  send("pointerup", LEFT + WIDE, { after: 900 });
  run(1);
  const old = now();
  for (let i = 0; i < 60; i++) {
    box("drawer").send("wheel", { deltaMode: 0, deltaX: 5, deltaY: 0, wheelDeltaX: -15, momentum: false, timeStamp: (clock.t += 16) });
    run(FRAME);
    together();
  }
  run(1);
  right(4);
  assert.ok(now() < old);
});

test("in a fast move the number and the part belong to the name in sight", () => {
  pause(4);
  step(",");
  const names = new Map(Array.from({ length: 17 }, () => [shown(), said(), step(".")].slice(0, 2)));
  pause(4);
  const seen = film(1.5, () => {
    box("drawer").send("wheel", { deltaMode: 0, deltaX: -40, deltaY: 0, wheelDeltaX: 120.5, momentum: false, timeStamp: (clock.t += 16) });
    together();
    assert.equal(said(), names.get(shown()));
    return now();
  });
  assert.ok(new Set(seen).size > 3);
  run(1);
  right(4);
});

test("the place for the number has the width of the longest one, so the name beside it stands", () => {
  for (const [lesson, digits] of [[1, 1], [4, 2]]) {
    pause(lesson);
    const widths = Array.from({ length: parts().length }, () => (step("."), styles["--digits"]));
    assert.deepEqual([...new Set(widths)], [digits]);
    assert.equal(String(parts().length).length, digits);
  }
});

test("a name that does not fit leaves out its shape", (t) => {
  const { createRange } = document;
  t.after(() => {
    delete name.getBoundingClientRect;
    document.createRange = createRange;
  });
  go("#/thundering-herd/2");
  run(3);
  box("pause").click();
  run(FRAME);
  step(",");
  step(".");
  const whole = said();
  assert.match(whole, /: /);
  name.getBoundingClientRect = () => ({ width: 267.98 });
  document.createRange = () => ({ selectNodeContents() {}, getBoundingClientRect: () => ({ width: 268.3 }) });
  step(".");
  step(",");
  assert.equal(said(), whole.slice(whole.indexOf(": ") + 2));
});

test("the counter stands with the name while the story runs, and a new drawing keeps both", () => {
  pause(4, 5);
  const old = [name.textContent, shown(), having("now")];
  go(location.hash);
  run(FRAME);
  assert.deepEqual([name.textContent, shown(), having("now")], old);
  box("pause").click();
  run(3);
  assert.deepEqual([name.textContent, shown(), having("now")], old);
  box("pause").click();
  run(FRAME);
  right(4);
  assert.notDeepEqual(having("now"), old[2]);
});

test("the link after the name has its words for a drawer with room", () => {
  const [button] = find("drawer", ({ classes }) => classes.has("copy")).children;
  assert.equal(button.all().find(({ classes }) => classes.has("link-words")).children.join(""), "Link do chwili");
});
