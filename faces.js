import * as THREE from "three";
import { BARRIERS } from "./barrier-marks.js";
import { CALLS } from "./calls-marks.js";
import { HERDS } from "./herd-marks.js";
import { look, theme } from "./kit.js";
import { MARKS } from "./marks.js";
import { number, round, text } from "./pen.js";
import { BOX, paint } from "./signs.js";

const INKS = {
  dark: {
    plate: ["#21242a", "#363940", "#ccd0d8", "#6e7178"],
    lit: ["#ffa53d", "#241300"],
    cell: ["#111419", "#eff2f7"],
  },
  light: {
    plate: ["#41444b", "#4a4d54", "#ffffff", "#979ba2"],
    lit: ["#f5a02c", "#241300"],
    cell: ["#2d3036", "#ffffff"],
  },
};
const SIZES = { name: [448, 126], table: [448, 736], board: [640, 256], asks: [512, 300], same: [BOX, BOX] };

const DRAW = {
  name(g, [w, h], ink, { label, longest }) {
    g.fillStyle = ink.plate[1];
    g.fillRect(0, 0, w, h);
    text(g, label, w / 2, h * 0.47, 88, ink.plate[2], { width: w * 0.92, longest });
  },
  table(g, [w, h], ink) {
    const [ground, , , line] = ink.plate;
    g.fillStyle = ground;
    g.fillRect(0, 0, w, h);
    g.strokeStyle = line;
    g.lineWidth = 6;
    g.setLineDash([20, 16]);
    for (const y of [0.212, 0.612]) {
      round(g, w * 0.055, h * y, w * 0.89, h * 0.355, 18);
      g.stroke();
    }
  },
  board(g, [w, h], ink, { label, numbers, lit, open, level, asked, pulse }) {
    const [ground, head, words, line] = ink.plate;
    g.fillStyle = ground;
    g.fillRect(0, 0, w, h);
    g.fillStyle = head;
    g.fillRect(0, 0, w, h * 0.36);
    text(g, label, w / 2, h * 0.19, 84, words, { width: w * 0.95, tall: 1.2 });
    for (let i = 0; i < 3; i++) {
      const writing = level > 0 && i === numbers.length;
      const n = writing ? open : numbers[i];
      const on = n !== undefined && n === lit;
      const x = w * (0.045 + i * 0.315);
      round(g, x, h * 0.44, w * 0.28, h * 0.48, 16);
      g.fillStyle = on ? ink.lit[0] : ink.cell[0];
      g.fill();
      g.strokeStyle = on ? "#ffffff" : line;
      g.lineWidth = on ? 10 : 4;
      g.stroke();
      const flash = (alpha, width) => {
        g.globalAlpha = alpha;
        g.strokeStyle = "#ffffff";
        g.lineWidth = width;
        g.stroke();
        g.globalAlpha = 1;
      };
      if (writing) g.setLineDash([26, 17]);
      if (writing) flash(level, 12);
      else if (pulse && i === numbers.length - 1) flash(pulse, 12);
      else if (asked) flash(0.9 * asked, 7);
      g.setLineDash([]);
      g.globalAlpha = writing ? 0.6 * level : 1;
      if (n !== undefined) number(g, n, x + w * 0.14, h * 0.68, 124, on ? ink.lit[1] : ink.cell[1], { width: w * 0.24 });
      g.globalAlpha = 1;
    }
  },
  asks(g, [w, h], ink, { label, last, rule, waits, flash }) {
    const [ground, head, words, line] = ink.plate;
    g.fillStyle = ground;
    g.fillRect(0, 0, w, h);
    g.fillStyle = head;
    g.fillRect(0, 0, w, h * 0.31);
    text(g, label, w / 2, h * 0.165, 80, words, { width: w * 0.92, tall: 1.2 });
    const cell = (x, across, fill, edge, width) => {
      round(g, w * x, h * 0.37, w * across, h * 0.57, 16);
      g.fillStyle = fill;
      g.fill();
      g.strokeStyle = edge;
      g.lineWidth = width;
      g.stroke();
    };
    const wide = 0.92 - 0.37 * rule;
    cell(0.04, wide, ink.cell[0], look.line, 9);
    g.globalAlpha = flash;
    cell(0.04, wide, look.line, "#ffffff", 9);
    g.globalAlpha = 1;
    number(g, `> ${last}`, w * (0.04 + wide / 2), h * 0.655, 124, ink.cell[flash > 0.5 ? 0 : 1], { width: w * (wide - 0.08), tall: 1.4 });
    const room = 0.37 * rule - 0.04;
    if (room <= 0) return;
    g.globalAlpha = rule;
    cell(0.96 - room, room, waits ? ink.lit[0] : ink.cell[0], waits ? "#ffffff" : line, waits ? 9 : 4);
    g.fillStyle = waits ? ink.lit[1] : line;
    for (const side of [-1, 1]) g.fillRect(w * (0.96 - room / 2 + side * room * 0.15 - room * 0.075), h * 0.49, w * room * 0.15, h * 0.33);
  },
  same(g) {
    paint(g, "same", { edge: "#ffffff", tint: look.again, glyph: "#ffffff" });
  },
};

const SETS = [{ inks: INKS, sizes: SIZES, draw: DRAW }, MARKS, CALLS, HERDS, BARRIERS];

function blank(material, size) {
  const canvas = document.createElement("canvas");
  [canvas.width, canvas.height] = size;
  const map = new THREE.CanvasTexture(canvas);
  map.colorSpace = THREE.SRGBColorSpace;
  map.anisotropy = 8;
  material.map = map;
  if (material.emissive) material.emissiveMap = map;
  material.needsUpdate = true;
  material.addEventListener("dispose", () => map.dispose());
}

export function wear(material, kind, facts = {}) {
  const face = `${theme}|${JSON.stringify(facts)}`;
  if (material.userData.face === face) return;
  material.userData.face = face;
  const { inks, sizes, draw } = SETS.find((set) => kind in set.draw);
  if (!material.map) blank(material, sizes[kind]);
  const pen = material.map.image.getContext("2d");
  pen.clearRect(0, 0, ...sizes[kind]);
  pen.save();
  draw[kind](pen, sizes[kind], inks[theme], facts);
  pen.restore();
  material.map.needsUpdate = true;
}
