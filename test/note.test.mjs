import assert from "node:assert/strict";
import { test } from "node:test";
import { icon } from "../web/icons.js";
import { lessons, local } from "./lessons.mjs";
import { notes } from "../web/lessons/notes.js";
import { note } from "../web/note.js";
import { fresh } from "../web/place.js";
import { tie } from "../web/tie.js";
import { UI } from "../web/words.js";

const ORDER = ["model", "sign", "real", "risk"];

function node(tag) {
  const children = [];
  const append = (...nodes) => children.push(...nodes);
  return { tag, children, append, setAttribute(name, value) { this[name] = value; }, replaceChildren: (...nodes) => children.splice(0, children.length, ...nodes), addEventListener() {} };
}

const all = (root, tag) => (root.tag === tag ? [root] : (root.children ?? []).flatMap((child) => all(child, tag)));
const text = (root) => (typeof root === "string" ? root : (root.textContent ?? "") + (root.children ?? []).map(text).join("")).replaceAll("\u00a0", " ");
const plain = (value, lang) => local(value, lang).replaceAll("**", "").replaceAll("\u00a0", " ");

function drawn(t, parts, lang) {
  globalThis.document = { createElement: node };
  globalThis.ResizeObserver = class {
    observe() {}
  };
  t.after(() => {
    delete globalThis.document;
    delete globalThis.ResizeObserver;
  });
  const box = Object.assign(node("aside"), { classList: { contains: () => false } });
  note(box, { frame: () => null }).render(parts, { ui: UI[lang], lang, tie: (words) => tie(words, lang), asOf: "12/2026" });
  const [chip, body] = box.children;
  assert.equal(text(chip), UI[lang].model);
  assert.equal(chip["aria-controls"], body.id);
  return body;
}

const each = (check) => {
  for (const lang of ["pl", "en"]) {
    for (const { id, steps, lab } of lessons) {
      for (const parts of [...steps, ...(lab ? [lab.step(fresh(lab))] : [])].map(({ note }) => notes[id][note])) check(parts, lang);
    }
  }
};

test("a fact has one kind, a heading and either a pair, a text or rows", () => {
  each(({ items, links }, lang) => {
    assert.ok(items.length > 0);
    for (const { kind, head, text: words, real, rows } of items) {
      const said = [head, words, real, ...(rows ?? []).flatMap(({ label, value }) => [label, value])].filter(Boolean).map((value) => local(value, lang));
      assert.ok(ORDER.includes(kind), local(head, lang));
      assert.ok(real ? words && !rows : words || rows, local(head, lang));
      for (const one of said) assert.equal(one.split("**").length % 2, 1, one);
    }
    for (const { url, title, source } of links) assert.ok(url.startsWith("https://") && local(title, lang) && source, url);
  });
});

test("a note draws each heading, text, pair and row once, under the name of its kind and in the order of the kinds", (t) => {
  each((parts, lang) => {
    const body = drawn(t, parts, lang);
    const { kinds } = UI[lang];
    const groups = ORDER.map((kind) => [kinds[kind], parts.items.filter((item) => item.kind === kind)]).filter(([, items]) => items.length);
    const fact = ({ head, text: words, real, rows = real ? [{ label: kinds.real, value: real }] : [] }) => [head, words, ...rows.flatMap(({ label, value }) => [label, value])].filter(Boolean).map((value) => plain(value, lang));
    assert.deepEqual(all(body, "section").map((group) => ["h2", "h3", "p", "dt", "dd"].flatMap((tag) => all(group, tag).map(text)).sort()), groups.map(([name, items]) => [name, ...items.flatMap(fact)].sort()));
    assert.deepEqual(all(body, "h3").map(text), groups.flatMap(([, items]) => items.map((item) => plain(item.head, lang))));
  });
});

test("a number and the sign after it stay on one line", () => {
  each((parts) => assert.ok(!/\d ✕/.test(JSON.stringify(parts))));
});

test("a note marks its key words, keeps the ties and has an icon for each group", (t) => {
  each((parts, lang) => {
    const body = drawn(t, parts, lang);
    const raw = (root) => (typeof root === "string" ? root : (root.textContent ?? "") + (root.children ?? []).map(raw).join(""));
    for (const { kind, text: words, real, rows = [] } of parts.items) {
      assert.ok(UI[lang].kinds[kind] && !icon(kind).innerHTML.includes("undefined"), kind);
      for (const value of [words, real, ...rows.map((row) => row.value)].filter(Boolean)) {
        const said = tie(local(value, lang), lang);
        assert.ok([...all(body, "p"), ...all(body, "dd")].some((one) => raw(one) === said.replaceAll("**", "")), said);
        for (const [, key] of said.matchAll(/\*\*(.*?)\*\*/g)) assert.ok(all(body, "strong").some((one) => one.textContent === key && key === key.trim()), said);
      }
    }
  });
});

