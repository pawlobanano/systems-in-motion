import assert from "node:assert/strict";
import { test } from "node:test";
import { overlays } from "../web/overlays.js";

const ROLES = {
  card: ["close", "escape", "opened"],
  hover: ["close"],
  note: ["close", "escape", "opened", "covers"],
  tray: ["close", "escape", "opened"],
  list: ["close", "opened", "covers"],
  sources: ["close", "opened", "covers"],
  keys: ["close", "opened", "covers"],
  install: ["close", "opened", "covers"],
  news: ["close", "opened", "covers"],
  tour: ["opened"],
  wheel: ["close", "opened"],
  upright: ["opened", "covers"],
  encore: ["close", "opened"],
};
const NAMES = Object.keys(ROLES);

function scene({ open = [], screen = [] } = {}) {
  const log = [];
  const shown = new Set(open);
  const stub = (name) => ({
    close() {
      log.push(name);
      shown.delete(name);
    },
    escape() {
      log.push(`escape ${name}`);
      return shown.delete(name);
    },
    opened: () => shown.has(name),
    covers: () => shown.has(name) && screen.includes(name),
  });
  const members = Object.fromEntries(
    NAMES.map((name) => {
      const all = stub(name);
      return [name, Object.fromEntries(ROLES[name].map((role) => [role, all[role]]))];
    }),
  );
  return { stack: overlays(members), log, shown };
}

test("opening the tap card closes the model note and the tray", () => {
  const { stack, log } = scene();
  assert.equal(stack.open("card"), true);
  assert.deepEqual(log, ["note", "tray", "encore"]);
});

test("opening the model note closes the tap card and the tray", () => {
  const { stack, log } = scene();
  assert.equal(stack.open("note"), true);
  assert.deepEqual(log, ["card", "tray", "encore"]);
});

test("opening the tray closes the tap card and the model note", () => {
  const { stack, log } = scene();
  assert.equal(stack.open("tray"), true);
  assert.deepEqual(log, ["card", "note", "encore"]);
});

test("opening the lesson menu closes the hover card, the tap card and the tray, and keeps the model note", () => {
  const { stack, log } = scene();
  assert.equal(stack.open("list"), true);
  assert.deepEqual(log, ["hover", "card", "tray", "encore"]);
});

test("opening the sources closes the hover card, the tap card and the tray, and keeps the model note", () => {
  const { stack, log } = scene();
  assert.equal(stack.open("sources"), true);
  assert.deepEqual(log, ["hover", "card", "tray", "encore"]);
});

test("opening the keys closes the hover card, the tap card and the tray, and waits for another dialog", () => {
  const { stack, log } = scene();
  assert.equal(stack.open("keys"), true);
  assert.deepEqual(log, ["hover", "card", "tray", "encore"]);
  for (const other of ["list", "sources", "install", "tour", "upright"]) assert.equal(scene({ open: [other] }).stack.open("keys"), false, other);
});

test("the card of the news opens over the lesson menu, closes nothing and waits for each other dialog", () => {
  const { stack, log } = scene({ open: ["list"] });
  assert.equal(stack.open("news"), true);
  assert.deepEqual(log, []);
  for (const other of ["sources", "keys", "install", "tour", "upright"]) assert.equal(scene({ open: [other] }).stack.open("news"), false, other);
});

test("a new version waits while something stands open over the lesson, and not for the circle of the end", () => {
  for (const other of ["card", "note", "tray", "list", "sources", "keys", "install", "tour", "wheel", "upright"]) assert.equal(scene({ open: [other] }).stack.refused("change"), true, other);
  assert.equal(scene({ open: ["encore"] }).stack.refused("change"), false);
});

test("the card of the installation closes the hover card, the tap card and the tray, and waits for another dialog", () => {
  const { stack, log } = scene();
  assert.equal(stack.open("install"), true);
  assert.deepEqual(log, ["hover", "card", "tray", "encore"]);
  for (const other of ["list", "sources", "keys", "tour", "upright"]) assert.equal(scene({ open: [other] }).stack.open("install"), false, other);
});

