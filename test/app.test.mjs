import assert from "node:assert/strict";
import { beforeEach, test } from "node:test";
import circuitBreaker from "../web/lessons/circuit-breaker.js";
import guard from "../web/lessons/guard.js";
import loadBalancing from "../web/lessons/load-balancing.js";
import thunderingHerd from "../web/lessons/thundering-herd.js";
import transactionalOutbox from "../web/lessons/transactional-outbox.js";
import { MONTHS, UI } from "../web/words.js";
import { box, click, find, go, key, media, run } from "./page.mjs";

const { about } = await import("../web/live.js");
const { Diorama } = await import("../web/diorama.js");

const [tests, ...settings] = transactionalOutbox.lab.controls;
const moment = settings.find(({ id }) => id === "crash");
const LAB = "#/transactional-outbox/lab";
const AFTER = {
  service: { commit: [1, 0, 1, 0], send: [1, 1, 0, 0], outbox: [1, 1, 0, 0] },
  relay: { now: [2, 1, 0, 1], waits: [2, 2, 0, 0] },
  warehouse: { none: [1, 2, 1, 0], parcel: [1, 2, 1, 0], number: [1, 0, 0, 1], both: [1, 1, 0, 0] },
};
const pressed = (title) => find("lab", (at) => at.title === title.pl);
const press = ({ options }, chosen) => pressed(options.find(({ id }) => id === chosen).title).click();
const choose = (chosen, setting) => {
  press(tests, chosen);
  if (setting) press(settings.find(({ id }) => id === chosen), setting);
};
const words = (at) => [at.textContent, ...at.children.map((child) => child.textContent ?? child)].join("").replaceAll("\u00a0", " ").replaceAll("\u2060", "");
const lead = () => words(find("caption", (at) => at.classes.has("lead")));
const title = (chosen, setting) => settings.find(({ id }) => id === chosen).options.find(({ id }) => id === setting).title.pl;
const totals = () => ["orders", "parcels", "doubled", "missing", "stray"].map((name) => box("hud").all().find((at) => at.id === `stat-${name}`)).filter(Boolean).map((at) => Number(at.textContent));
const reset = () => find("lab", (at) => at.id === "reset");
const still = () => box("caption").classes.has("still");

beforeEach(() => {
  media.calm = false;
  if (box("pause").ariaLabel === "Wznów") key(" ");
  go("#/transactional-outbox/3");
  go(LAB);
  reset().click();
});

test("an address of no lesson opens the list and leaves the bar", () => {
  const list = document.body.children.find((at) => at.classes?.has("outline"));
  go("#/transactional-outbox");
  assert.ok(!list.open);
  assert.equal(document.title, `${transactionalOutbox.steps[0].title.pl} · Systems in Motion`);
  go("#/transactional-outbix/2");
  assert.equal(list.open, true);
  assert.equal(location.hash, "#/transactional-outbox/1");
  go(LAB);
  assert.ok(!list.open);
});

test("in the lesson menu the update row stands still, and the link of the installation scrolls with the foot", () => {
  key("/");
  const menu = document.body.children.find((at) => at.classes?.has("outline"));
  const [pane, foot, row, link] = ["outline-pane", "outline-foot", "offer-row", "offer-link"].map((name) => menu.all().find((at) => at.classes.has(name)));
  assert.ok(row && !pane.contains(row));
  assert.ok(pane.contains(foot) && foot.contains(link));
  menu.close();
});

test("L opens the lab of the present lesson and goes back to its first step", () => {
  go("#/transactional-outbox/3");
  key("l");
  assert.equal(location.hash, LAB);
  assert.equal(document.title, "Laboratorium: Transactional outbox · Systems in Motion");
  key("ArrowLeft");
  assert.equal(location.hash, `#/transactional-outbox/${transactionalOutbox.steps.length}`);
  go(LAB);
  key("l");
  assert.equal(location.hash, "#/transactional-outbox/1");
  go("#/lab");
  assert.equal(document.title, "Laboratorium: Load balancing · Systems in Motion");
});

test("in a pause each choice shows its result, its first line and the sentence of its picture", () => {
  key(" ");
  for (const [chosen, results] of Object.entries(AFTER)) {
    for (const [setting, result] of Object.entries(results)) {
      choose(chosen, setting);
      run(1);
      assert.deepEqual([lead(), totals(), still()], [title(chosen, setting), result, true]);
    }
  }
  choose("service", "send");
  press(moment, "before");
  run(1);
  assert.deepEqual([lead(), totals(), still()], [title("service", "send"), [0, 1, 0, 1], true]);
  choose("warehouse", "both");
  key("r");
  run(2);
  assert.deepEqual([box("pause").ariaLabel, totals()], ["Pauza", [1, 0, 0, 0]]);
});

