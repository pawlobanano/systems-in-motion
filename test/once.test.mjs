import assert from "node:assert/strict";
import { beforeEach, test } from "node:test";
import { runOf } from "../web/runs.js";
import { scenes as every } from "./choices.mjs";
import { lessons } from "./lessons.mjs";
import { box, click, find, go, key, media, melts, run } from "./page.mjs";
import { FRAME, LEFT, WIDE, at, counter, frames, having, loopOf, played, said, send, shown, spot, tap, zone } from "./hand.mjs";

const { Look } = await import("../web/look.js");

const [PAUSE, PLAY, TELL] = ["Pauza", "Wznów", "Obejrzyj jeszcze raz"];
const AGAIN = `Od nowa: ${TELL}`;
const STEP = "#/transactional-outbox/1";
const LAB = "#/circuit-breaker/lab";

let drawn = [];
const { draw } = Look.prototype;
Look.prototype.draw = function (pose) {
  drawn.push(pose?.orders.at(-1)?.age ?? 0);
  return draw.call(this, pose);
};
const open = () => document.documentElement.classes.has("drawer-open");
const spoken = () => box("voice").children.join("");
const over = "Koniec sceny. Przycisk „Obejrzyj jeszcze raz” odtworzy ją od początku";
const label = () => box("pause").ariaLabel;
const place = (length = 11.4) => played() * length;
const totals = () => box("hud").all().filter(({ id }) => /^stat-/.test(id)).map(({ textContent }) => textContent);
const near = (a, b, d = 0.02) => assert.ok(Math.abs(a - b) < d, `${a} is not ${b}`);
const plays = (hash, seconds = 30) => {
  go("#/load-balancing/1");
  go(hash);
  run(seconds);
};
const on = (t) => LEFT + loopOf("transactional-outbox", 1).track.at(t) * WIDE;
const pull = (to) => {
  const from = spot();
  const goal = on(to);
  const x = goal + 10 * Math.sign(goal - from);
  send("pointerdown", from);
  send("pointermove", x);
  run(1);
  send("pointerup", x, { after: 900 });
  run(1);
};

beforeEach(() => {
  media.calm = false;
  go("#/load-balancing/1");
  if (label() === PLAY) key(" ");
  assert.equal(label(), PAUSE);
});

test("a story stops at its end, keeps its totals, opens the tape and asks for no more frames", () => {
  plays(STEP, 10);
  assert.equal(label(), PAUSE);
  run(10);
  assert.deepEqual([label(), totals(), said()], [AGAIN, ["2", "1", "1", "1"], "serwis zamówień znów działa"]);
  near(place(), 11.4, 1e-3);
  assert.ok(open());
  let asked = 0;
  world.ask = () => asked++;
  assert.ok(frames(60).every((moving) => !moving));
  run(60);
  assert.deepEqual([asked, label(), totals()], [0, AGAIN, ["2", "1", "1", "1"]]);
  world.ask = () => {};
});

test("a scene has its own button at once: that of a new story after an end, and that of the end for a link to it", () => {
  const faces = () => [label(), box("replay").inert];
  for (const hash of ["#/load-balancing/1", "#/load-balancing/lab", "#/transactional-outbox/2", "#/transactional-outbox/lab", "#/start"]) {
    plays(STEP);
    assert.deepEqual(faces(), [AGAIN, true]);
    go(hash);
    assert.deepEqual(faces(), [PAUSE, false], hash);
  }
  go(`${STEP}?at=service-back+0.9`);
  assert.deepEqual(faces(), [AGAIN, true]);
  plays(LAB);
  find("lab", (at) => at.ariaPressed === "false" && at.title?.startsWith("Timeout 3")).click();
  assert.deepEqual(faces(), [PAUSE, false]);
  find("lab", (at) => at.id === "reset").click();
});

test("the main button, Space and R take the story back from its end and play it", () => {
  for (const act of [() => box("pause").click(), () => key(" "), () => key("r"), () => box("replay").click()]) {
    plays(STEP);
    assert.equal(label(), AGAIN);
    act();
    assert.equal(label(), PAUSE);
    const places = Array.from({ length: 84 }, () => (run(FRAME), place()));
    const start = places.findIndex((at) => at < 0.05);
    assert.ok(start > 20 && start < 60, String(start));
    assert.ok(places.slice(1, start).every((at, i) => at <= places[i]));
    assert.ok(places.at(-1) > 0.4);
    run(20);
    assert.deepEqual([label(), totals()], [AGAIN, ["2", "1", "1", "1"]]);
  }
});

