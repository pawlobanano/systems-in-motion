import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { framing } from "../web/layout.js";
import loadBalancing from "../web/lessons/load-balancing.js";

const read = (name) => readFileSync(new URL(`../web/${name}`, import.meta.url), "utf8");
const phoneMedia = read("index.html").match(/href="compact\.css" media="([^"]+)"/)[1];
const blockMedia = (mark) => read("compact.css").match(new RegExp(`@media ([^{]+)\\{[^@]*${mark}`))[1];

function matches(media, { width, height, pointer }) {
  const feature = (text) => {
    const [name, value] = text.replace(/[()]/g, "").split(":").map((part) => part.trim());
    if (name === "max-width") return width <= parseFloat(value);
    if (name === "min-width") return width >= parseFloat(value);
    if (name === "min-height") return height >= parseFloat(value);
    if (name === "max-height") return height <= parseFloat(value);
    if (name === "orientation") return (height >= width ? "portrait" : "landscape") === value;
    if (name === "pointer") return pointer === value;
    if (name === "min-aspect-ratio") {
      const [a, b] = value.split("/").map(Number);
      return width * b >= height * a;
    }
    throw new Error(`unknown media feature ${name}`);
  };
  return media.split(",").some((query) => query.trim().split(" and ").every(feature));
}

const mouse = (width, height) => ({ width, height, pointer: "fine" });
const touch = (width, height) => ({ width, height, pointer: "coarse" });

test("a window with a mouse narrower than 1040 px gets the phone layout upright and on its side", () => {
  for (const size of [mouse(1039, 800), mouse(700, 1000), mouse(900, 600), mouse(650, 500), mouse(400, 800)]) assert.equal(matches(phoneMedia, size), true, JSON.stringify(size));
});

test("a window with a mouse from 1040 px gets the wide layout", () => {
  for (const size of [mouse(1040, 800), mouse(1280, 800), mouse(1100, 500)]) assert.equal(matches(phoneMedia, size), false, JSON.stringify(size));
});

test("each touch screen gets the phone layout", () => {
  for (const size of [touch(412, 785), touch(785, 412), touch(768, 1024), touch(1024, 768), touch(1376, 958)]) assert.equal(matches(phoneMedia, size), true, JSON.stringify(size));
});

test("the text of the low panel does not scroll, and it keeps the room of the scrollbar", () => {
  const [, rules] = read("compact.css").match(/:root\[data-sheet="peek"\] \.caption[^{]*\.scroll \{([^}]*)\}/);
  assert.match(rules, /overflow-y: hidden;\s*scrollbar-gutter: stable;/);
});

test("only a phone on its side gets the turn message", () => {
  const turned = blockMedia("--turned: 1");
  assert.equal(matches(turned, touch(785, 412)), true);
  assert.equal(matches(turned, touch(1024, 768)), false);
  assert.equal(matches(turned, mouse(650, 500)), false);
  assert.equal(matches(turned, mouse(1000, 700)), false);
});

test("the card form of the phone layout is for a tablet and for a mouse from 700 px or in a landscape window", () => {
  const card = blockMedia("--measure");
  assert.equal(matches(card, mouse(700, 1000)), true);
  assert.equal(matches(card, mouse(650, 500)), true);
  assert.equal(matches(card, mouse(699, 900)), false);
  assert.equal(matches(card, touch(744, 1080)), true);
  assert.equal(matches(card, touch(1133, 690)), true);
  assert.equal(matches(card, touch(785, 412)), false);
  assert.equal(matches(card, touch(412, 785)), false);
});

test("the name of the present group stays at the top of the note, on the plain ground of the note", () => {
  const [, rule] = read("style.css").match(/\.model-note h2 \{([^}]+)\}/);
  for (const part of ["position: sticky", "top: 0", "z-index: 1", "background: var(--solid)"]) assert.ok(rule.includes(part), part);
});

test("the camera goes in one pace with servers that move to a new row", () => {
  for (const view of ["front", "iso"]) assert.equal(framing(loadBalancing.steps[1].scene, view).pace, 1.2);
});

test("a large monitor grows in one scale, and the boxes that a script places have no zoom", () => {
  const css = read("wide.css");
  const scale = [...css.matchAll(/--k: ([\d.]+)/g)].map(([, k]) => Number(k));
  assert.deepEqual(scale, [...scale].sort());
  assert.ok(scale[0] > 1 && scale.at(-1) <= 1.35);
  const [, zoomed] = css.match(/\}\n\n([^{}]+)\{\n  zoom: var\(--k\);/);
  for (const placed of [".hud", ".dock", ".hint", ".side", ".fit", ".hover-card", ".label", ".caption", ".model"]) assert.ok(!zoomed.split(/,?\s*\n/).includes(placed), placed);
});
