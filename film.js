const UNDO_OUTPUT = [0.643038, 0.311187, 0.045775, 0.059269, 0.931436, 0.009295, 0.005962, 0.063929, 0.930118];
const UNDO_INPUT = [1.764741, -0.675778, -0.088963, -0.147028, 1.160252, -0.013224, -0.036337, -0.162436, 1.198773];
const product = (m, [r, g, b]) => [m[0] * r + m[1] * g + m[2] * b, m[3] * r + m[4] * g + m[5] * b, m[6] * r + m[7] * g + m[8] * b];

function unfit(y) {
  const a = 1 - 0.983729 * y;
  const b = 0.0245786 - 0.432951 * y;
  const c = -0.000090537 - 0.238081 * y;
  return (-b + Math.sqrt(b * b - 4 * a * c)) / (2 * a);
}

export function raw(colour, exposure) {
  for (let percent = 100; ; percent--) {
    const inverse = product(UNDO_INPUT, product(UNDO_OUTPUT, colour.map((channel) => (channel * percent) / 100)).map(unfit)).map((channel) => (channel * 0.6) / exposure);
    if (Math.min(...inverse) >= 0) return inverse;
  }
}