test("on the way back the picture is that of second 0 from the first frame, while the handle glides and the story waits for it", () => {
  for (const [name, act] of [["end", () => key(" ")], ["middle", () => key("r")]]) {
    plays(STEP, name === "end" ? 30 : 9.2);
    const from = place();
    drawn = [];
    act();
    const places = Array.from({ length: 48 }, () => (run(FRAME), place()));
    const start = drawn.findIndex((age) => age > 0);
    assert.ok(start > 25 && start < 45, `${name} ${start}`);
    assert.ok(places[4] < from && places[4] > from / 3, `${name} ${places[4]}`);
    assert.deepEqual([label(), totals()], [PAUSE, ["0", "0", "0", "0"]]);
  }
});

test("the drawer stays until the handle is back, and a replay of a running story does not open it", () => {
  plays(STEP);
  key(" ");
  run(0.2);
  assert.deepEqual([open(), label()], [true, PAUSE]);
  run(1);
  assert.equal(open(), false);
  run(3);
  key("r");
  run(0.2);
  assert.equal(open(), false);
  run(1);
});

test("a replay and a step on the way back take the new act at once", () => {
  plays(STEP);
  key(" ");
  run(0.2);
  key("r");
  run(1);
  assert.equal(label(), PAUSE);
  assert.ok(place() < 0.8, String(place()));
  key("r");
  run(0.2);
  key("ArrowRight");
  run(FRAME);
  assert.ok(place(11.4) < 0.1);
  run(3);
  assert.deepEqual([location.hash, label(), open()], ["#/transactional-outbox/2", PAUSE, false]);
});

test("at the end the replay button hides behind the main button and gives it the focus, and it comes back after a move of the time", (t) => {
  let moves = 0;
  t.after(() => {
    delete document.activeElement;
    delete box("pause").focus;
  });
  document.activeElement = box("replay");
  box("pause").focus = () => moves++;
  plays(STEP, 10);
  assert.equal(moves, 0);
  run(10);
  assert.deepEqual([box("replay").inert, moves], [true, 1]);
  delete document.activeElement;
  key(",");
  run(1.5);
  assert.deepEqual([label(), box("replay").inert], [PLAY, false]);
  for (let i = 0; i < 2; i++) key("."), run(1.5);
  assert.deepEqual([label(), box("replay").inert], [AGAIN, true]);
  key(" ");
  run(FRAME);
  assert.equal(box("replay").inert, false);
});

test("the end says one time that the scene is over and how to play it again, and so does the key to the end", () => {
  plays(STEP, 12);
  assert.notEqual(spoken(), over);
  run(8);
  assert.equal(spoken(), over);
  box("voice").children = [];
  run(5);
  key(".");
  run(1);
  assert.equal(spoken(), "");
  key(",");
  run(1.5);
  assert.equal(spoken(), "wiadomość 2 przepada");
  for (const words of ["serwis zamówień znów działa", over]) {
    key(".");
    run(1.5);
    assert.equal(spoken(), words);
  }
});

test("at their stop the opening and the last page offer one more play, a press tells them again, and nothing says that the scene is over", () => {
  for (const [hash, stop] of [["#/start", 8.4], ["#/end", 10.9]]) {
    plays(hash, 1);
    assert.equal(label(), PAUSE);
    box("voice").children = [];
    run(9);
    assert.equal(label(), TELL, hash);
    near(place(), stop, 0.6);
    key(" ");
    run(0.1);
    assert.equal(label(), PAUSE);
    assert.ok(place() < 5.5, String(place()));
    run(12);
    assert.deepEqual([label(), spoken()], [TELL, ""]);
  }
});

