import assert from "node:assert/strict";
import { beforeEach, test } from "node:test";
import { UI } from "../web/words.js";

const SAFARI = "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/27.0 Safari/605.1.15";
const CHROME = "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/159.0.0.0 Safari/537.36";

let copies = 0;
let heard;
let own;
let late;
let changes;
let install;

async function start({ userAgent = CHROME, standalone } = {}) {
  heard = {};
  late = [];
  changes = [];
  own = { matches: false, addEventListener: (type, run) => (own.change = run) };
  Object.assign(globalThis, {
    addEventListener: (type, run) => (heard[type] = run),
    matchMedia: (query) => Object.assign(own, { query }),
    setTimeout: (run) => late.push(run),
  });
  Object.defineProperty(globalThis, "navigator", { value: { userAgent, maxTouchPoints: 0, standalone }, configurable: true });
  ({ install } = await import(`../web/install.js?copy=${copies++}`));
  install.follow(() => changes.push(install.way()));
}

function offer(outcome) {
  const event = { prevented: false, asked: 0, preventDefault: () => (event.prevented = true), prompt: async () => (event.asked++, { outcome }) };
  heard.beforeinstallprompt(event);
  return event;
}

beforeEach(() => start());

test("the page keeps the event of the browser, so only the link of the page offers the installation", () => {
  assert.equal(install.way(), "");
  assert.equal(offer().prevented, true);
  assert.deepEqual([install.way(), changes], ["prompt", ["prompt"]]);
});

test("a press asks one time for each event", async () => {
  const event = offer("dismissed");
  assert.deepEqual(await Promise.all([install.ask(), install.ask()]), [false, false]);
  assert.equal(event.asked, 1);
});

test("the link stands while the browser asks, and after a refusal it stays only with a new event", async () => {
  offer("dismissed");
  const asked = install.ask();
  assert.equal(install.way(), "prompt");
  await asked;
  assert.equal(install.way(), "prompt");
  late.shift()();
  assert.equal(install.way(), "");

  offer("dismissed");
  await install.ask();
  offer();
  late.shift()();
  assert.equal(install.way(), "prompt");
});

test("the course is installed after the event of the browser and in its own window, and not after an offer", async () => {
  offer("accepted");
  assert.equal(install.done(), false);
  await install.ask();
  assert.equal(install.done(), false);
  heard.appinstalled();
  assert.equal(install.done(), true);
  await start({ userAgent: SAFARI, standalone: true });
  assert.equal(install.done(), true);
  await start();
  assert.equal(install.done(), false);
  own.matches = true;
  assert.equal(install.done(), true);
});

test("a prompt that fails is a refusal", async () => {
  offer();
  heard.beforeinstallprompt({ preventDefault() {}, prompt: () => Promise.reject(new Error("no gesture")) });
  assert.equal(await install.ask(), false);
  late.shift()();
  assert.equal(install.way(), "");
});

test("an installation takes the link away, from the page and from the menu of the browser", async () => {
  offer("accepted");
  assert.equal(await install.ask(), true);
  assert.equal(install.way(), "");
  offer();
  heard.appinstalled();
  assert.deepEqual([install.way(), changes.at(-1)], ["", ""]);
});

test("a tab that moves into its own window with no reload loses the link", () => {
  offer();
  own.matches = true;
  own.change();
  assert.deepEqual([install.way(), changes.at(-1)], ["", ""]);
  for (const mode of ["standalone", "minimal-ui"]) assert.ok(own.query.includes(mode));
  assert.ok(!own.query.includes("fullscreen"));
});

test("Safari gets its steps in a tab and nothing in the installed application, and Firefox gets nothing", async () => {
  await start({ userAgent: SAFARI });
  assert.equal(install.way(), "mac");
  await start({ userAgent: SAFARI, standalone: true });
  assert.equal(install.way(), "");
  await start({ userAgent: "Mozilla/5.0 (Windows NT 10.0; Win64; x64; rv:162.0) Gecko/20100101 Firefox/162.0" });
  assert.equal(install.way(), "");
});

test("the steps in Safari have the names of its own buttons, in the language of the page", () => {
  const names = (lang) => Object.fromEntries(Object.entries(UI[lang].install.steps).map(([form, steps]) => [form, steps.map(([, name]) => name)]));
  assert.deepEqual(names("pl"), { iphone: ["Udostępnij", "Pokaż więcej", "Do ekranu głównego", "Dodaj"], ipad: ["Udostępnij", "Pokaż więcej", "Do ekranu głównego", "Dodaj"], mac: ["Plik", "Dodaj do Docka", "Dodaj"] });
  assert.deepEqual(names("en"), { iphone: ["Share", "View More", "Add to Home Screen", "Add"], ipad: ["Share", "View More", "Add to Home Screen", "Add"], mac: ["File", "Add to Dock", "Add"] });
});
