const GAP = 4;
const KEEP = 0.85;

const gap = (a, b) => Math.max(a.left - b.right, b.left - a.right, a.top - b.bottom, b.top - a.bottom);

export const slide = (parts, corner, [x, y]) => Math.max(0, ...parts.map(({ right, bottom }) => Math.min((right - corner.left) / x, (bottom - corner.top) / y)));

export const large = (spreads, trial) =>
  spreads.reduce(
    (best, spread) => {
      const { distance = Infinity } = trial(spread) ?? {};
      return distance < best.distance * KEEP ? { spread, distance } : best;
    },
    { spread: spreads[0], distance: Infinity },
  ).spread;

export function pick(spreads, trial, whole = false) {
  let best = spreads[0];
  let most = -Infinity;
  let first;
  for (const spread of spreads) {
    const { tags, distance } = trial(spread) ?? {};
    first ??= distance;
    if (!tags || (!whole && first < distance * KEEP)) return best;
    const least = Math.min(...tags.flatMap((a, i) => tags.slice(i + 1).map((b) => gap(a, b))));
    if (least >= GAP) return spread;
    if (!whole && least < most + 1) return best;
    best = spread;
    most = least;
  }
  return best;
}