test("the sleep sign stands over a scene that runs and never over one that stands", () => {
  const sign = () => document.body.all().find(({ classes }) => classes.has("sleep")).all().map(({ textContent }) => textContent).join("");
  const { now } = performance;
  const waits = globalThis.setTimeout;
  const sleeps = () => {
    let check;
    globalThis.setTimeout = (act, wait) => (wait > 1e5 && (check = act), 0);
    dispatchEvent({ type: "keydown", key: "Shift", target: box("stage") });
    const at = now.call(performance);
    performance.now = () => at + 4 * 60 * 1000;
    dispatchEvent({ type: "focus" });
    const shown = sign();
    performance.now = now;
    globalThis.setTimeout = waits;
    dispatchEvent({ type: "keydown", key: "Shift", target: box("stage") });
    return shown;
  };
  plays("#/load-balancing/1", 2);
  assert.match(sleeps(), /Scena śpi/);
  assert.equal(sign(), "");
  plays(STEP);
  assert.equal(sleeps(), "");
  key(",");
  run(1.5);
  assert.equal(sleeps(), "");
});

test("a hand that takes the tape on the way back has the time from the first frame, and the scene stands there", () => {
  for (const wait of [0.05, 0.2, 0.4]) {
    plays(STEP);
    key(" ");
    run(wait);
    send("pointerdown", on(8));
    run(FRAME);
    near(at() * WIDE + LEFT, on(8), 1e-2);
    assert.deepEqual([label(), zone.dataset.held, open()], [PLAY, "touch", true], String(wait));
    run(0.4);
    near(place(), 8, 0.05);
    send("pointermove", on(5) - 10);
    run(0.4);
    near(place(), 5, 0.05);
    send("pointerup", on(5) - 10, { after: 900 });
    run(2);
    near(place(), 5, 0.05);
    assert.deepEqual([label(), zone.dataset.held, open()], [PLAY, undefined, true], String(wait));
    key(" ");
    run(1);
    assert.equal(label(), PAUSE);
    near(place(), 5.8, 0.05);
  }
});

test("a quick tap on the way back goes to the picture of its event, as each other tap on the tape", () => {
  plays(STEP);
  key(" ");
  run(0.2);
  tap(on(8));
  run(2);
  const early = place();
  tap(on(3));
  run(2);
  tap(on(8));
  run(2);
  near(early, place(), 1e-6);
  assert.deepEqual([label(), open()], [PLAY, true]);
});

test("one more play melts one picture in 0.5 s, and a hand, a step and a new scene take it away sooner", () => {
  const acts = { hand: () => send("pointerdown", on(8)), "hand in a pause": () => (key(" "), send("pointerdown", on(8))), event: () => key(","), step: () => key("ArrowRight"), replay: () => key("r") };
  for (const [name, act] of Object.entries(acts)) {
    plays(STEP);
    melts.length = 0;
    key(" ");
    assert.deepEqual(melts.map(({ lasts }) => lasts), [500], name);
    run(0.2);
    assert.equal(melts[0].rate, 1, name);
    act();
    near(melts[0].rate, 300 / 120, 0.2);
    assert.equal(melts.length, name === "replay" ? 2 : 1, name);
    send("pointerup", on(8));
    if (label() === PLAY) key(" ");
    run(1);
  }
  plays("#/start", 10);
  melts.length = 0;
  key(" ");
  run(FRAME);
  assert.deepEqual(melts.map(({ lasts }) => lasts), [500]);
});

test("the link hides on the way back, and a step over the events brings it back at once", () => {
  plays(STEP);
  key(" ");
  run(0.1);
  assert.ok(counter.classes.has("busy"));
  key(",");
  run(FRAME);
  assert.equal(counter.classes.has("busy"), false);
});

test("a second press on the way back pauses the story at its start", () => {
  plays(STEP);
  key(" ");
  run(0.2);
  key(" ");
  run(2);
  assert.equal(label(), PLAY);
  near(place(), 0, 1e-3);
});

test("a pull past the end does not lose the press for one more play", () => {
  plays(STEP);
  send("pointerdown", LEFT + WIDE);
  send("pointermove", LEFT + WIDE + 120);
  run(0.2);
  send("pointerup", LEFT + WIDE + 120);
  key(" ");
  run(2);
  assert.equal(label(), PAUSE);
  assert.ok(place() < 1.2);
});

test("with reduced motion play runs one time from the start, and one more play is a cut", () => {
  media.calm = true;
  plays(STEP, 1);
  assert.equal(label(), PLAY);
  key(" ");
  run(20);
  assert.equal(label(), AGAIN);
  key(" ");
  run(FRAME);
  near(place(), 0, 1e-3);
  run(1);
  assert.equal(label(), PAUSE);
  near(place(), 0.8, 0.05);
});

