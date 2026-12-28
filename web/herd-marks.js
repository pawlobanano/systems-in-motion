import { Color } from "three";
import { CALLS } from "./calls-marks.js";
import { look } from "./kit.js";
import { MARKS } from "./marks.js";
import { cart, number, tick } from "./pen.js";
import { STAND, STEP, STEPS, TALL, WIDE } from "./podium.js";

const HATCH = { dark: "#ffa53d", light: "#b45309" };
const TRACK = { dark: "#1a1c22", light: "#e8ebf0" };
const ASK = { dark: ["#006e8c", "#f3f5fb", "#a4dcea"], light: ["#2450c4", "#ffffff", "#a9c1ff"] };
const SOLID = {
  dark: { fresh: ["#d1d4da", "#12151b", "#babec5", "#92969e"], old: ["#84878f", "#0c0e12", "#878b92", "#5a5e65"] },
  light: { fresh: ["#ffffff", "#191b21", "#ffffff", "#babdc3"], old: ["#8c8f95", "#191c22", "#a8abb0", "#74777e"] },
};
const INKS = Object.fromEntries(Object.entries(TRACK).map(([theme, track]) => [theme, { ...CALLS.inks[theme], slot: MARKS.inks[theme].slot, hatch: HATCH[theme], track, ask: ASK[theme], solid: SOLID[theme] }]));
const WHITE = "#ffffff";

const mix = (from, to, k) => new Color(from).lerp(new Color(to), k).getStyle();

function outline(g, [w, h], colour, wide, size = 1) {
  const at = (x, y) => [w * (0.5 + (size * x) / WIDE), h * (1 - 0.3 * (1 - size) - (size * y) / TALL)];
  const [left, right, foot] = [-WIDE / 2 + 0.09, WIDE / 2 - 0.09, 0.1];
  const [[one, low], [two, high], [three, least]] = STEPS;
  const [a, b, c, d] = [one - STEP / 2, two - STEP / 2, two + STEP / 2, three + STEP / 2];
  g.strokeStyle = colour;
  g.lineWidth = wide;
  g.lineJoin = "round";
  g.setLineDash([wide * 2.6, wide * 1.7]);
  g.beginPath();
  for (const point of [[left, foot], [left, STAND], [a, STAND], [a, STAND + low], [b, STAND + low], [b, STAND + high], [c, STAND + high], [c, STAND + least], [d, STAND + least], [d, STAND], [right, STAND], [right, foot]]) g.lineTo(...at(...point));
  g.closePath();
  g.stroke();
  g.setLineDash([]);
}

const paper = (g, [w, h], [ground, , edge], wide = 14) => {
  g.fillStyle = ground;
  g.fillRect(0, 0, w, h);
  g.strokeStyle = edge;
  g.lineWidth = wide;
  g.strokeRect(wide / 2, wide / 2, w - wide, h - wide);
};

const DRAW = {
  ask(g, [w, h], ink) {
    paper(g, [w, h], ink.ask, 11);
    outline(g, [w, h], ink.ask[1], 10, 0.8);
    number(g, "?", w * 0.79, h * 0.27, 142, ink.ask[1]);
  },
  podium(g, [w, h], ink, { name, old = 0, lit = 1 }) {
    const [front, dark, top, side] = ink.solid.fresh.map((colour, i) => mix(colour, ink.solid.old[i], old));
    g.fillStyle = front;
    g.fillRect(0, 0, w, h);
    g.fillStyle = side;
    g.fillRect(0, 0, w * 0.16, h * 0.18);
    g.fillStyle = top;
    g.fillRect(w * 0.84, 0, w * 0.16, h * 0.18);
    STEPS.forEach(([x, tall], i) => number(g, [2, 1, 3][i], w * (0.5 + x / WIDE), h * (1 - (STAND + tall - 0.26) / TALL), 104, dark));
    g.fillStyle = mix(side, front, lit);
    g.fillRect(0, h * (1 - STAND / TALL), w, h);
    if (!name) return;
    g.globalAlpha = lit;
    number(g, name, w / 2, h * (1 - 0.2 / TALL), 140, dark, { width: w * 0.8 });
  },
  own(g, [w, h], ink, { face, name }) {
    const asks = face === "ask";
    paper(g, [w, h], asks ? ink.ask : ink.tile);
    if (asks) return number(g, `${name}?`, w / 2, h / 2, 270, ink.ask[1], { width: w * 0.86 });
    number(g, name, w * 0.34, h / 2, 230, ink.tile[1], { width: w * 0.5 });
    g.fillStyle = ink.done;
    g.beginPath();
    g.arc(w * 0.79, h / 2, w * 0.16, 0, 2 * Math.PI);
    g.fill();
    tick(g, w * 0.79, h / 2, w * 0.28, WHITE, 26);
  },
  order(g, [w, h], ink, { face, late = 0 }) {
    const [ground, dark, soft] = ink.tile;
    g.fillStyle = ground;
    g.fillRect(0, 0, w, h);
    g.lineWidth = 16 + 24 * late;
    g.strokeStyle = mix(soft, look.loss, late);
    g.beginPath();
    g.arc(w / 2, h / 2, w / 2 - g.lineWidth / 2, 0, 2 * Math.PI);
    g.stroke();
    if (face === "ask") return cart(g, w / 2, h / 2, 190, dark);
    g.fillStyle = ink.done;
    g.beginPath();
    g.arc(w / 2, h / 2, w * 0.36, 0, 2 * Math.PI);
    g.fill();
    tick(g, w / 2, h / 2, w * 0.62, WHITE, 30);
  },
  gone(g, size, ink) {
    outline(g, size, ink.slot[1], 10);
  },
  wait(g, [w, h], ink, { wait, left }) {
    g.fillStyle = ink.track;
    g.fillRect(0, 0, w * wait, h);
    g.fillStyle = ink.bar[0];
    g.fillRect(0, 0, w * left, h);
  },
  life(g, [w, h], ink, { life, spare, long }) {
    const [full, track] = ink.bar;
    const half = spare === null ? 0 : w / 2;
    g.fillStyle = track;
    g.fillRect(0, 0, w, h);
    g.fillStyle = full;
    g.fillRect(half, 0, (w - half) * life, h);
    if (!spare) return;
    g.beginPath();
    g.rect(0, 0, half * spare, h);
    g.clip();
    g.fillStyle = ink.hatch;
    const pitch = (2 * w) / long;
    for (let x = -h; x < half; x += pitch) {
      g.beginPath();
      for (const [dx, y] of [[0, h], [pitch * 0.55, h], [pitch * 0.55 + h * 0.6, 0], [h * 0.6, 0]]) g.lineTo(x + dx, y);
      g.fill();
    }
  },
};
const SIZES = { ask: [336, 384], podium: [448, 512], own: [448, 322], order: [320, 320], gone: [448, 512], wait: [448, 188], life: [768, 140] };

export const HERDS = { inks: INKS, sizes: SIZES, draw: DRAW };