test("the tour closes the tap card and the tray, and keeps the model note", () => {
  const { stack, log } = scene({ open: ["card", "note", "tray"] });
  assert.equal(stack.open("tour"), true);
  assert.deepEqual(log, ["card", "tray", "encore"]);
});

test("a new step, lesson or lab closes the tap card and the tray", () => {
  const { stack, log } = scene();
  stack.event("step");
  assert.deepEqual(log, ["card", "tray", "encore"]);
});

test("a view switch keeps the tap card and the tray", () => {
  const { stack, log } = scene();
  stack.event("view");
  assert.deepEqual(log, []);
});

test("a language change closes nothing", () => {
  const { stack, log } = scene();
  stack.event("lang");
  assert.deepEqual(log, []);
});

test("a sleep sign closes the hover card and keeps the tap card", () => {
  const { stack, log } = scene();
  stack.event("sleep");
  assert.deepEqual(log, ["hover"]);
});

test("the sheet at full closes the tap card and the tray", () => {
  const { stack, log } = scene();
  stack.event("full");
  assert.deepEqual(log, ["card", "tray"]);
});

test("a rise of the sheet closes the model note", () => {
  const { stack, log } = scene();
  stack.event("rise");
  assert.deepEqual(log, ["note"]);
});

test("a layout change closes the tap card, the tray, the model note, the lesson menu, the sources, the keys, the card of the installation and the card of the news", () => {
  const { stack, log } = scene();
  stack.event("form");
  assert.deepEqual(log, ["card", "tray", "note", "news", "list", "sources", "keys", "install"]);
});

test("the scene menu closes the tray, and keeps the tap card and the model note", () => {
  const { stack, log } = scene();
  stack.event("wheel");
  assert.deepEqual(log, ["tray", "encore"]);
});

test("only one of the tap card, the model note and the tray stays over the scene", () => {
  for (const name of ["card", "note", "tray"]) {
    const { stack, shown } = scene({ open: ["card", "note", "tray"] });
    stack.open(name);
    assert.deepEqual([...shown], [name]);
  }
});

test("the lesson menu is refused while the sources are open or the tour is on screen", () => {
  for (const other of ["sources", "install", "tour"]) {
    const { stack, log } = scene({ open: [other, "card", "tray"] });
    assert.equal(stack.open("list"), false);
    assert.deepEqual(log, []);
  }
});

test("the sources are refused while the lesson menu is open or the tour is on screen", () => {
  for (const other of ["list", "install", "tour"]) {
    const { stack, log } = scene({ open: [other, "card", "tray"] });
    assert.equal(stack.open("sources"), false);
    assert.deepEqual(log, []);
  }
});

test("the tour is refused while the lesson menu, the sources or the turn message is open", () => {
  for (const other of ["list", "sources", "keys", "install", "upright"]) {
    const { stack } = scene({ open: [other] });
    assert.equal(stack.open("tour"), false);
  }
  assert.equal(scene({ open: ["card", "note", "tray"] }).stack.open("tour"), true);
});

test("the scene menu is blocked while the lesson menu, the sources or the turn message is open", () => {
  for (const other of ["list", "sources", "keys", "install", "upright"]) {
    const { stack, log } = scene({ open: [other, "card", "tray"] });
    assert.equal(stack.refused("wheel"), true);
    assert.deepEqual(log, []);
  }
  assert.equal(scene({ open: ["tour", "card", "note", "tray"] }).stack.refused("wheel"), false);
});

test("a hint waits while the tap card, the model note, the tray, the lesson menu, the sources, the tour, the turn message or the circle of the end is open", () => {
  for (const other of ["card", "note", "tray", "list", "sources", "keys", "install", "tour", "upright", "encore"]) {
    const { stack, log } = scene({ open: [other] });
    assert.equal(stack.refused("tip"), true, other);
    assert.deepEqual(log, []);
  }
  assert.equal(scene().stack.refused("tip"), false);
  assert.equal(scene({ open: ["hover"] }).stack.refused("tip"), false);
});