test("each choice starts its story from zero, also a press on the chosen option", () => {
  run(12);
  assert.equal(totals()[1], 2);
  choose("warehouse", "none");
  run(0);
  assert.deepEqual([totals(), still()], [[1, 0, 0, 0], false]);
  run(12);
  choose("service");
  run(0);
  assert.deepEqual(totals(), [0, 0, 0, 0]);
});

test("with reduced motion each choice opens as its own still picture", () => {
  media.calm = true;
  choose("relay", "now");
  run(1);
  assert.deepEqual([box("pause").ariaLabel, totals(), still()], ["Wznów", AFTER.relay.now, true]);
  choose("relay", "waits");
  run(1);
  assert.deepEqual([totals(), still()], [AFTER.relay.waits, true]);
});

test("a total that is a time shows a dash before it is known, and then its number and its unit", () => {
  const [tests, , hang] = thunderingHerd.lab.controls;
  const time = () => find("hud", (at) => at.id === "stat-renewed");
  const seen = () => [time().textContent, time().parentElement.classes.has("warn")];
  go("#/thundering-herd/lab");
  press(tests, "database");
  run(0);
  assert.deepEqual(seen(), ["–", false]);
  run(20);
  assert.deepEqual(seen(), ["12,8\u00a0s", true]);
  media.calm = true;
  press(hang, "one");
  run(1);
  assert.deepEqual(seen(), ["8,8\u00a0s", false]);
});

test("a replay and a choice keep a closed model note closed, and a replay draws no text", () => {
  box("model").classList.remove("open");
  const { children } = box("caption");
  key("r");
  assert.equal(box("caption").children, children);
  choose("warehouse", "both");
  assert.notEqual(box("caption").children, children);
  assert.equal(box("model").classes.has("open"), false);
});

test("a choice keeps the title and the place of the text, and a step opens at the top", () => {
  const text = box("caption").querySelector(".scroll");
  const stays = () => find("caption", (at) => at.classes.has("reveal")).classes.has("stays");
  text.scrollTop = 40;
  choose("warehouse", "both");
  assert.deepEqual([stays(), text.scrollTop], [true, 40]);
  go("#/transactional-outbox/3");
  assert.deepEqual([stays(), text.scrollTop], [false, 0]);
});

test("the sentence of the still picture stands under the first line in a lab, and in the watch list in a step", () => {
  const [, second] = find("caption", (at) => at.classes.has("scroll")).children;
  assert.ok(second.classes.has("alt"));
  go("#/transactional-outbox/3");
  assert.ok(find("caption", (at) => at.classes.has("watch")).children.some((at) => at.classes?.has("alt")));
});

test("the legend of a lab keeps the room of the keys of each test, so the bar and the camera stay in their places", () => {
  const rooms = (id) => box(id).all().filter((at) => at.classes.has("room")).map((at) => at.children.length);
  for (const { id } of tests.options) {
    choose(id);
    assert.deepEqual(["legend", "brief"].map((id) => Math.max(...rooms(id))), [5, 5]);
  }
  go("#/transactional-outbox/3");
  assert.deepEqual(["legend", "brief"].map(rooms), [[], []]);
  assert.equal(find("legend", (at) => at.classes.has("widest")).children.length, 10);
});

test("a choice and a replay leave the camera in its place", () => {
  const frames = (act) => {
    const before = world.frames;
    act();
    return world.frames - before;
  };
  for (const choice of [["warehouse", "both"], ["relay", "waits"], ["service", "outbox"]]) assert.equal(frames(() => choose(...choice)), 0);
  assert.equal(frames(() => (key("r"), run(2))), 0);
});

test("a click on the shape of another test chooses that test, and the bar follows", () => {
  click("relay");
  assert.equal(lead(), title("relay", "now"));
  assert.equal(pressed(tests.options.find(({ id }) => id === "relay").title).ariaPressed, "true");
  choose("relay", "waits");
  for (const id of ["relay", "db", "broker"]) click(id);
  assert.equal(lead(), title("relay", "waits"));
});

