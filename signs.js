export const BOX = 128;

const C = BOX / 2;
const LINE = 0.18 * BOX;
const RIM = 0.05 * BOX;
const RING = C - 1 - RIM - LINE / 2;
const FIXED = { rim: "rgba(0, 0, 0, 0.45)" };

const disc = (cross) => ({
  reach: 58,
  layers: [
    { colour: "edge", circle: 58 },
    { colour: "tint", circle: 50 },
    { colour: "glyph", width: 13, lines: cross },
  ],
});

const WIDE = [72, 58];
const envelope = [
  { colour: "paper", box: [-70, -48, 140, 96, 12] },
  { colour: "ink", width: 12, lines: [[-60, -36, 0, 12], [0, 12, 60, -36]] },
];
const cross = disc([
  [-18, -18, 18, 18],
  [18, -18, -18, 18],
]);

const refused = disc([[-24, 0, 24, 0]]);

const equal = disc([
  [-22, -12, 22, -12],
  [-22, 12, 22, 12],
]);

const late = {
  reach: WIDE,
  layers: [
    { colour: "edge", width: 76, lines: [[-26, 0, 26, 0]] },
    { colour: "tint", width: 60, lines: [[-26, 0, 26, 0]] },
    { colour: "glyph", width: 17, lines: [[-28, 0, -27.9, 0], [0, 0, 0.1, 0], [27.9, 0, 28, 0]] },
  ],
};

const ask = {
  reach: WIDE,
  layers: [
    { colour: "paper", box: [-50, -56, 100, 112, 8] },
    { colour: "edge", box: [-50, -56, 100, 112, 8], width: 6 },
    { colour: "ink", width: 7, dash: "12 8", shape: "M-40 44V8H-17V-22H5V18H28V44Z" },
    { colour: "ink", word: "?", at: [27, -24], size: 62 },
  ],
};
const flat = (tint) => ({
  reach: WIDE,
  layers: [
    { colour: "paper", box: [-70, tint.y, 140, 30, 4] },
    { colour: "tint", box: [-70, tint.y, tint.long, 30, 4] },
    { colour: "edge", width: 6, box: [-70, tint.y, 140, 30, 4] },
  ],
});
const small = (x) => ({ colour: "ink", box: [x, -44, 40, 48, 5] });

