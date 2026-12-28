import { AWAITED, look } from "./kit.js";
import { line, number, round, text, tick } from "./pen.js";

const INKS = {
  dark: {
    tile: ["#c9ccd3", "#12151b", "#84878f"],
    grey: ["#858890", "#0f1116", "#5d6068"],
    envelope: ["#a9ecfb", "#04323f", "#2f9db5"],
    parcel: ["#d9b98c", "#8d6a40", "#fff8ec", "#3a2a14"],
    lost: ["#ff4d6a", "#4a0413", "#a3122c"],
    gap: ["#2a1026", "#ff6b84"],
    blank: "#e1e4eb",
    done: "#1fae7c",
    slot: ["#0e1015", "#757880", "#53565d"],
    ack: "#0b7350",
  },
  light: {
    tile: ["#ffffff", "#191b21", "#9599a1"],
    grey: ["#acafb4", "#1f2228", "#8d9096"],
    envelope: ["#1f4bd0", "#ffffff", "#a9c1ff"],
    parcel: ["#dcb98a", "#96703f", "#fffaf0", "#3a2a14"],
    lost: ["#ad0c31", "#ffffff", "#ffb3c2"],
    gap: ["#fff3f6", "#9c0a2e"],
    blank: "#ffffff",
    done: "#0f9f74",
    slot: ["#2d3036", "#74787f", "#94989f"],
    ack: "#086546",
  },
};
const WHITE = "#ffffff";
const SHADE = "rgba(32, 34, 40, 0.4)";

const check = (g, x, y, size, width, tall) => tick(g, x, y, size, WHITE, width, tall);

const flap = (g, x, y, w, h, colour, width) => line(g, [[x, y], [x + w / 2, y + h], [x + w, y]], colour, width);

