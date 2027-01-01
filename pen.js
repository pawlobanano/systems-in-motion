export function round(g, x, y, w, h, r) {
  g.beginPath();
  g.roundRect(x, y, w, h, r);
}

export function text(g, words, x, y, size, colour, { tall = 1, width = Infinity, longest = words, font = "Geist Mono", weight = 600 } = {}) {
  g.save();
  g.translate(x, y);
  g.font = `${weight} ${size}px "${font}"`;
  g.textAlign = "center";
  g.textBaseline = "alphabetic";
  g.fillStyle = colour;
  g.scale(Math.min(1, width / g.measureText(longest).width), tall);
  g.fillText(words, 0, size * 0.355);
  g.restore();
}

export const number = (g, n, x, y, size, colour, more) => text(g, String(n), x, y, size, colour, { font: "Geist", weight: 700, ...more });

export function line(g, points, colour, width) {
  g.beginPath();
  points.forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y)));
  g.strokeStyle = colour;
  g.lineWidth = width;
  g.lineCap = g.lineJoin = "round";
  g.stroke();
}

const strokes = (g, x, y, size, colour, width, ...paths) => {
  for (const path of paths) line(g, path.map(([dx, dy]) => [x + dx * size, y + dy * size]), colour, width);
};

export const tick = (g, x, y, size, colour, width, tall = 1) => line(g, [[-0.27, 0.02], [-0.07, 0.22], [0.29, -0.22]].map(([dx, dy]) => [x + dx * size, y + dy * size * tall]), colour, width);

export const cross = (g, x, y, size, colour, width) => strokes(g, x, y, size, colour, width, [[-0.5, -0.5], [0.5, 0.5]], [[0.5, -0.5], [-0.5, 0.5]]);

export function truck(g, x, y, size, colour) {
  g.fillStyle = colour;
  g.fillRect(x - size * 0.6, y - size * 0.4, size * 0.7, size * 0.6);
  g.beginPath();
  for (const [dx, dy] of [[0.16, -0.18], [0.42, -0.18], [0.62, 0.02], [0.62, 0.2], [0.16, 0.2]]) g.lineTo(x + dx * size, y + dy * size);
  g.fill();
  for (const dx of [-0.32, 0.36]) {
    g.beginPath();
    g.arc(x + dx * size, y + size * 0.28, size * 0.15, 0, 2 * Math.PI);
    g.fill();
  }
}

export function cart(g, x, y, size, colour) {
  strokes(g, x, y, size, colour, size * 0.13, [[-0.56, -0.4], [-0.38, -0.4], [-0.22, 0.18], [0.36, 0.18], [0.5, -0.2], [-0.3, -0.2]]);
  g.fillStyle = colour;
  for (const dx of [-0.14, 0.3]) {
    g.beginPath();
    g.arc(x + dx * size, y + size * 0.4, size * 0.1, 0, 2 * Math.PI);
    g.fill();
  }
}

export function shop(g, x, y, size, colour, paper) {
  const part = (fill, [dx, dy, w, h]) => {
    g.fillStyle = fill;
    g.fillRect(x + dx * size, y + dy * size, w * size, h * size);
  };
  part(colour, [-0.42, -0.1, 0.84, 0.56]);
  part(paper, [-0.31, 0.16, 0.26, 0.2]);
  part(paper, [0.08, 0.16, 0.22, 0.3]);
  g.fillStyle = colour;
  g.beginPath();
  for (const [dx, dy] of [[-0.44, -0.46], [0.44, -0.46], [0.6, -0.08], [-0.6, -0.08]]) g.lineTo(x + dx * size, y + dy * size);
  g.fill();
  for (const dx of [-0.4, 0, 0.4]) {
    g.beginPath();
    g.arc(x + dx * size, y - size * 0.08, size * 0.2, 0, Math.PI);
    g.fill();
  }
}