const SIGNS = {
  ping: {
    reach: C - 1,
    layers: [
      { colour: "rim", circle: RING, width: LINE + 2 * RIM },
      { colour: "tint", circle: RING, width: LINE },
    ],
  },
  fail: cross,
  rejected: refused,
  refused,
  late,
  tardy: late,
  same: equal,
  doubled: equal,
  hung: disc([
    [0, -26, 0, 0],
    [0, 0, 19, 11],
  ]),
  row: {
    reach: WIDE,
    layers: [
      { colour: "paper", box: [-66, -42, 132, 84, 14] },
      { colour: "ink", width: 12, lines: [[-42, -18, -42, 18], [-14, -14, 44, -14], [-14, 14, 22, 14]] },
      { colour: "edge", width: 8, box: [-66, -42, 132, 84, 14] },
    ],
  },
  msg: { reach: WIDE, layers: envelope },
  waits: {
    reach: WIDE,
    layers: [
      { colour: "paper", box: [-46, -46, 92, 92, 16] },
      { colour: "edge", width: 14, box: [-46, -46, 92, 92, 16] },
    ],
  },
  sent: {
    reach: WIDE,
    layers: [
      { colour: "paper", box: [-48, -48, 96, 96, 16] },
      { colour: "ink", width: 15, lines: [[-24, 2, -7, 20], [-7, 20, 25, -18]] },
    ],
  },
  again: {
    reach: WIDE,
    layers: [
      ...envelope,
      { colour: "tint", circle: 36, at: [36, -20] },
      { colour: "glyph", width: 10, lines: [[20, -29, 52, -29], [20, -11, 52, -11]] },
    ],
  },
  lost: { reach: WIDE, layers: cross.layers },
  open: {
    reach: WIDE,
    layers: [
      { colour: "paper", box: [-70, -48, 140, 96, 14] },
      { colour: "edge", width: 12, dash: "21 16.6", box: [-55, -33, 110, 66, 8] },
    ],
  },
  price: {
    reach: WIDE,
    layers: [
      { colour: "paper", shape: "M-68 -44H42L68 0L42 44H-68Z" },
      { colour: "edge", width: 8, shape: "M-68 -44H42L68 0L42 44H-68Z" },
      { colour: "ink", circle: 8, at: [46, 0] },
      { colour: "ink", word: "?", at: [-16, 0], size: 84 },
    ],
  },
  status: {
    reach: WIDE,
    layers: [
      { colour: "paper", circle: 54 },
      { colour: "edge", circle: 54, width: 8 },
      { colour: "ink", width: 11, lines: [[-20, -20, 20, -20], [-28, 1, 28, 1], [-20, 22, 8, 22]] },
    ],
  },
  timeout: {
    reach: WIDE,
    layers: [
      { colour: "paper", box: [-70, -18, 140, 36, 6] },
      { colour: "tint", box: [-70, -18, 84, 36, 6] },
      { colour: "edge", width: 6, box: [-70, -18, 140, 36, 6] },
    ],
  },
  backup: {
    reach: WIDE,
    layers: [
      { colour: "paper", shape: "M68 -44H-42L-68 0L-42 44H68Z" },
      { colour: "ink", width: 11, shape: "M63 -39H-39L-62 0L-39 39H63Z" },
      { colour: "ink", shape: "M-14 -24H34L44 1A8.5 8.5 0 0 1 27 1A8.5 8.5 0 0 1 10 1A8.5 8.5 0 0 1 -7 1A8.5 8.5 0 0 1 -24 1Z" },
      { colour: "ink", width: 8, lines: [[-14, 10, -14, 24], [-14, 24, 34, 24], [34, 24, 34, 10]] },
    ],
  },
  expired: cross,
  limit: { reach: WIDE, layers: [{ colour: "paper", circle: 46 }, { colour: "edge", circle: 46, width: 16 }, { colour: "ink", circle: 55, width: 5 }, { colour: "tint", circle: 23 }] },
  clock: { reach: WIDE, layers: [{ colour: "paper", circle: 54 }, { colour: "tint", shape: "M0 0L0 -54A54 54 0 1 0 51.4 16.7Z" }, { colour: "edge", circle: 54, width: 7 }] },
  trial: { reach: WIDE, layers: [{ colour: "paper", circle: 50 }, { colour: "tint", circle: 48, width: 14, dash: "30 20.3" }] },
  ack: { reach: WIDE, layers: [{ colour: "tint", box: [-70, -44, 140, 88, 14] }, { colour: "glyph", word: "ack" }] },
  ask,
  wants: ask,
  told: { reach: WIDE, layers: envelope },
  broken: cross,
  guards: {
    reach: WIDE,
    layers: [
      { colour: "tint", shape: "M-52 8H52L70 46H-70Z" },
      { colour: "paper", box: [-70, -42, 140, 26, 3] },
      { colour: "ink", box: [-42, -42, 28, 26, 0] },
      { colour: "ink", box: [14, -42, 28, 26, 0] },
      { colour: "edge", width: 5, box: [-70, -42, 140, 26, 3] },
    ],
  },
  rest: {
    reach: WIDE,
    layers: [
      { colour: "edge", box: [-70, -28, 140, 56, 6] },
      { colour: "paper", box: [-58, -14, 116, 28, 2] },
      { colour: "tint", box: [-58, -14, 70, 28, 2] },
    ],
  },
  tongue: {
    reach: WIDE,
    layers: [
      { colour: "paper", box: [-68, -46, 60, 92, 3] },
      { colour: "edge", width: 6, box: [-68, -46, 60, 92, 3] },
      { colour: "ink", word: "PL", at: [-38, 0], size: 40 },
      { colour: "paper", shape: "M8 46V-16A30 30 0 0 1 68 -16V46Z" },
      { colour: "edge", width: 6, shape: "M8 46V-16A30 30 0 0 1 68 -16V46Z" },
      { colour: "ink", word: "EN", at: [38, 2], size: 40 },
    ],
  },
  plate: {
    reach: WIDE,
    layers: [
      { colour: "paper", box: [-70, -31, 140, 62, 6] },
      { colour: "edge", width: 6, box: [-70, -31, 140, 62, 6] },
      { colour: "ink", word: "PL+EN", at: [0, 0], size: 40 },
    ],
  },
  count: {
    reach: WIDE,
    layers: [
      { colour: "paper", box: [-70, -38, 140, 76, 8] },
      { colour: "edge", width: 6, box: [-70, -38, 140, 76, 8] },
      { colour: "ink", word: "2/2", size: 60 },
    ],
  },
  turned: {
    reach: WIDE,
    layers: [
      { colour: "paper", box: [-60, -50, 120, 100, 8] },
      { colour: "edge", width: 6, box: [-60, -50, 120, 100, 8] },
      { colour: "ink", word: "503", size: 58 },
    ],
  },
  hold: { reach: WIDE, layers: [small(-20), ...flat({ y: 18, long: 80 }).layers] },
  patience: { reach: WIDE, layers: [small(-68), small(28), ...flat({ y: 18, long: 80 }).layers] },
  stale: { reach: WIDE, layers: [[-42, -2, 26, 32], [-13, -44, 26, 74], [16, 12, 26, 18], [-52, 34, 104, 20]].map(([x, y, w, h]) => ({ colour: "paper", box: [x, y, w, h, 3] })) },
  order: {
    reach: WIDE,
    layers: [
      { colour: "paper", circle: 54 },
      { colour: "edge", circle: 54, width: 8 },
      { colour: "ink", width: 9, lines: [[-34, -22, -24, -22], [-24, -22, -14, 12], [-14, 12, 22, 12], [22, 12, 30, -12], [30, -12, -21, -12]] },
      { colour: "ink", circle: 6, at: [-9, 27] },
      { colour: "ink", circle: 6, at: [18, 27] },
    ],
  },
  mine: {
    reach: WIDE,
    layers: [
      { colour: "paper", box: [-70, -46, 140, 92, 10] },
      { colour: "edge", width: 6, box: [-70, -46, 140, 92, 10] },
      { colour: "ink", word: "41?", size: 64 },
    ],
  },
  life: { reach: WIDE, layers: [{ colour: "paper", box: [-70, -18, 140, 36, 4] }, { colour: "tint", box: [-70, -18, 84, 36, 4] }, { colour: "edge", width: 6, box: [-70, -18, 140, 36, 4] }] },
  spare: { reach: WIDE, layers: [{ colour: "paper", box: [-70, -18, 140, 36, 4] }, { colour: "tint", width: 11, lines: [[-62, 12, -44, -12], [-38, 12, -20, -12], [-14, 12, 4, -12], [10, 12, 28, -12], [34, 12, 52, -12]] }, { colour: "edge", width: 6, box: [-70, -18, 140, 36, 4] }] },
  wait: { reach: WIDE, layers: [{ colour: "edge", box: [-70, -34, 140, 68, 6] }, { colour: "paper", box: [-56, -18, 112, 36, 2] }, { colour: "tint", box: [-56, -18, 56, 36, 2] }] },
  line: { reach: WIDE, layers: [{ colour: "tint", width: 16, lines: [[-58, 0, 58, 0], [-58, -20, -58, 20], [58, -20, 58, 20]] }] },
  pause: { reach: WIDE, layers: [{ colour: "tint", box: [-50, -50, 100, 100, 16] }, { colour: "glyph", width: 18, lines: [[-17, -20, -17, 20], [17, -20, 17, 20]] }] },
};

