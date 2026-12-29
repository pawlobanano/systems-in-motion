import { test } from "node:test";
import assert from "node:assert/strict";
import { watch } from "../web/back.js";
import { tray } from "../web/tray.js";

const SELECTORS = {
  "[aria-expanded]": (n) => n.ariaExpanded !== undefined,
  '[aria-expanded="true"]': (n) => n.ariaExpanded === "true",
  '[role="menuitemradio"]': (n) => n.role === "menuitemradio",
  '[role^="menuitem"]': (n) => Boolean(n.role?.startsWith("menuitem")),
  '[role="menu"]': (n) => n.role === "menu",
  "a, button": (n) => n.kids.every((kid) => kid.name.endsWith(" sign")) && !n.name.endsWith(" sign"),
};

function node(name, props = {}, ...kids) {
  const self = {
    name,
    ...props,
    kids,
    listeners: {},
    addEventListener: (type, fn) => (self.listeners[type] = fn),
    contains: (other) => other === self || kids.some((kid) => kid.contains(other)),
    matches: (selector) => SELECTORS[selector](self),
    closest: (selector) => (self.matches(selector) ? self : (self.parentElement?.closest(selector) ?? null)),
    offsetParent: true,
    querySelectorAll: (selector) => kids.flatMap((kid) => [...(kid.matches(selector) ? [kid] : []), ...kid.querySelectorAll(selector)]),
    focus: () => (globalThis.document.activeElement = self),
  };
  kids.forEach((kid, i) => {
    kid.parentElement = self;
    kid.nextElementSibling = kids[i + 1] ?? null;
  });
  return self;
}

const opener = (name) => node(name, { ariaExpanded: "false", ariaHasPopup: "menu" }, node(`${name} sign`));
const list = (name, ids, ...more) => node(`${name} list`, { role: "menu" }, ...ids.map((id, i) => node(id, { role: "menuitemradio", ariaChecked: String(i === 1) })), ...more);

function setup() {
  const page = {};
  globalThis.document = { activeElement: null };
  globalThis.addEventListener = (type, fn) => (page[type] = fn);
  globalThis.innerWidth = 900;
  const log = [];
  const bar = node(
    "top",
    {},
    node("views", {}, opener("view"), list("view", ["front", "iso"])),
    node("looks", {}, opener("look"), list("look", ["day", "night", "auto"], node("graphics", { role: "menuitemcheckbox", ariaChecked: "true" }))),
    node("more", { ariaExpanded: "false" }),
    node("tray", {}, node("scene"), node("langs", {}, opener("lang"), list("lang", ["pl", "en", "de"])), node("themes", {}, opener("theme"), list("theme", ["light", "dark"])), node("hints")),
  );
  const all = (at) => [at, ...at.kids.flatMap(all)];
  const get = (name) => all(bar).find((n) => n.name === name);
  const api = tray(bar, () => log.push("opened"));
  const click = (name) => {
    page.pointerdown({ target: get(name) });
    bar.listeners.click({ target: get(name) });
  };
  const key = (name, repeat = false) => {
    const event = { key: name, repeat, target: document.activeElement, prevented: false, stopped: false, preventDefault: () => (event.prevented = true), stopPropagation: () => (event.stopped = true) };
    bar.listeners.keydown(event);
    return event;
  };
  const widen = () => {
    globalThis.innerWidth += 1;
    page.resize();
  };
  const shown = () => all(bar).filter((n) => n.ariaExpanded === "true").map((n) => n.name);
  return { api, bar, click, get, key, log, page, shown, widen, at: () => document.activeElement?.name };
}

test("a press on a value button opens its options with the focus on the chosen one", () => {
  const { at, click, log, shown } = setup();
  click("view");
  assert.deepEqual(shown(), ["view"]);
  assert.equal(at(), "iso");
  assert.deepEqual(log, ["opened"]);
});

test("a second press on the button closes the options and gives the focus back", () => {
  const { at, click, shown } = setup();
  for (const part of ["view", "view sign"]) {
    click("view");
    click(part);
    assert.deepEqual(shown(), []);
    assert.equal(at(), "view");
  }
});

test("a choice closes the options and keeps the menu around them open", () => {
  const { at, click, shown } = setup();
  click("more");
  click("lang");
  assert.deepEqual(shown(), ["more", "lang"]);
  click("pl");
  assert.deepEqual(shown(), ["more"]);
  assert.equal(at(), "lang");
});

test("only one menu of the bar is open at a time", () => {
  const { click, shown } = setup();
  click("view");
  click("more");
  assert.deepEqual(shown(), ["more"]);
});

test("a press in the menu moves no row before the click", () => {
  const { bar, click, get, page, shown } = setup();
  click("more");
  click("lang");
  page.pointerdown({ target: get("hints") });
  bar.listeners.focusout({ relatedTarget: get("hints") });
  assert.deepEqual(shown(), ["more", "lang"]);
});

