import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import { lessons } from "./lessons.mjs";
import { BOX, markup, paint } from "../web/signs.js";

const NAMES = ["ping", "fail", "rejected", "same", "doubled"];
const KEYS = ["row", "msg", "waits", "sent", "again", "lost", "open", "ack", "line", "pause"];

const record = (name, colours) => {
  const shapes = [];
  let path = [];
  const g = {
    clearRect() {},
    beginPath() {
      path = [];
    },
    arc(x, y, r) {
      path.push(["circle", x, y, r]);
    },
    moveTo(x, y) {
      path.push(["move", x, y]);
    },
    lineTo(x, y) {
      path.push(["line", x, y]);
    },
    fill() {
      shapes.push({ path, colour: this.fillStyle, width: 0 });
    },
    stroke() {
      shapes.push({ path, colour: this.strokeStyle, width: this.lineWidth, cap: this.lineCap });
    },
  };
  paint(g, name, colours);
  return shapes;
};

const parse = (svg) =>
  [...svg.matchAll(/<(circle|path) ([^>]*)\/>/g)].map(([, tag, attrs]) => {
    const get = (key) => attrs.match(new RegExp(`(?:^| )${key}="([^"]*)"`))?.[1];
    const style = get("style").match(/^(fill|stroke): (.*)$/);
    const width = style[1] === "stroke" ? Number(get("stroke-width")) : 0;
    if (tag === "circle") return { path: [["circle", Number(get("cx")), Number(get("cy")), Number(get("r"))]], colour: style[2], width };
    const path = [...get("d").matchAll(/([ML])(-?[\d.]+) (-?[\d.]+)/g)].map(([, op, x, y]) => [op === "M" ? "move" : "line", Number(x), Number(y)]);
    return { path, colour: style[2], width, cap: get("stroke-linecap") };
  });

const close = (a, b) => Math.abs(a - b) < 0.001;

test("the legend mark draws the same shapes in the same order as the sprite", () => {
  for (const name of NAMES) {
    const sprite = record(name, { tint: "var(--sign-tint)", edge: "var(--sign-edge)", glyph: "var(--sign-glyph)", rim: "var(--sign-rim)" });
    const mark = parse(markup(name));
    assert.equal(mark.length, sprite.length, name);
    sprite.forEach((shape, i) => {
      assert.equal(mark[i].colour, shape.colour, `${name} ${i}`);
      assert.ok(close(mark[i].width, shape.width), `${name} ${i} width`);
      assert.equal(mark[i].path.length, shape.path.length, `${name} ${i}`);
      shape.path.forEach((step, k) => {
        assert.equal(mark[i].path[k][0], step[0]);
        step.slice(1).forEach((v, j) => assert.ok(close(mark[i].path[k][j + 1], v), `${name} ${i} ${k}`));
      });
      if (shape.path[0][0] !== "circle") assert.equal(mark[i].cap, shape.cap);
    });
  }
});

test("the view box of a mark is centred and holds the whole sign", () => {
  for (const name of NAMES) {
    const svg = markup(name);
    const [x, y, w, h] = svg.match(/viewBox="([^"]*)"/)[1].split(" ").map(Number);
    assert.ok(close(x + w / 2, BOX / 2) && close(y + h / 2, BOX / 2) && close(w, h), name);
    const reach = Math.max(...record(name, {}).filter((s) => s.path[0][0] === "circle").map((s) => s.path[0][3] + s.width / 2));
    assert.ok(close(reach, w / 2), name);
  }
});

test("every colour of a mark comes from a theme variable", () => {
  for (const name of NAMES) for (const { colour } of parse(markup(name))) assert.match(colour, /^var\(--sign-[a-z]+\)$/, name);
});

test("a kind with no painted sign has no mark", () => {
  for (const kind of ["req", "queue"]) assert.equal(markup(kind), "");
});

test("each mark of a story has one size, holds its shapes and takes its colours from the theme", () => {
  const boxes = new Set();
  for (const name of KEYS) {
    const svg = markup(name);
    const view = svg.match(/viewBox="([^"]*)"/)[1];
    boxes.add(view);
    const [left, top, width, height] = view.split(" ").map(Number);
    for (const [, x, y, w, h] of svg.matchAll(/<rect x="([^"]*)" y="([^"]*)" width="([^"]*)" height="([^"]*)"/g)) {
      assert.ok(Number(x) >= left && Number(y) >= top && Number(x) + Number(w) <= left + width && Number(y) + Number(h) <= top + height, name);
    }
    for (const [, colour] of svg.matchAll(/style="(?:fill|stroke): ([^"]*)"/g)) assert.match(colour, /^var\(--sign-[a-z]+\)$/, name);
  }
  assert.equal(boxes.size, 1);
});

test("the sign of the ack has its word", () => {
  assert.match(markup("ack"), /<text [^>]*>ack<\/text>/);
});

test("the sign of an open transaction has a dashed edge, and the sign of a saved row has not", () => {
  assert.deepEqual(["open", "row"].map((name) => markup(name).includes("stroke-dasharray")), [true, false]);
});

test("each layered mark of a legend has its colours in the style sheet", () => {
  const css = readFileSync(new URL("../web/style.css", import.meta.url), "utf8");
  const told = [...css.matchAll(/([^{}]*)\{[^}]*--sign-/g)].map(([, selector]) => selector).join(" ");
  const names = lessons.flatMap(({ steps }) => steps.flatMap(({ scene }) => (scene.calls ?? scene.story ?? scene.herd ?? scene.barrier)?.legend ?? []));
  for (const name of [...names, "limit"]) if (markup(name).includes("--sign-")) assert.match(told, new RegExp(`\\.key.*\\.${name}\\b`), name);
});
