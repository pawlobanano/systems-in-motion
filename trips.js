const STEP = 1 / 30;
const JUMP = 1.2;
const STILL = 0.004;
const WAIT = 0.15;
const LEAST = 0.6;
const FADES = 0.3;
const LINGER = 1;
const SOON = 0.3;

const far = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]);

function split(nodes) {
  const parts = [];
  for (const [i, node] of nodes.slice(1).entries()) {
    const before = nodes[i];
    const stay = far(node.at, before.at) < STILL || node.key !== before.key;
    if (parts.at(-1)?.stay === stay) parts.at(-1).nodes.push(node);
    else parts.push({ stay, nodes: [before, node] });
  }
  const joined = [];
  for (const [i, part] of parts.entries()) {
    const [from, to] = [part.nodes[0].t, part.nodes.at(-1).t];
    const stay = part.stay && (to - from >= WAIT || !i || i === parts.length - 1);
    const last = joined.at(-1);
    if (last && !stay && !last.stay) last.nodes.push(...part.nodes.slice(1));
    else joined.push({ stay, nodes: [...part.nodes] });
  }
  return joined.map(({ stay, nodes }) => ({
    stay,
    nodes,
    from: nodes[0].t,
    to: nodes.at(-1).t,
    long: nodes.slice(1).reduce((sum, { at }, i) => sum + far(at, nodes[i].at), 0),
  }));
}

const tidy = (parts) => (parts.length > 2 && parts.at(-1).long < FADES && !parts.at(-1).stay ? parts.slice(0, -1) : parts);

export function trips({ at: read, length }) {
  const open = new Map();
  const done = [];
  const count = Math.floor(length / STEP);
  let i = 0;

  function look() {
    const t = i++ * STEP;
    const seen = read(t);
    for (const n of open.keys()) if (!seen.some((each) => each.n === n)) open.delete(n);
    for (const { n, key, kind, moves, at } of seen) {
      const last = open.get(n)?.nodes.at(-1);
      if (!last || (key !== last.key && far(at, last.at) > JUMP)) {
        open.set(n, { n, kind, nodes: [] });
        done.push(open.get(n));
      }
      const trip = open.get(n);
      trip.moves ||= moves;
      trip.nodes.push({ t, at, key });
    }
  }

  function sum() {
    const list = done
      .filter(({ nodes }) => nodes.length > 1)
      .map(({ nodes, ...trip }) => ({ ...trip, parts: tidy(split(nodes)) }))
      .map((trip) => ({ ...trip, from: trip.parts[0].from, to: trip.parts.at(-1).to }))
      .filter(({ moves, parts }) => moves || parts.reduce((sum, { long }) => sum + long, 0) >= LEAST);
    return list.map((trip) => {
      const next = list.find(({ n, from }) => n === trip.n && from >= trip.to && from - trip.to <= SOON);
      const last = trip.parts.at(-1);
      if (!last.stay) return { ...trip, end: trip.to };
      const to = next ? next.from + SOON : trip.parts.length === 1 ? last.to : Math.min(last.to, last.from + LINGER);
      return { ...trip, end: trip.to, to, parts: [...trip.parts.slice(0, -1), { ...last, to }] };
    });
  }

  return (budget, clock = () => performance.now()) => {
    const until = clock() + budget;
    while (i <= count && clock() < until) look();
    return i > count ? sum() : null;
  };
}
