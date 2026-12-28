const LEAST = 0.04;
const MOST = 0.9;
const NIL = 1e-6;

const sum = (list) => list.reduce((all, each) => all + each, 0);

function shares(spans) {
  const least = Math.min(LEAST, MOST / spans.length);
  const thin = new Set();
  for (;;) {
    const long = sum(spans.filter((_, i) => !thin.has(i)));
    const wide = spans.map((span, i) => (thin.has(i) ? least : (span / long) * (1 - thin.size * least)));
    if (wide.every((each) => each >= least)) return wide;
    for (const [i, each] of wide.entries()) if (each < least) thin.add(i);
  }
}

export const inside = (at) => Math.min(1, Math.max(0, at));

export function ruler({ events, length, first = 0 }) {
  const spans = events.map(({ t }, i) => ({ i, t: Math.max(first, t), till: events[i + 1]?.t ?? length })).filter(({ t, till }) => till - t > NIL);
  const wide = shares(spans.map(({ t, till }) => till - t));
  const parts = spans.map((span, n) => ({ ...span, from: sum(wide.slice(0, n)), to: n < wide.length - 1 ? sum(wide.slice(0, n + 1)) : 1 }));

  const under = (at) => parts.findLast(({ from }) => from <= at) ?? parts[0];

  return {
    parts,
    under,
    at(t) {
      const part = parts.findLast((part) => part.t <= t) ?? parts[0];
      return part.from + ((t - part.t) / (part.till - part.t)) * (part.to - part.from);
    },
    time(at) {
      const part = under(at);
      return part.t + ((at - part.from) / (part.to - part.from)) * (part.till - part.t);
    },
  };
}
