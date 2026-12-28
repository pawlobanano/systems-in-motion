import assert from "node:assert/strict";
import { test } from "node:test";
import { coach, guide } from "../web/guide.js";
import { icon } from "../web/icons.js";
import { menu } from "../web/menu.js";
import { press } from "../web/pause.js";
import { UI } from "../web/words.js";

function setup({ allowed = () => true } = {}) {
  const log = [];
  const tours = [];
  const button = { focus: () => log.push("focus"), click: () => log.push("click") };
  const spot = () => button;
  const hold = (x, y) => log.push(`hold ${x} ${y}`);
  const api = guide({
    allow: () => (log.push("allow"), allowed()),
    close: () => log.push("close"),
    content: () => (log.push("content"), { demo: null, text: { title: "t" }, lines: [] }),
    spot,
    hold,
    make: (args) => {
      log.push("make");
      const made = { args, open: true };
      tours.push(made);
      return { opened: () => made.open };
    },
  });
  return { api, button, log, tours };
}

test("the tour opens with its content, and a refusal opens nothing", () => {
  let allowed = false;
  const { api, button, log, tours } = setup({ allowed: () => allowed });
  api.show();
  assert.deepEqual([log, tours.length], [["allow"], 0]);
  allowed = true;
  api.show();
  assert.deepEqual(log, ["allow", "allow", "content", "make"]);
  const { args } = tours[0];
  assert.deepEqual([args.demo, args.text, args.lines, args.spot()], [null, { title: "t" }, [], button]);
  args.hold(3, 4);
  assert.equal(log.at(-1), "hold 3 4");
});

test("a press on the light spot gives the focus to the lit button and then presses it", () => {
  const { api, log, tours } = setup();
  api.show();
  tours[0].args.open();
  assert.deepEqual(log.slice(3), ["focus", "click"]);
});

test("show while a tour is open closes the tray and makes no second tour", () => {
  const { api, log, tours } = setup();
  api.show();
  api.show();
  assert.equal(tours.length, 1);
  assert.deepEqual(log, ["allow", "content", "make", "close"]);
  tours[0].open = false;
  api.show();
  assert.equal(tours.length, 2);
});

test("opened follows the tour layer", () => {
  const { api, tours } = setup();
  assert.equal(api.opened(), false);
  api.show();
  assert.equal(api.opened(), true);
  tours[0].open = false;
  assert.equal(api.opened(), false);
});

function stub(t) {
  const before = globalThis.document;
  globalThis.document = {
    createElement: (tag) => ({
      tag,
      children: [],
      append(...nodes) {
        this.children.push(...nodes);
      },
    }),
  };
  t.after(() => {
    if (before === undefined) delete globalThis.document;
    else globalThis.document = before;
  });
}

const tie = (text) => `[${text}]`;

test("coach gives the mouse tour with the demo wheel and the try line", (t) => {
  stub(t);
  const read = () => ({ items: [] });
  const pl = UI.pl;
  const c = coach(pl, false, tie, read);
  assert.deepEqual(c.demo(), { items: [] });
  assert.equal(c.text.title, pl.tour.title);
  assert.equal(c.text.ok, pl.tour.ok);
  assert.equal(c.text.lead, `[${pl.tour.lead}]`);
  assert.equal(c.text.try, `[${pl.tour.try}]`);
  assert.deepEqual(
    c.lines.map(([, words]) => words),
    [pl.tour.mouse, pl.tour.key, pl.tour.aim, pl.tour.button].map(tie),
  );
  assert.deepEqual(
    c.lines.map(([glyph]) => [glyph.tag, glyph.className, glyph.textContent]),
    [
      ["span", "icon", undefined],
      ["kbd", undefined, "Q"],
      ["span", "icon", undefined],
      ["span", "icon", undefined],
    ],
  );
});

test("coach gives the touch tour with no demo and no try line", (t) => {
  stub(t);
  const en = UI.en;
  const c = coach(en, true, tie, () => ({ items: [] }));
  assert.equal(c.demo, null);
  assert.deepEqual(c.text, { title: en.touch.tour.title, lead: `[${en.touch.tour.lead}]`, ok: en.tour.ok });
  assert.deepEqual(
    c.lines.map(([glyph, act, words]) => [glyph.className, act.tag, act.textContent, words]),
    en.touch.tour.lines.map(([act, result]) => ["icon", "b", tie(act), tie(result)]),
  );
});

test("a touch tour row shows a scene menu icon only for the labels tile and the view tile", (t) => {
  stub(t);
  const en = UI.en;
  const rows = coach(en, true, tie, () => ({ items: [] })).lines;
  const { items } = menu(en, { view: "front", big: false, touch: true, strip: true, wide: false, names: true, numbers: false, press: press({}), tie }, {});
  const shared = items.filter((item) => rows.some(([glyph]) => glyph.innerHTML === icon(item.icon).innerHTML)).map((item) => item.label);
  assert.deepEqual(shared, [en.wheel.names, `${en.wheel.view} 45°`]);
});
