import { HERDS } from "./herd-marks.js";
import { MARKS } from "./marks.js";
import { cross, line, number, round } from "./pen.js";

const INKS = Object.fromEntries(Object.entries(HERDS.inks).map(([theme, ink]) => [theme, { ...ink, letter: MARKS.inks[theme].envelope, grey: MARKS.inks[theme].grey, wrong: MARKS.inks[theme].lost }]));

const sheet = (g, [w, h], [ground, , edge], wide) => {
  g.fillStyle = ground;
  g.fillRect(0, 0, w, h);
  g.strokeStyle = edge;
  g.lineWidth = wide;
  round(g, wide / 2, wide / 2, w - wide, h - wide, 10);
  g.stroke();
};

function plaque(g, [w, h], ink, { word }) {
  const [ground, dark, edge] = ink.tile;
  sheet(g, [w, h], [ground, dark, edge], 12);
  number(g, word, w / 2, h / 2, 150, dark, { width: w * 0.86 });
}

const DRAW = {
  tongue(g, [w, h], ink, { tongue }) {
    const [ground, words, edge] = ink.ask;
    g.fillStyle = ground;
    g.fillRect(0, 0, w, h);
    g.strokeStyle = edge;
    g.lineWidth = 22;
    if (tongue === "EN") {
      g.beginPath();
      g.moveTo(11, h - 11);
      g.lineTo(11, w / 2);
      g.arc(w / 2, w / 2, w / 2 - 11, Math.PI, 0);
      g.lineTo(w - 11, h - 11);
      g.closePath();
      g.stroke();
    } else g.strokeRect(11, 11, w - 22, h - 22);
    number(g, "?", w / 2, h * 0.8, 110, words);
    number(g, tongue, w / 2, h * 0.43, 200, words, { width: w * 0.8 });
  },
  letter(g, [w, h], ink) {
    const [paper, dark, fold] = ink.letter;
    sheet(g, [w, h], [paper, dark, fold], 20);
    line(g, [[26, 30], [w / 2, h * 0.58], [w - 26, 30]], dark, 20);
  },
  refusal(g, size, ink, { word }) {
    const [w, h] = size;
    const [paper, dark, edge] = word === "✕" ? ink.wrong : ink.grey;
    sheet(g, size, [paper, dark, edge], 14);
    if (word === "✕") return cross(g, w / 2, h / 2, w * 0.5, dark, 46);
    number(g, word, w / 2, h / 2, 190, dark, { width: w * 0.84 });
  },
  hold(g, [w, h], ink, { left }) {
    g.fillStyle = ink.track;
    g.fillRect(0, 0, w, h);
    g.fillStyle = ink.bar[0];
    g.fillRect(0, 0, w * left, h);
  },
  plaque,
  pair: plaque,
  tally(g, [w, h], ink, { word }) {
    const [ground, edge, words] = ink.plate;
    sheet(g, [w, h], [ground, words, edge], 10);
    number(g, word, w / 2, h / 2, 170, words, { width: w * 0.86 });
  },
};
const SIZES = { tongue: [336, 384], letter: [320, 224], refusal: [336, 384], plaque: [330, 205], pair: [550, 205], tally: [448, 224], hold: [448, 126] };

export const BARRIERS = { inks: INKS, sizes: SIZES, draw: DRAW };
