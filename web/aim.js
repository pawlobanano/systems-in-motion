export const INNER = 62;
export const OUTER = 156;
export const SEAM = 6;
export const RIM = 222;
const DEAD = 36;
const SLACK = 8;

export const angleOf = (i, n) => -Math.PI / 2 + (i * 2 * Math.PI) / n;

export function aim(distance, angle, n, deep, hold) {
  if (distance < DEAD) return -1;
  const slice = ((Math.round((angle + Math.PI / 2) / ((2 * Math.PI) / n)) % n) + n) % n;
  const segment = slice === deep && distance > OUTER + SEAM / 2;
  if (!hold && distance > (segment ? RIM : OUTER) + SLACK) return -1;
  return segment ? n : slice;
}

export const middle = (i, n, deep) => (i < n ? { r: (INNER + OUTER) / 2, a: angleOf(i, n) } : { r: (OUTER + SEAM + RIM) / 2, a: angleOf(deep, n) });

export function walk(key, i, n, deep) {
  const around = { ArrowRight: 1, ArrowLeft: -1 }[key];
  const by = around ?? { ArrowDown: 1, ArrowUp: -1 }[key];
  if (!by) return null;
  const line = [...Array(n).keys()];
  if (!around && deep >= 0) line.splice(deep + 1, 0, n);
  const at = line.indexOf(around && i === n ? deep : i);
  return line.at(at < 0 ? Math.min(by, 0) : (at + by) % line.length);
}

export function extent(n, deep) {
  const box = { left: OUTER, top: OUTER, right: OUTER, bottom: OUTER };
  for (let k = 0; deep >= 0 && k <= 12; k++) {
    const a = angleOf(deep, n) + (Math.PI / n) * (k / 6 - 1);
    box.right = Math.max(box.right, RIM * Math.cos(a));
    box.left = Math.max(box.left, -RIM * Math.cos(a));
    box.bottom = Math.max(box.bottom, RIM * Math.sin(a));
    box.top = Math.max(box.top, -RIM * Math.sin(a));
  }
  return box;
}