test("after an end the next step and a choice in a lab play by themselves, and after a pause of the reader they do not", () => {
  const other = () => find("lab", (at) => at.ariaPressed === "false" && at.title?.startsWith("Timeout 3")).click();
  for (const [hash, act] of [["#/circuit-breaker/1", () => key("ArrowRight")], [LAB, other]]) {
    plays(hash);
    assert.equal(label(), AGAIN);
    act();
    run(3);
    assert.equal(label(), PAUSE);
    assert.ok(place(20) > 0.5 && place(20) < 3, String(place(20)));
    key(" ");
    run(0.5);
    act();
    const old = (run(0.5), place());
    run(2);
    assert.deepEqual([label(), place()], [PLAY, old]);
    key(" ");
    if (hash === LAB) find("lab", (at) => at.id === "reset").click();
  }
});

test("a new story after an end shows its start in the drawer while the drawer closes", () => {
  plays(STEP);
  assert.deepEqual([shown(), at()], ["8/8", 1]);
  go("#/transactional-outbox/4");
  run(FRAME);
  assert.deepEqual([open(), shown(), said(), at(), having("now")], [false, "1/17", "początek", 0, [1]]);
});

test("a pull back from the end gives a pause that goes on from its place, and a pull to the end gives one more play", () => {
  plays(STEP);
  pull(8.6);
  assert.equal(label(), PLAY);
  near(place(), 8.6);
  pull(11.4);
  assert.equal(label(), AGAIN);
  pull(8.6);
  key(" ");
  run(1);
  assert.equal(label(), PAUSE);
  near(place(), 9.4, 0.05);
});

test("the key back goes from the end to the picture of the last event, and the key forward goes from there to the end", () => {
  plays("#/guard/1");
  const last = said();
  key(",");
  run(1.5);
  assert.deepEqual([label(), said()], [PLAY, last]);
  assert.ok(place(13.6) < 9);
  key(".");
  run(1.5);
  assert.equal(label(), AGAIN);
  near(place(13.6), 13.6, 1e-3);
});

let url = "";
Object.defineProperty(navigator, "clipboard", { value: { writeText: async (text) => (url = text) }, configurable: true });
const link = () => (find("drawer", ({ classes }) => classes.has("copy")).children[0].click(), new URL(url).hash);

test("in a glide the link copies the moment that the name shows", () => {
  plays(STEP, 5);
  key(" ");
  run(FRAME);
  const ways = { key: () => key("."), button: () => box("drawer").children[0].click(), tap: () => tap(on(8)) };
  for (const [name, act] of Object.entries(ways)) {
    act();
    run(0.05);
    const [words, hash] = [said(), link()];
    run(2);
    assert.deepEqual([said(), link()], [words, hash], name);
  }
});

test("a link that is made at the end opens at the end", () => {
  plays(STEP);
  const hash = link();
  assert.ok(hash.startsWith(`${STEP}?at=service-back+0.9`), hash);
  go("#/load-balancing/1");
  go(hash);
  run(0.1);
  assert.deepEqual([label(), document.documentElement.classes.has("arrived")], [AGAIN, true]);
  near(place(), 11.4, 1e-3);
});

const circle = () => box("stage").all().find(({ classes }) => classes.has("encore")).classes.has("on");
const second = (t) => {
  const { setTimeout, clearTimeout } = globalThis;
  t.after(() => Object.assign(globalThis, { setTimeout, clearTimeout }));
  const waits = new Map();
  let last = 0;
  globalThis.setTimeout = (act, wait) => (waits.set(++last, { act, wait }), last);
  globalThis.clearTimeout = (id) => waits.delete(id);
  return () => {
    const due = [...waits].filter(([, { wait }]) => wait === 1000);
    for (const [id, { act }] of due) waits.delete(id), act();
    return circle();
  };
};

test("the circle comes a second after each play to the end, and an act of the reader takes it away", (t) => {
  const passes = second(t);
  const acts = { ...Object.fromEntries([" ", "r", ",", "Escape", "ArrowRight", "/"].map((name) => [name, () => key(name)])), button: () => box("pause").click(), scene: () => click(null) };
  for (const [name, act] of Object.entries(acts)) {
    plays(STEP);
    assert.deepEqual([label(), circle(), passes()], [AGAIN, false, true], name);
    act();
    assert.equal(circle(), false, name);
  }
});