test("the tap card, the model note and the tray are never refused", () => {
  for (const name of ["card", "note", "tray"]) assert.equal(scene({ open: NAMES }).stack.open(name), true);
});

test("Escape closes the tray first, then the tap card, then the model note, then reports nothing to close", () => {
  const { stack, log, shown } = scene({ open: ["card", "tray", "note"] });
  assert.equal(stack.escape(), true);
  assert.deepEqual([...shown].sort(), ["card", "note"]);
  assert.equal(stack.escape(), true);
  assert.deepEqual([...shown], ["note"]);
  assert.equal(stack.escape(), true);
  assert.deepEqual([...shown], []);
  assert.equal(stack.escape(), false);
  const all = ["escape tray", "escape card", "escape note"];
  assert.deepEqual(log, [all[0], ...all.slice(0, 2), ...all, ...all]);
});

test("the turn message closes the hover card, the tray, the scene menu, the lesson menu, the sources, the keys, the card of the installation and the card of the news, and keeps the tap card, the model note and the tour", () => {
  const { stack, log, shown } = scene({ open: NAMES.filter((name) => name !== "upright") });
  assert.equal(stack.open("upright"), true);
  assert.deepEqual(log, ["hover", "tray", "wheel", "news", "list", "sources", "keys", "install", "encore"]);
  assert.deepEqual([...shown].sort(), ["card", "note", "tour"]);
});

test("Escape keeps the turn message", () => {
  const { stack, shown } = scene({ open: ["upright"] });
  assert.equal(stack.escape(), false);
  assert.deepEqual([...shown], ["upright"]);
});

test("Escape keeps the dialogs", () => {
  const { stack, shown } = scene({ open: ["list", "hover"] });
  assert.equal(stack.escape(), false);
  assert.deepEqual([...shown], ["list", "hover"]);
});

test("covered is true only while a dialog or the model note covers the scene", () => {
  assert.equal(scene().stack.covered(), false);
  assert.equal(scene({ open: ["list"] }).stack.covered(), false);
  assert.equal(scene({ open: ["list"], screen: ["list"] }).stack.covered(), true);
  assert.equal(scene({ open: ["note"], screen: ["note"] }).stack.covered(), true);
  assert.equal(scene({ open: ["sources"], screen: ["sources"] }).stack.covered(), true);
  assert.equal(scene({ open: ["upright"], screen: ["upright"] }).stack.covered(), true);
  assert.equal(scene({ open: ["card", "tray", "note", "tour"], screen: ["list", "sources"] }).stack.covered(), false);
  const { stack } = scene({ open: ["list"], screen: ["list"] });
  stack.event("form");
  assert.equal(stack.covered(), false);
});

test("every close runs before the caller opens its overlay", () => {
  const { stack, log } = scene();
  if (stack.open("list")) log.push("open list");
  if (stack.open("card")) log.push("open card");
  assert.deepEqual(log, ["hover", "card", "tray", "encore", "open list", "note", "tray", "encore", "open card"]);
});

test("the circle of the end waits for no layer: it closes the hover card, and another open layer refuses it", () => {
  const { stack, log } = scene({ open: ["hover"] });
  assert.equal(stack.open("encore"), true);
  assert.deepEqual(log, ["hover"]);
  for (const other of ["card", "tray", "list", "sources", "keys", "install", "tour", "wheel", "upright"]) assert.equal(scene({ open: [other] }).stack.open("encore"), false, other);
});

test("the circle of the end keeps the hover card quiet, and a move of the text panel or a lost scene closes it", () => {
  assert.equal(scene({ open: ["encore"] }).stack.refused("hover"), true);
  assert.equal(scene().stack.refused("hover"), false);
  for (const event of ["panel", "lost"]) {
    const { stack, shown } = scene({ open: ["encore"] });
    stack.event(event);
    assert.deepEqual([...shown], [], event);
  }
});
