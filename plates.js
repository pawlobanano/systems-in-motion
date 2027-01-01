import { INNER, OUTER, SEAM, RIM, angleOf } from "./aim.js";

export const COUNT = 8;
export const HUB = 57;
const ROUND = 13;
const GAP = 5;

const mix = (a, b, t) => a + (b - a) * t;

export function plates({ drop, flow, part, reach }, n, deep) {
  const slice = { inner: mix(INNER - 14, INNER + 2, part), outer: mix(HUB * drop, OUTER, flow), gap: mix(-4, GAP, part), round: mix(1, ROUND, part) };
  const hub = { angle: 0, inner: -HUB * drop, outer: HUB * drop, gap: 0, round: 0 };
  const list = Array.from({ length: n }, (_, i) => ({ angle: angleOf(i, n), ...slice }));
  if (deep >= 0) list.push({ angle: angleOf(deep, n), inner: mix(slice.outer - 62, OUTER + SEAM, reach), outer: mix(slice.outer - 8, RIM, reach), gap: mix(14, GAP, reach), round: mix(24, ROUND, reach) });
  return [...list, hub];
}