test("another language changes the words of the circle, and the circle stays", (t) => {
  const passes = second(t);
  const words = () => box("stage").all().find(({ classes }) => classes.has("encore")).all().map(({ textContent }) => textContent).join("");
  const other = () => box("front").querySelector("header").all().find(({ classes }) => classes.has("front-lang")).click();
  t.after(other);
  plays(STEP);
  assert.deepEqual([passes(), words()], [true, TELL]);
  other();
  assert.deepEqual([circle(), words()], [true, "Play again"]);
});

test("the circle takes its place again after a new window size and in the large scene, and a comparison takes it away", (t) => {
  const passes = second(t);
  plays(LAB);
  assert.ok(passes());
  const { style } = box("stage").all().find(({ classes }) => classes.has("encore"));
  const { setProperty } = style;
  t.after(() => (style.setProperty = setProperty));
  let places = 0;
  style.setProperty = (name) => name === "--x" && places++;
  for (const act of [() => dispatchEvent({ type: "resize" }), () => key("f"), () => key("f")]) {
    places = 0;
    act();
    assert.deepEqual([places, circle()], [1, true]);
  }
  key("c");
  assert.equal(circle(), false);
  key("c");
});

test("the wide button takes its width again after a new window size and in the large scene, and only at the end", (t) => {
  const { style } = document.documentElement;
  const { setProperty } = style;
  t.after(() => (style.setProperty = setProperty));
  let widths = 0;
  style.setProperty = (name) => name === "--reach" && widths++;
  const counts = (act) => {
    widths = 0;
    act();
    return widths;
  };
  const acts = [() => dispatchEvent({ type: "resize" }), () => key("f"), () => key("f")];
  plays(STEP);
  assert.deepEqual(acts.map(counts), [1, 1, 1]);
  key(" ");
  run(1);
  assert.deepEqual(acts.map(counts), [0, 0, 0]);
});

test("no circle comes after a pull or a step to the end, or for a link that opens there", (t) => {
  const passes = second(t);
  const step = (name) => (key(name), run(1.5));
  const ways = {
    "a pull in a pause": () => (plays(STEP), step(","), pull(11.4)),
    "a step": () => (plays(STEP), step(","), step("."), step(".")),
  };
  for (const [name, act] of Object.entries(ways)) {
    act();
    assert.deepEqual([label(), passes()], [AGAIN, false], name);
  }
  go("#/load-balancing/1");
  go(`${STEP}?at=service-back+0.9`);
  run(1);
  assert.deepEqual([label(), passes()], [AGAIN, false]);
});

test("no circle comes on the opening and on the last page", (t) => {
  const passes = second(t);
  for (const hash of ["#/start", "#/end"]) {
    plays(hash, 12);
    assert.deepEqual([label(), passes()], [TELL, false], hash);
  }
});

test("a play from the middle to the end brings the circle after a tap took the last one away", (t) => {
  const passes = second(t);
  plays(STEP);
  assert.ok(passes());
  click(null);
  assert.deepEqual([label(), circle(), passes()], [AGAIN, false, false]);
  key(",");
  run(1.5);
  key(" ");
  run(10);
  assert.deepEqual([label(), passes()], [AGAIN, true]);
});

const phone = (t, height) => {
  const { dataset } = document.documentElement;
  const set = (next) => {
    while (dataset.sheet !== next) box("grip").click();
    run(FRAME);
  };
  box("frame").getBoundingClientRect = () => ({ left: 8, top: 112, right: 404, bottom: 549, width: 396, height: 437 });
  t.after(() => {
    set("peek");
    delete box("frame").getBoundingClientRect;
  });
  set(height);
  return set;
};

test("over a raised panel a story that ends alone keeps the drawer closed, and the panel opens it on its way down", (t) => {
  const set = phone(t, "half");
  plays(STEP);
  assert.deepEqual([label(), open()], [AGAIN, false]);
  set("peek");
  assert.equal(open(), true);
  set("half");
  assert.equal(open(), false);
  key(" ");
  run(0.2);
  assert.equal(open(), false);
  run(20);
  assert.deepEqual([label(), open()], [AGAIN, false]);
  key(",");
  run(1.5);
  assert.deepEqual([label(), open()], [PLAY, true]);
});