test("the choices stay over a change of the lesson, and a reset gives the start of each control", () => {
  choose("service", "send");
  choose("relay", "waits");
  go("#/load-balancing/lab");
  assert.equal(reset().disabled, true);
  go(LAB);
  assert.equal(lead(), title("relay", "waits"));
  assert.equal(reset().disabled, false);
  reset().click();
  assert.deepEqual([lead(), reset().disabled], [title("warehouse", "none"), true]);
  choose("service");
  assert.equal(lead(), title("service", "commit"));
});

test("in the lab of load balancing a change of the traffic or of the servers goes on with the same run", () => {
  go("#/load-balancing/lab");
  run(6);
  const served = () => Number(find("hud", (at) => at.id === "stat-served").textContent);
  const before = served();
  assert.ok(before > 0);
  find("lab", (at) => at.type === "range").oninput({ target: { value: "12" } });
  const bar = box("lab");
  const draws = [];
  bar.replaceChildren = (...parts) => (draws.push(parts), (bar.children = parts));
  pressed({ pl: "Dodaj serwer" }).click();
  delete bar.replaceChildren;
  assert.equal(draws.length, 1);
  assert.ok(find("lab", (at) => at.textContent === "4"));
  run(0);
  assert.ok(served() >= before);
  assert.equal(find("hud", (at) => at.id === "stat-healthy").textContent, "4/4");
  click("app-1");
  run(6);
  assert.equal(find("hud", (at) => at.id === "stat-healthy").textContent, "3/4");
});

test("in the lab of load balancing the first line names the algorithm, and the text changes for no other setting", () => {
  go("#/load-balancing/lab");
  reset().click();
  const [{ options }] = loadBalancing.lab.controls;
  const [turn, least] = options.map(({ title }) => title.pl);
  assert.equal(lead(), turn);
  const text = box("caption").children[0];
  pressed({ pl: "Dodaj serwer" }).click();
  assert.equal(box("caption").children[0], text);
  pressed(options[1].title).click();
  assert.equal(lead(), least);
  reset().click();
  assert.equal(lead(), turn);
});

test("the frame of a lab holds the room of its widest scene, and no other page keeps it", () => {
  const most = () => {
    const seen = [];
    const { focus } = world;
    world.focus = (marks, options) => (seen.push(marks.length), focus.call(world, marks, options));
    key("r");
    delete world.focus;
    return Math.max(...seen);
  };
  go("#/load-balancing/1");
  const step = most();
  go("#/load-balancing/lab");
  assert.ok(most() > step);
  go("#/load-balancing/1");
  assert.equal(most(), step);
});

test("a shape with a hand has its hint on the hover card and a pointer, and another shape has neither", () => {
  const facts = { name: "relay", kind: "", rows: [], glyph: "server", note: null };
  const card = (...moves) => {
    const { nodes, cursor } = about({ ...facts, moves });
    return [nodes.at(-1).textContent, cursor ?? null];
  };
  assert.deepEqual(card({ hint: "Click", label: "Test", icon: "flask" }), ["Click", "pointer"]);
  assert.deepEqual(card(), ["", null]);
});

test("a step change keeps the open note on the phone and closes it on the desktop", (t) => {
  t.after(() => delete box("frame").getBoundingClientRect);
  const open = () => box("model").classes.has("open");
  const chip = () => find("model", (at) => at.classes.has("model-chip"));
  for (const phone of [false, true]) {
    if (phone) box("frame").getBoundingClientRect = () => ({ left: 8, top: 112, right: 404, bottom: 549, width: 396, height: 437 });
    go("#/transactional-outbox/1");
    chip().onclick();
    assert.equal(open(), true);
    key("ArrowRight");
    assert.equal(open(), phone);
    go("#/load-balancing/1");
    assert.equal(open(), false);
  }
});

test("a lab opens with its model note closed, and the large scene closes an open note", () => {
  const open = () => box("model").classes.has("open");
  for (const to of ["#/load-balancing/lab", LAB]) {
    go(to);
    assert.equal(open(), false, to);
  }
  find("model", (at) => at.classes.has("model-chip")).onclick();
  assert.equal(open(), true);
  key("f");
  assert.equal(open(), false);
  key("f");
  assert.equal(open(), false);
});

