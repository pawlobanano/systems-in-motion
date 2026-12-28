const EDGE = 10;
const STEP = 10;
const NAME = 8;

const covers = (from, to, low, high) => Math.max(0, Math.min(to, high) - Math.max(from, low));

export function nook([x, y], wide, [w, h], { left, top, right, bottom }, taken) {
  const free = wide + EDGE;
  const [over, below] = [y - free - h, y + free];
  const [before, after] = [x - free - w, x + free];
  const sides = Array.from({ length: Math.ceil((free + h / 2) / STEP) + 1 }, (_, i) => i * STEP).flatMap((off) => [off, -off].flatMap((by) => [after, before].map((from) => [from, Math.min(below, Math.max(over, y - h / 2 + by))])));
  const spots = [[x - w / 2, below], [x - w / 2, over], ...sides];
  const inside = spots.map(([from, at]) => [Math.min(right - EDGE - w, Math.max(left + EDGE, from)), at]).filter(([, at]) => at > top && at + h < bottom);
  const on = ([from, at], box) => covers(from, from + w, box.left, box.right) * covers(at, at + h, box.top, box.bottom);
  const hides = (spot) => taken.reduce((sum, box) => sum + on(spot, box) * (box.name ? NAME : 1), 0);
  const beside = inside.filter((spot) => !on(spot, { left: x - wide, right: x + wide, top: y - wide, bottom: y + wide }));
  return beside.toSorted((a, b) => hides(a) - hides(b))[0] ?? spots[0];
}
