import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import { raw } from "../web/film.js";
import { HUES } from "../web/hues.js";

const INPUT = [[0.59719, 0.35458, 0.04823], [0.076, 0.90834, 0.01566], [0.0284, 0.13383, 0.83777]];
const OUTPUT = [[1.60475, -0.53108, -0.07367], [-0.10208, 1.10813, -0.00605], [-0.00327, -0.07276, 1.07602]];
const product = (m, v) => m.map((row) => row[0] * v[0] + row[1] * v[1] + row[2] * v[2]);
const fit = (v) => (v * (v + 0.0245786) - 0.000090537) / (v * (0.983729 * v + 0.432951) + 0.238081);
const film = (colour, exposure) => product(OUTPUT, product(INPUT, colour.map((channel) => (channel * exposure) / 0.6)).map(fit)).map((channel) => Math.min(1, Math.max(0, channel)));
const linear = (hex) => [16, 8, 0].map((shift) => ((hex >> shift) & 255) / 255).map((channel) => (channel <= 0.04045 ? channel / 12.92 : ((channel + 0.055) / 1.055) ** 2.4));
const screen = (colour) => colour.map((channel) => Math.round(255 * (channel <= 0.0031308 ? 12.92 * channel : 1.055 * channel ** (1 / 2.4) - 0.055)));
const drawn = (hex, exposure) => screen(film(raw(linear(hex), exposure), exposure));

test("the film curve draws the raw colour of a colour in its range as that colour", () => {
  for (const hex of [0x434d66, 0xc5ccfa, 0x121726, 0x808080]) assert.deepEqual(drawn(hex, 0.95), screen(linear(hex)));
});

test("the scene can show the light page colour of each lesson, so it meets the page with no line", () => {
  for (const [id, { light }] of Object.entries(HUES)) {
    const page = parseInt(light.page.slice(1), 16);
    assert.deepEqual(drawn(page, 0.95), screen(linear(page)), id);
  }
});

test("the hoop stays under the limit of the bloom, so it throws no light on the state colours beside it", () => {
  const read = (name) => readFileSync(new URL(`../web/${name}`, import.meta.url), "utf8");
  const dark = read("world.js").split("dark: {")[1];
  const [limit, exposure] = [/bloom: \[[\d.]+, ([\d.]+)\]/, /exposure: ([\d.]+)/].map((form) => Number(dark.match(form)[1]));
  const [r, g, b] = raw(linear(parseInt(read("style.css").match(/--pick: #(\w{6})/)[1], 16)), exposure);
  assert.ok(0.2126 * r + 0.7152 * g + 0.0722 * b < limit);
});

test("the raw colour follows the exposure of the scene", () => {
  for (const exposure of [0.6, 1.4]) assert.deepEqual(drawn(0x434d66, exposure), [0x43, 0x4d, 0x66]);
  assert.ok(raw(linear(0x434d66), 0.6)[2] > raw(linear(0x434d66), 1.4)[2]);
});

test("a colour too vivid for the film curve gets the raw colour of its nearest darker shade, with no channel under zero", () => {
  const inverse = raw(linear(0x7c8cff), 0.95);
  assert.ok(Math.min(...inverse) >= 0);
  const shade = screen(film(inverse, 0.95));
  for (const [i, channel] of [0x7c, 0x8c, 0xff].entries()) assert.ok(channel - shade[i] >= 0 && channel - shade[i] <= 5, `channel ${i} is ${shade[i]}`);
});

test("the film curve draws the raw colour of any colour as that colour or a darker shade of it", () => {
  const steps = [0, 0.25, 0.5, 0.75, 1];
  for (const r of steps) for (const g of steps) for (const b of [0.1, ...steps.slice(1)]) {
    const colour = [r, g, b];
    const shade = film(raw(colour, 0.95), 0.95);
    const share = Math.max(...shade) / Math.max(...colour);
    assert.ok(share <= 1 + 1e-6);
    for (const [i, channel] of colour.entries()) assert.ok(Math.abs(shade[i] - channel * share) < 1e-4, `${colour} is ${shade}`);
  }
});
