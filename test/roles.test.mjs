import assert from "node:assert/strict";
import { readdirSync, readFileSync } from "node:fs";
import { test } from "node:test";
import { HUES } from "../web/hues.js";
import "./three.mjs";
import { apart, contrast, hexes, oklch } from "./colour.mjs";

const { PAINTS } = await import("../web/desk-kit.js");
const { HERDS } = await import("../web/herd-marks.js");
const kit = await import("../web/kit.js");

const LESSONS = ["hues.css", "hues.js"];
const BLUE = {
  request: ["#5fe3ff", "#1d4ed8", "#dcf3f6", "#1f6bff", "#0046d1"],
  message: ["#a9ecfb", "#04323f", "#2f9db5", "#1f4bd0", "#a9c1ff"],
  query: ["#006e8c", "#a4dcea", "#2450c4"],
  time: ["#0a55a8", "#6fb4f0", "#1590d6", "#8fe8ff"],
  sky: ["#b5bdd5", "#b0bedc"],
};
const COPPER = [40, 60];
const APART = 11;
const web = new URL("../web/", import.meta.url);
const sheets = readdirSync(web).filter((name) => /\.(js|css)$/.test(name) && !LESSONS.includes(name));
const drawn = new Set(sheets.flatMap((name) => hexes(readFileSync(new URL(name, web), "utf8"))));
const hex = (number) => `#${number.toString(16).padStart(6, "0")}`;
const blue = (colour) => {
  const { chroma, hue } = oklch(colour);
  return chroma >= 0.016 && hue >= 190 && hue <= 290;
};

test("blue and cyan are only for what travels, for time and for the light of the sky", () => {
  assert.deepEqual([...drawn].filter(blue).sort(), Object.values(BLUE).flat().sort());
});

test("a wire and a contact are of one copper, and no state looks like it", () => {
  for (const theme of ["dark", "light"]) {
    kit.setTheme(theme);
    const states = [kit.look.loss, kit.look.harm, kit.look.again, hex(kit.look.cut)];
    for (const tone of [...Object.values(HUES).map((lesson) => lesson[theme].wire[0]), hex(PAINTS[theme].copper)]) {
      const { hue } = oklch(tone);
      assert.ok(hue >= COPPER[0] && hue <= COPPER[1], `${theme}: ${tone} has the hue ${hue.toFixed(0)}`);
      for (const state of states) assert.ok(apart(tone, state) >= APART, `${theme}: ${tone} is ${apart(tone, state).toFixed(1)} from ${state}`);
    }
  }
  kit.setTheme("dark");
});

test("the white shapes are the lightest thing of the light theme, and only there", () => {
  const white = (theme) => {
    kit.setTheme(theme);
    return oklch(hex(kit.look.ceramic[0])).lightness;
  };
  const [light, dark] = ["light", "dark"].map(white);
  for (const { light: ground } of Object.values(HUES)) assert.ok(light > oklch(ground.page).lightness);
  assert.ok(dark < 0.93);
});

test("a word on a query card has a contrast of 4.5 to 1", () => {
  for (const { ask: [paper, word] } of Object.values(HERDS.inks)) assert.ok(contrast(paper, word) >= 4.5);
});