const DRAW = {
  row(g, [w, h], ink, { n, message, open, awaited, sent, boxed }) {
    const [face, dark, soft] = sent ? ink.grey : ink.tile;
    const long = n > 9 ? 0.09 : 0;
    g.fillStyle = face;
    g.fillRect(0, 0, w, h);
    if (open) {
      const [colour, width, dashes, inset] = awaited ? [AWAITED, 34, [50, 30], 17] : [dark, 12, [30, 22], 10];
      g.strokeStyle = colour;
      g.lineWidth = width;
      g.setLineDash(dashes);
      round(g, inset, inset, w - 2 * inset, h - 2 * inset, 20);
      g.stroke();
      g.setLineDash([]);
    }
    number(g, n, w * (0.15 + long / 2), h * 0.5, 160, dark, { tall: 1.45, width: w * (0.21 + long) });
    if (!message) {
      g.fillStyle = soft;
      round(g, w * (0.34 + long), h * 0.27, w * (0.54 - long), h * 0.15, 12);
      g.fill();
      round(g, w * (0.34 + long), h * 0.58, w * (0.38 - long), h * 0.15, 12);
      g.fill();
      return;
    }
    const [x, y, across, up] = [w * ((boxed ? 0.28 : 0.36) + long), h * 0.17, w * ((boxed ? 0.34 : 0.5) - long), h * 0.66];
    round(g, x, y, across, up, 12);
    g.fillStyle = sent ? soft : ink.envelope[0];
    g.fill();
    g.strokeStyle = dark;
    g.lineWidth = 8;
    g.stroke();
    flap(g, x + 4, y + 6, across - 8, up * 0.52, sent ? dark : ink.envelope[1], 8);
    if (!boxed) return;
    round(g, w * 0.675, h * 0.13, w * 0.275, h * 0.74, 14);
    g.fillStyle = sent ? ink.done : ink.blank;
    g.fill();
    g.strokeStyle = sent ? ink.done : dark;
    g.lineWidth = 19;
    g.stroke();
    if (sent) check(g, w * 0.8125, h * 0.5, w * 0.316, 22, 1.3);
  },
  envelope(g, [w, h], ink, { n, lost }) {
    const [paper, dark, fold] = lost ? ink.lost : ink.envelope;
    g.fillStyle = paper;
    g.fillRect(0, 0, w, h);
    g.strokeStyle = fold;
    g.lineWidth = 16;
    round(g, 6, 6, w - 12, h - 12, 24);
    g.stroke();
    flap(g, 14, 16, w - 28, h * 0.33, dark, 13);
    number(g, n, w / 2, h * 0.7, 136, dark, { width: w * 0.6 });
  },
  twin(g, [w, h]) {
    g.strokeStyle = look.again;
    g.lineWidth = 34;
    round(g, 17, 17, w - 34, h - 34, 26);
    g.stroke();
  },
  check(g, [w, h], ink, { lost }) {
    g.fillStyle = lost ? ink.lost[0] : ink.done;
    g.fillRect(0, 0, w, h);
    g.strokeStyle = WHITE;
    g.lineWidth = 14;
    round(g, 7, 7, w - 14, h - 14, 26);
    g.stroke();
    check(g, w / 2, h / 2, w * 0.95, 24);
  },
  slot(g, [w, h], ink) {
    const [ground, words, edge] = ink.slot;
    g.fillStyle = ground;
    g.fillRect(0, 0, w, h);
    g.fillStyle = edge;
    g.fillRect(0, h - 6, w, 6);
    g.fillStyle = "rgba(0, 0, 0, 0.45)";
    g.fillRect(0, 0, w, 32);
    text(g, "ack", w / 2, h * 0.47, 132, words, { width: w * 0.8 });
  },
  ack(g, [w, h], ink) {
    g.fillStyle = ink.ack;
    g.fillRect(0, 0, w, h);
    g.strokeStyle = WHITE;
    g.lineWidth = 16;
    round(g, 8, 8, w - 16, h - 16, 20);
    g.stroke();
    text(g, "ack", w / 2, h * 0.47, 144, WHITE, { width: w * 0.8 });
  },
  parcel(g, [w, h], ink, { n, open, pulse }) {
    const [side, tape, patch, dark] = ink.parcel;
    g.fillStyle = side;
    g.fillRect(0, 0, w, h);
    g.fillStyle = tape;
    g.fillRect(w * 0.7, 0, w * 0.1, h);
    g.fillRect(w * 0.2, 0, w * 0.1, h * 0.26);
    g.fillStyle = patch;
    round(g, w * 0.07, h * 0.26, w * 0.36, h * 0.66, 16);
    g.fill();
    number(g, n, w * 0.25, h * 0.59, 164, dark, { width: w * 0.32 });
    if (!open && !pulse) return;
    if (open) {
      g.fillStyle = SHADE;
      g.fillRect(0, 0, w, h);
      g.setLineDash([40, 27]);
    }
    g.strokeStyle = WHITE;
    g.lineWidth = 18;
    g.globalAlpha = open ? 1 : pulse;
    for (const [x, across] of [[14, 228], [283, 215]]) {
      round(g, x, 14, across, h - 28, 12);
      g.stroke();
    }
  },
  gap(g, [w, h], ink, { n }) {
    const [ground, red] = ink.gap;
    g.fillStyle = ground;
    g.fillRect(0, 0, w, h);
    g.strokeStyle = red;
    g.lineWidth = 22;
    g.setLineDash([44, 30]);
    round(g, 14, 14, w - 28, h - 28, 22);
    g.stroke();
    g.setLineDash([]);
    number(g, n, w / 2, h / 2, 150, red, { width: w * 0.6 });
  },
};
const SIZES = { row: [448, 288], envelope: [320, 224], twin: [320, 224], check: [160, 160], slot: [320, 176], ack: [320, 176], parcel: [512, 256], gap: [256, 256] };

export const MARKS = { inks: INKS, sizes: SIZES, draw: DRAW };