test("a click on another value row closes the open options", () => {
  const { click, shown } = setup();
  click("more");
  click("lang");
  click("theme");
  assert.deepEqual(shown(), ["more", "theme"]);
});

test("a press outside, a new window width and a focus that leaves close every level", () => {
  const { bar, click, get, page, shown, widen } = setup();
  for (const leave of [() => page.pointerdown({ target: node("stage") }), () => widen(), () => bar.listeners.focusout({ relatedTarget: get("top") })]) {
    click("more");
    click("lang");
    leave();
    assert.deepEqual(shown(), []);
  }
});

test("Escape closes one level at a time and gives the focus to its button", () => {
  const { api, at, click, shown } = setup();
  click("more");
  click("lang");
  assert.equal(api.escape(), true);
  assert.deepEqual([shown(), at()], [["more"], "lang"]);
  assert.equal(api.escape(), true);
  assert.deepEqual([shown(), at()], [[], "more"]);
  assert.equal(api.escape(), false);
});

test("the arrows, Home and End walk the options in a ring, and no key but Escape reaches the page", () => {
  const { at, click, key } = setup();
  click("more");
  click("lang");
  const walk = ["ArrowDown", "ArrowDown", "ArrowUp", "ArrowUp", "Home", "End"].map((name) => {
    const { prevented, stopped } = key(name);
    assert.deepEqual([prevented, stopped], [true, true]);
    return at();
  });
  assert.deepEqual(walk, ["de", "pl", "de", "en", "pl", "de"]);
  assert.deepEqual([key("r").prevented, key("r").stopped, key("Escape").stopped], [false, true, false]);
});

test("Tab in the options closes them and goes on from their button", () => {
  const { at, click, key, shown } = setup();
  click("view");
  assert.equal(key("Tab").prevented, false);
  assert.deepEqual([shown(), at()], [[], "view"]);
});

test("the switch under the options takes the arrows, Home and End, and never the first focus", () => {
  const { at, click, key } = setup();
  click("look");
  assert.equal(at(), "night");
  const walk = ["ArrowDown", "ArrowDown", "ArrowDown", "ArrowUp", "Home", "End"].map((name) => (key(name), at()));
  assert.deepEqual(walk, ["auto", "graphics", "day", "graphics", "day", "graphics"]);
});

test("a press on the switch keeps the options open, and a press on an option closes them", () => {
  const { at, click, get, key, shown } = setup();
  click("look");
  key("End");
  for (const name of ["Enter", " "]) assert.deepEqual([key(name).prevented, key(name).stopped], [false, true]);
  click("graphics");
  assert.deepEqual([shown(), at()], [["look"], "graphics"]);
  get("day").focus();
  click("day");
  assert.deepEqual([shown(), at()], [[], "look"]);
});

test("the arrow down opens a value button, and Space goes on to the page", () => {
  const { at, get, key, shown } = setup();
  get("view").focus();
  assert.equal(key(" ").stopped, false);
  key("ArrowDown");
  assert.deepEqual([shown(), at()], [["view"], "iso"]);
});

test("a held Enter presses a control of the bar once", () => {
  const { get, key } = setup();
  for (const name of ["view", "iso", "graphics", "more"]) {
    get(name).focus();
    assert.deepEqual([key("Enter").prevented, key("Enter", true).prevented], [false, true]);
  }
});

test("a resize at the same window width keeps every level open", () => {
  const { click, page, shown } = setup();
  click("more");
  click("lang");
  page.resize();
  assert.deepEqual(shown(), ["more", "lang"]);
});

test("a new width gives the focus of a hidden button to the next button in view, or to the last one", () => {
  const { at, bar, get, widen } = setup();
  const hide = (...names) => names.forEach((name) => (get(name).offsetParent = null));
  hide("front", "iso", "look", "day", "night", "auto", "graphics", "scene", "lang", "pl", "en", "de", "theme", "light", "dark", "hints");
  get("view").focus();
  widen();
  assert.equal(at(), "view");
  hide("view");
  widen();
  assert.equal(at(), "more");
  get("view").offsetParent = true;
  hide("more");
  document.activeElement = null;
  bar.listeners.focusout({ target: get("more"), relatedTarget: null });
  assert.equal(at(), "view");
});

test("the open lists of the bar are one entry in the history, and back closes them", (t) => {
  t.after(() => delete globalThis.history);
  const visits = [null];
  let backs = 0;
  globalThis.history = { get state() { return visits.at(-1); }, pushState: (state) => visits.push(state), replaceState: (state) => (visits[visits.length - 1] = state), back: () => backs++ };
  const { api, click, shown, page } = setup();
  watch();
  click("more");
  click("theme");
  assert.deepEqual([shown().length, visits.length, backs], [2, 2, 0]);
  visits.pop();
  page.popstate();
  assert.deepEqual([shown().length, backs], [0, 0]);
  click("more");
  api.close();
  assert.equal(backs, 1);
});