test("the group and the real half of a pair have the same mark", (t) => {
  each((parts, lang) => {
    const body = drawn(t, parts, lang);
    const marks = [...all(body, "h2"), ...all(body, "dt")].filter(({ className }) => className === "kind");
    assert.deepEqual(marks.map(text).sort(), [...new Set(parts.items.map(({ kind }) => kind)), ...parts.items.filter(({ real }) => real).map(() => "real")].map((kind) => UI[lang].kinds[kind]).sort());
    for (const { children } of marks) assert.equal(children[0].className, "icon");
  });
});

test("rows stand side by side when all their values are short, in both languages", (t) => {
  for (const { id, steps, lab } of lessons) {
    for (const parts of [...steps, ...(lab ? [lab.step(fresh(lab))] : [])].map(({ note }) => notes[id][note])) {
      const forms = ["pl", "en"].map((lang) => all(drawn(t, parts, lang), "dl").filter((table) => table.className !== undefined).map((table) => [table.className, table.children.length]));
      assert.deepEqual(forms[0], forms[1]);
      for (const [form, count] of forms[0]) assert.ok(form === "" || (form === "beside" && count % 2 === 0));
      const long = parts.items.filter(({ rows }) => rows?.some(({ value }) => plain(value, "pl").length > 48));
      assert.equal(forms[0].filter(([form]) => form === "").length, long.length);
    }
  }
});

test("a note says each heading and each link once", () => {
  each(({ items, links }, lang) => {
    for (const list of [items.map(({ head }) => local(head, lang)), links.map(({ url }) => url)]) assert.equal(new Set(list).size, list.length, list.join());
  });
});

test("a link of a note shows its title and its source", (t) => {
  each((parts, lang) => {
    const links = all(drawn(t, parts, lang), "a").map((a) => [a.href, ...a.children.map(text)]);
    assert.deepEqual(links, parts.links.map(({ url, title, source }) => [url, local(title, lang), source]));
  });
});

test("the last line of a note says from when its facts are", (t) => {
  each((parts, lang) => {
    const [, card] = drawn(t, parts, lang).children;
    const [scroll] = card.children;
    assert.equal(text(scroll.children.at(-1)), plain(UI[lang].asOf("12/2026"), lang));
  });
});

function live(t, form) {
  const log = [];
  const open = new Set();
  globalThis.document = { createElement: (tag) => Object.assign(node(tag), { dataset: {}, focus: () => log.push("focus") }) };
  globalThis.ResizeObserver = class {
    observe() {}
  };
  t.after(() => {
    delete globalThis.document;
    delete globalThis.ResizeObserver;
  });
  const box = Object.assign(node("aside"), { classList: { toggle: (name, on) => (on ? open.add(name) : open.delete(name)), contains: (name) => open.has(name) } });
  const model = note(box, {
    form: () => form,
    allow: () => true,
    frame: () => ({ open: () => log.push("grow"), close: () => log.push("fold"), turn: (draw) => (log.push("turn"), draw()) }),
    changed: () => log.push("changed"),
    left: () => log.push("left"),
  });
  const render = () => model.render({ items: [], links: [] }, { ui: UI.pl, lang: "pl", tie: (words) => words });
  render();
  const [chip, card] = box.children;
  const [shut] = all(card, "button");
  return { model, render, chip, card, shut, log, open };
}

test("the chip tells a screen reader if its note is open", (t) => {
  const { model, chip, open } = live(t, "inline");
  assert.equal(chip.ariaExpanded, "false");
  chip.onclick();
  assert.deepEqual([chip.ariaExpanded, open.has("open")], ["true", true]);
  model.close();
  assert.deepEqual([chip.ariaExpanded, open.has("open")], ["false", false]);
});

test("the note as a field grows, takes the focus and folds, and says when the reader closes it", (t) => {
  const { model, chip, shut, log } = live(t, "field");
  chip.onclick();
  assert.deepEqual(log.splice(0), ["grow", "focus", "changed"]);
  shut.onclick({ detail: 2 });
  assert.equal(model.opened(), true);
  shut.onclick({ detail: 1 });
  assert.deepEqual(log.splice(0), ["fold", "changed", "left"]);
  chip.onclick();
  log.length = 0;
  model.close();
  assert.deepEqual(log, ["fold", "changed"]);
});

test("a new note in the open field keeps the focus of the reader, and takes it from nobody else", (t) => {
  const { chip, render, card, log } = live(t, "field");
  chip.onclick();
  for (const [held, said] of [[true, ["turn", "focus"]], [false, ["turn"]]]) {
    log.length = 0;
    card.contains = () => held;
    render();
    assert.deepEqual(log, said);
  }
});

test("Escape closes the note only when it floats", (t) => {
  for (const [form, closes] of [["field", true], ["inline", false]]) {
    const { model, chip } = live(t, form);
    assert.equal(model.escape(), false);
    chip.onclick();
    assert.equal(model.escape(), closes);
    assert.equal(model.opened(), !closes);
  }
});
