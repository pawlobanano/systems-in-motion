const SAME = 0.05;
const COAST = 0.16;
const OVER = 40;

export const plain = (text) => text.replace(/\n/g, " ");

export const shares = (cut, width) => {
  const edge = Math.round(Math.min(1, Math.max(0, cut)) * width);
  return [[0, edge], [edge, width - edge]];
};

export const tested = ({ controls }, { test }) => controls[0].options?.find(({ id }) => id === test);

export const rival = ({ pair }, id) => pair.find((other) => other !== id);

export function second(lab, values, id) {
  const test = tested(lab, values);
  return test?.pair && values[test.id] !== id && test.options.some((option) => option.id === id) ? id : undefined;
}

export const choose = ({ a, b, side }, id) => {
  const held = { [a]: "a", [b]: "b" }[id];
  return held ? { a, b, side: held } : { a, b, side, [side]: id };
};

export const union = (...lists) => [...new Set(lists.flat())];

export const odd = (left, right) => union(left, right).find((id) => !left.includes(id) || !right.includes(id));

const same = (one, two) => one.kind === two.kind && one.id === two.id && one.order === two.order && Math.abs(one.t - two.t) <= SAME;

export function merge(left, right) {
  const only = (list, other, side) => list.filter((event) => !other.some((twin) => same(event, twin))).map((event) => ({ ...event, side }));
  const both = left.filter((event) => right.some((twin) => same(event, twin)));
  const all = [...both, ...only(left, right, "a"), ...only(right, left, "b")].sort((one, two) => one.t - two.t);
  return all.map((event) => ({ ...event, seen: Math.min(event.seen, (all.find(({ t }) => t > event.t + 2 * SAME)?.t ?? Infinity) - SAME) }));
}

export const within = (x, [from, to]) => Math.min(to, Math.max(from, x));

export const calmed = (speed, gap) => Math.sign(speed) * Math.min(Math.abs(speed), (gap + OVER) / COAST);

export const landing = (x, speed, ends) => within(x + speed * COAST, ends);