test("a turn stays between the steps of a lesson, and another lesson, the opening and the last page start from the front", (t) => {
  const { focus } = world;
  const asked = [];
  t.after(() => {
    delete world.focus;
    world.turned = () => null;
  });
  world.focus = (marks, options) => (options.trial || asked.push(options.reset ?? false), focus.call(world, marks, options));
  const to = (address) => {
    asked.length = 0;
    go(address);
    return asked[0];
  };
  to("#/load-balancing/1");
  world.turned = () => [40, 0];
  assert.deepEqual(["#/load-balancing/2", "#/load-balancing/lab", "#/circuit-breaker/1", "#/circuit-breaker/2", "#/end", "#/start", "#/transactional-outbox/2"].map(to), [false, false, true, false, true, true, true]);
  assert.equal(to("#/guard/2?at=start&turn=40,0"), false);
  history.back();
  world.turned = () => null;
  assert.equal(to("#/load-balancing/1"), false);
});

test("with reduced motion the camera goes to the front in one step at another lesson, and at no other place", (t) => {
  let lands = 0;
  t.after(() => {
    world.land = () => {};
    world.turned = () => null;
  });
  world.land = () => lands++;
  world.turned = () => [40, 0];
  const cuts = (address) => {
    lands = 0;
    go(address);
    return lands;
  };
  for (const calm of [true, false]) {
    go("#/load-balancing/1");
    media.calm = calm;
    assert.deepEqual(["#/load-balancing/2", "#/circuit-breaker/1", "#/circuit-breaker/2"].map(cuts), [0, Number(calm), 0]);
  }
});

test("a turn to the front that comes while the panel moves waits until the panel stands", (t) => {
  const { classList } = document.documentElement;
  const { focus } = world;
  const asked = [];
  t.after(() => {
    delete world.focus;
    delete box("frame").getBoundingClientRect;
    world.turned = () => null;
    classList.remove("moving");
  });
  const room = (height) => (box("frame").getBoundingClientRect = () => ({ left: 8, top: 112, right: 404, bottom: 112 + height, width: 396, height }));
  world.focus = (marks, options) => (options.trial || asked.push(options.reset ?? false), focus.call(world, marks, options));
  room(437);
  go("#/guard/2");
  world.turned = () => [40, 0];
  for (const [address, home] of [["#/circuit-breaker/2", true], ["#/guard/2?at=start&turn=40,0", false]]) {
    room(0);
    asked.length = 0;
    go(address);
    assert.deepEqual(asked, [], address);
    room(437);
    classList.add("moving");
    globalThis.innerWidth++;
    window.dispatchEvent({ type: "resize" });
    assert.deepEqual(asked.slice(0, 1), [home], address);
  }
});

test("a push to another lesson turns the camera home, and a push to a step keeps the turn", (t) => {
  const { open } = Diorama.prototype;
  const { focus } = world;
  t.after(() => {
    Diorama.prototype.open = open;
    delete world.focus;
    world.turned = () => null;
  });
  Diorama.prototype.open = (scene, { frame }) => (frame(), { set() {}, undo() {} });
  world.turned = () => [40, 0];
  const text = box("caption");
  text.setPointerCapture = () => {};
  const finger = { pointerId: 1, pointerType: "touch", isPrimary: true, clientY: 300, timeStamp: 1, target: { closest: () => null } };
  for (const [from, home] of [["#/load-balancing/lab", true], ["#/load-balancing/2", false]]) {
    go(from);
    const asked = [];
    world.focus = (marks, options) => (options.trial || asked.push(options.reset ?? false), focus.call(world, marks, options));
    text.send("pointerdown", { ...finger, clientX: 700 });
    for (const clientX of [600, 560]) window.dispatchEvent({ ...finger, type: "pointermove", clientX });
    frame(0);
    assert.deepEqual(asked, [home], from);
    window.dispatchEvent({ ...finger, type: "pointercancel" });
  }
});

test("the note gives the month in which its lesson was checked", () => {
  go("#/guard/1");
  const months = box("model").all().map(({ textContent }) => textContent);
  assert.ok(months.includes(UI.pl.asOf(MONTHS.pl.format(new Date(guard.checked)))));
});

test("a setting that comes after the address has changed goes into no lab", () => {
  const [tests] = circuitBreaker.lab.controls;
  go("#/thundering-herd/lab");
  reset().click();
  go("#/circuit-breaker/lab");
  const late = pressed(tests.options.find(({ id }) => id === "slow").title);
  history.replaceState(null, "", "#/thundering-herd/lab");
  late.click();
  dispatchEvent({ type: "hashchange" });
  assert.equal(document.title, `Laboratorium: ${thunderingHerd.title} · Systems in Motion`);
  assert.equal(reset().disabled, true);
  go("#/circuit-breaker/lab");
  assert.equal(reset().disabled, true);
});
