import { AWAITED } from "./kit.js";
import { cross, line, number, round, shop, tick, truck } from "./pen.js";

const INKS = {
  dark: {
    tile: ["#c9ccd3", "#12151b", "#84878f"],
    grey: ["#94979f", "#0f1116", "#c9ccd3"],
    lost: "#a81c38",
    done: "#075c41",
    bar: ["#5fe3ff", "#26282f", "#686b73"],
    plate: ["#21242a", "#6e7178", "#ccd0d8", "#363940"],
    cell: "#111419",
    clock: "#5fe3ff",
  },
  light: {
    tile: ["#ffffff", "#191b21", "#9599a1"],
    grey: ["#acafb4", "#1f2228", "#f4f5f8"],
    lost: "#b80c34",
    done: "#04603f",
    bar: ["#0a55a8", "#e2e5eb", "#8d9198"],
    plate: ["#41444b", "#979ba2", "#ffffff", "#4a4d54"],
    cell: "#2d3036",
    clock: "#6fb4f0",
  },
};
const WHITE = "#ffffff";

const turn = (g, w) => {
  g.translate(w, 0);
  g.scale(-1, 1);
};

const DRAW = {
  price(g, [w, h], ink, { face, trial }) {
    const [paper, dark, soft] = face === "backup" ? ink.grey : ink.tile;
    const tag = (inset) => {
      g.beginPath();
      g.moveTo(inset, inset);
      g.lineTo(w * 0.82 - inset * 0.4, inset);
      g.lineTo(w - inset * 1.3, h / 2);
      g.lineTo(w * 0.82 - inset * 0.4, h - inset);
      g.lineTo(inset, h - inset);
      g.closePath();
      g.stroke();
    };
    g.fillStyle = paper;
    g.fillRect(0, 0, w, h);
    const edge = (colour, wide, inset = wide / 2) => {
      g.strokeStyle = colour;
      g.lineWidth = wide;
      tag(inset);
    };
    if (trial) g.setLineDash([62, 40]);
    edge(trial ? AWAITED : soft, trial ? 36 : 16);
    g.setLineDash([]);
    if (face === "backup") edge(dark, 14, 21);
    g.fillStyle = dark;
    g.beginPath();
    g.arc(w * 0.88, h / 2, 19, 0, 2 * Math.PI);
    g.fill();
    if (face === "ask") return number(g, "?", w * 0.43, h / 2, 290, dark);
    turn(g, w);
    if (face === "real") {
      g.fillStyle = ink.plate[3];
      g.fillRect(w * 0.2, 16, w * 0.36, h - 32);
      truck(g, w * 0.375, h / 2, 128, WHITE);
      number(g, 14, w * 0.765, h / 2, 190, dark, { width: w * 0.36, tall: 1.2 });
    } else {
      shop(g, w * 0.36, h / 2, 128, dark, paper);
      number(g, 20, w * 0.735, h / 2, 190, dark, { width: w * 0.35, tall: 1.2 });
    }
    turn(g, w);
  },
  status(g, [w, h], ink, { face }) {
    const [paper, dark, soft] = ink.tile;
    g.fillStyle = paper;
    g.fillRect(0, 0, w, h);
    g.beginPath();
    g.arc(w / 2, h / 2, w / 2 - 8, 0, 2 * Math.PI);
    g.strokeStyle = soft;
    g.lineWidth = 16;
    g.stroke();
    if (face === "status") {
      turn(g, w);
      g.fillStyle = ink.done;
      g.beginPath();
      g.arc(w / 2, h / 2, w * 0.36, 0, 2 * Math.PI);
      g.fill();
      return tick(g, w / 2, h / 2, w * 0.62, WHITE, 30);
    }
    for (const [y, x0, x1] of [[0.34, 0.33, 0.67], [0.5, 0.27, 0.73], [0.66, 0.33, 0.56]]) line(g, [[w * x0, h * y], [w * x1, h * y]], dark, 24);
  },
  bar(g, [w, h], ink, { left }) {
    const [full, track, edge] = ink.bar;
    g.fillStyle = track;
    g.fillRect(0, 0, w, h);
    g.fillStyle = full;
    g.fillRect(0, 0, w * left, h);
    g.strokeStyle = edge;
    g.lineWidth = 12;
    g.strokeRect(6, 6, w - 12, h - 12);
  },
  result(g, [w, h], ink, { good }) {
    g.fillStyle = good ? ink.tile[0] : ink.lost;
    g.fillRect(0, 0, w, h);
    if (good) tick(g, w / 2, h / 2, w * 0.95, ink.done, 28);
    else cross(g, w / 2, h / 2, w * 0.5, ink.tile[0], 28);
  },
  results(g, [w, h], ink, { row, shift, flash, clock, trial, sign }) {
    const [ground, edge, bright] = ink.plate;
    const size = h * 0.6;
    const middle = h / 2;
    const place = (i) => w * (0.095 + 0.185 * i);
    g.fillStyle = ground;
    g.fillRect(0, 0, w, h);
    for (let i = 0; i < 4; i++) {
      round(g, place(i) - size / 2, middle - size / 2, size, size, 18);
      g.fillStyle = ink.cell;
      g.fill();
      g.strokeStyle = edge;
      g.lineWidth = 5;
      g.stroke();
    }
    row.forEach((good, i) => {
      const x = place(i - shift);
      g.globalAlpha = i - shift < 0 ? 1 - shift : 1;
      round(g, x - size / 2, middle - size / 2, size, size, 18);
      g.fillStyle = good ? ink.tile[0] : ink.lost;
      g.fill();
      if (good) tick(g, x, middle, size * 0.95, ink.done, 24);
      else cross(g, x, middle, size * 0.46, ink.tile[0], 24);
      if (!good && flash) {
        g.globalAlpha = flash;
        g.strokeStyle = WHITE;
        g.lineWidth = 14;
        round(g, x - size / 2, middle - size / 2, size, size, 18);
        g.stroke();
      }
      g.globalAlpha = 1;
    });
    const x = w * 0.885;
    const r = h * 0.35;
    const circle = (radius) => {
      g.beginPath();
      g.arc(x, middle, radius, 0, 2 * Math.PI);
    };
    circle(r);
    g.fillStyle = sign === null ? ink.cell : sign ? ink.tile[0] : ink.lost;
    g.fill();
    if (clock) {
      g.beginPath();
      g.moveTo(x, middle);
      g.arc(x, middle, r, -Math.PI / 2 - clock * 2 * Math.PI, -Math.PI / 2);
      g.fillStyle = ink.clock;
      g.fill();
    }
    circle(r);
    g.strokeStyle = trial ? AWAITED : clock === null ? edge : bright;
    g.lineWidth = trial ? 20 : clock === null ? 5 : 9;
    if (trial) g.setLineDash([34, 22]);
    g.stroke();
    g.setLineDash([]);
    if (sign === null) return;
    if (sign) tick(g, x, middle, r * 1.4, ink.done, 26);
    else cross(g, x, middle, r * 0.75, ink.tile[0], 26);
  },
  truck(g, [w, h], ink) {
    g.fillStyle = ink.plate[3];
    g.fillRect(0, 0, w, h);
    truck(g, w / 2, h / 2, 190, ink.plate[2]);
  },
};
const SIZES = { price: [480, 320], status: [320, 320], bar: [480, 70], result: [160, 160], results: [896, 256], truck: [408, 240] };

export const CALLS = { inks: INKS, sizes: SIZES, draw: DRAW };