test("over a raised panel an act of the reader that leads to the end keeps the drawer open, in the hand and after it", (t) => {
  phone(t, "half");
  plays(STEP, 5);
  key(" ");
  run(0.1);
  send("pointerdown", spot());
  send("pointermove", LEFT + WIDE + 40);
  run(0.5);
  assert.deepEqual([label(), zone.dataset.held, open()], [AGAIN, "touch", true]);
  send("pointerup", LEFT + WIDE + 40, { after: 900 });
  run(1);
  assert.deepEqual([label(), open()], [AGAIN, true]);
  key(",");
  run(1.5);
  for (let i = 0; i < 2; i++) box("drawer").children[2].click(), run(1.5);
  assert.deepEqual([label(), open()], [AGAIN, true]);
  key(",");
  run(1.5);
  for (let i = 0; i < 2; i++) key("."), run(1.5);
  assert.deepEqual([label(), open()], [AGAIN, true]);
  go("#/load-balancing/1");
  go(`${STEP}?at=service-back+0.9`);
  run(1);
  assert.deepEqual([label(), open()], [AGAIN, true]);
});

test("the opening and the last page keep their tape over a raised panel, and a play from the end tells the story again", (t) => {
  phone(t, "half");
  for (const hash of ["#/start", "#/end"]) {
    plays(hash, 12);
    assert.deepEqual([label(), open()], [TELL, true], hash);
    send("pointerdown", spot());
    send("pointermove", LEFT + WIDE + 40);
    run(0.5);
    assert.deepEqual([at(), open()], [1, true], hash);
    send("pointerup", LEFT + WIDE + 40, { after: 900 });
    run(1);
    assert.deepEqual([at(), open(), label()], [1, true, TELL], hash);
    key(" ");
    run(0.5);
    assert.equal(label(), PAUSE, hash);
    assert.ok(place() < 6.5, `${hash} ${place()}`);
  }
});

test("load balancing never ends, and its replay starts it again", () => {
  const served = () => Number(find("hud", (at) => at.id === "stat-served").textContent);
  plays("#/load-balancing/2", 90);
  const before = served();
  assert.ok(before > 100);
  assert.equal(label(), PAUSE);
  key("r");
  run(3);
  assert.ok(served() < before / 2);
  assert.equal(label(), PAUSE);
});

const HANGS = { "guard database lease": ["bay", "stand"], "guard database hangs": ["bay"] };
const RESTS = ["buyer", "rail", "aside"];
const stories = lessons.filter(({ id }) => id !== "load-balancing").flatMap(({ id, steps, lab }) => [...steps.map(({ scene }, i) => [`${id} ${i + 1}`, scene]), ...Object.entries(every(lab)).map(([name, scene]) => [`${id} ${name}`, scene])]);

function last(scene) {
  const [Run] = runOf(scene);
  let pose;
  const story = new Run(scene, { ready: () => true, paused: () => false, state() {}, pose: (next) => (pose = next) });
  return [story.length - 0.01, story.length].map((t) => {
    story.seek(t);
    story.tick(0);
    return structuredClone({ pose, totals: story.totals(), cards: scene.entities.map(({ id }) => story.read(id)) });
  });
}

const legs = ({ things, orders, dots = [] }) => [...(things ?? orders.flatMap(({ message, ack }) => [message, ack && { leg: "ack" }].filter(Boolean))), ...dots].map(({ leg }) => leg);
const isClock = (value) => typeof value === "string" && /^\d+ s$/.test(value);

function same(before, now, path) {
  if (typeof now === "number" && Number.isFinite(now)) return near(now, before, 0.05);
  if (isClock(now) && isClock(before)) return near(parseInt(now), parseInt(before), 1.5);
  if (!now || typeof now !== "object") return assert.equal(now, before, path);
  assert.deepEqual(Object.keys(now), Object.keys(before), path);
  for (const key of Object.keys(now)) same(before[key], now[key], `${path}.${key}`);
}

test("at the end of each story nothing moves, but for the queries that hang in two settings, and each fact is that of the moment before", () => {
  assert.equal(stories.length, 66);
  for (const [name, scene] of stories) {
    const [before, now] = last(scene);
    assert.deepEqual([...new Set(legs(now.pose))].filter((leg) => !RESTS.includes(leg)).sort(), HANGS[name] ?? [], name);
    same(before, now, name);
  }
});