export function paint(g, name, colours) {
  const palette = { ...FIXED, ...colours };
  g.clearRect(0, 0, BOX, BOX);
  for (const { colour, circle, lines, width } of SIGNS[name].layers) {
    g.beginPath();
    if (!lines) g.arc(C, C, circle, 0, 2 * Math.PI);
    for (const [x0, y0, x1, y1] of lines ?? []) {
      g.moveTo(C + x0, C + y0);
      g.lineTo(C + x1, C + y1);
    }
    if (!width) {
      g.fillStyle = palette[colour];
      g.fill();
      continue;
    }
    g.strokeStyle = palette[colour];
    g.lineWidth = width;
    g.lineCap = lines ? "round" : "butt";
    g.stroke();
  }
}

const n = (v) => +v.toFixed(3);

export function markup(name) {
  if (!SIGNS[name]) return "";
  const { reach, layers } = SIGNS[name];
  const [across, up] = [reach].flat().concat(reach);
  const shapes = layers.map(({ colour, circle, at: [dx, dy] = [0, 0], box, lines, width, dash, word, size = 66, shape }) => {
    const value = `var(--sign-${colour})`;
    const look = width ? `fill="none" stroke-width="${n(width)}"${dash ? ` stroke-dasharray="${dash}"` : ""} style="stroke: ${value}"` : `style="fill: ${value}"`;
    if (word) return `<text x="${C + dx}" y="${C + 0.29 * size}" text-anchor="middle" font-size="${size}" font-weight="700" font-style="normal" ${look}>${word}</text>`;
    if (shape) return `<path d="${shape}" transform="translate(${C} ${C})" stroke-linejoin="round" ${look}/>`;
    if (box) return `<rect x="${C + box[0]}" y="${C + box[1]}" width="${box[2]}" height="${box[3]}" rx="${box[4]}" ${look}/>`;
    if (circle) return `<circle cx="${C + dx}" cy="${C + dy}" r="${n(circle)}" ${look}/>`;
    const d = lines.map(([x0, y0, x1, y1]) => `M${C + x0} ${C + y0}L${C + x1} ${C + y1}`).join("");
    return `<path d="${d}" stroke-linecap="round" ${look}/>`;
  });
  return `<svg viewBox="${C - across} ${C - up} ${2 * across} ${2 * up}" aria-hidden="true">${shapes.join("")}</svg>`;
}
