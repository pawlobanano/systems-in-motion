const ROW = 11;
const HALF = { service: 2.15, relay: 1.75, broker: 1.05 };
const SIDES = [3.7, 5.9];
export const COLUMN = { pages: [0, 0], barrier: [4.6, 0], app: [8.9, 0], db: [9.2, 5.95] };
const BESIDE = { away: 2.6, right: 6.9 };
const EXIT = 2.7;
const PACE = 1.2;
const STORES = new Set(["db", "consumer"]);

const VIEWS = {
  front: { away: { x: -Math.SQRT1_2, y: -Math.SQRT1_2 }, right: { x: Math.SQRT1_2, y: -Math.SQRT1_2 }, turn: Math.PI / 4, layer: 7, slot: 3.6, deep: 7.8, rungs: [7.5, 7.4, 7.6], corners: { clients: [5.6, -4.3], cache: [5.6, 3.95] }, flat: { clients: [2, -5.6], cache: [2, 5.1] } },
  iso: { away: { x: 0, y: -1 }, right: { x: 1, y: 0 }, turn: 0, layer: 7.8, slot: 4.2, deep: 6.6, rungs: [9, 9, 9], corners: { clients: [1.2, -5.8], cache: [5.6, 1.4] } },
};
const FRAMES = {
  layers: {
    front: { least: [12.7, 10.4], band: 1.8, steady: true, pace: PACE, spreads: [1, 1.25, 1.5, 1.75, 2, 2.4, 2.8] },
    iso: { least: [12.7, 9.3], band: 1.8, steady: true, pace: PACE, spreads: [1, 1.25, 1.5, 1.85] },
  },
  rows: {
    front: { least: [11.4, 8.4], band: 2.4, spreads: [1, 1.1, 1.2, 1.3, 1.4, 1.5, 1.75, 2, 2.4] },
    iso: { least: [12.7, 8.4], band: 2.4, spreads: [1, 1.1, 1.2, 1.3, 1.4, 1.5] },
  },
  ladder: {
    front: { least: [11.4, 8.4], band: 2.4, large: true, pace: PACE, spreads: [1, "beside"] },
    iso: { least: [12.7, 8.4], band: 2.4, large: true, pace: PACE, spreads: [1, "beside"] },
  },
  triangle: {
    front: { least: [11.4, 8.4], band: 2.4, large: true, pace: PACE, spreads: [1, "flat"] },
    iso: { least: [12.7, 8.4], band: 2.4, pace: PACE, spreads: [1] },
  },
  column: {
    front: { least: [11.4, 8.4], band: 2.4, pace: PACE, spreads: [1] },
    iso: { least: [12.7, 8.4], band: 2.4, pace: PACE, spreads: [1] },
  },
};

function rows({ entities, links }, width, deep) {
  const senders = entities.filter(({ kind }) => !STORES.has(kind));
  const gap = (width - senders.reduce((sum, { kind }) => sum + 2 * HALF[kind], 0)) / (senders.length - 1);
  const spots = new Map();
  let edge = -width / 2;
  for (const { id, kind } of senders) {
    spots.set(id, { away: 0, right: edge + HALF[kind] });
    edge += 2 * HALF[kind] + gap;
  }
  for (const { id } of entities) if (!spots.has(id)) spots.set(id, { away: deep, right: spots.get(links.find(({ to }) => to === id).from).right });
  return spots;
}

function ladder({ entities }, spread, { rungs: [one, between, top] }) {
  const desks = entities.filter(({ kind }) => kind === "desk").map(({ id }) => id);
  const beside = desks.length > 1 && spread === "beside";
  const side = beside ? BESIDE.right : SIDES[desks.length - 1];
  const far = desks.length === 1 ? one : beside ? BESIDE.away : between + top;
  const rung = (id, right) => ({ away: desks.indexOf(id) * between, right, rung: desks.indexOf(id), alone: desks.length === 1 });
  const spot = {
    desk: ({ id }) => rung(id, 0),
    breaker: ({ of }) => rung(of, EXIT),
    clients: () => ({ away: far, right: -side }),
    carrier: () => ({ away: far, right: side, aside: beside }),
  };
  return new Map(entities.map((entity) => [entity.id, spot[entity.kind](entity)]));
}

const column = ({ entities }) => new Map(entities.map(({ id, kind }) => [id, { away: COLUMN[kind][0], right: COLUMN[kind][1] }]));

function triangle({ entities }, spread, { corners, [spread]: own = corners }) {
  const spot = ([away, right]) => ({ away, right });
  return new Map(entities.map(({ id, kind }) => [id, spot(own[kind] ?? [0, 0])]));
}

function layers({ entities, links = [] }, layer, slot) {
  const parents = new Map(entities.map((e) => [e.id, []]));
  for (const link of links) parents.get(link.to)?.push(link.from);

  const depths = new Map();
  const depthOf = (id, path = new Set()) => {
    if (depths.has(id)) return depths.get(id);
    if (path.has(id)) return 0;
    path.add(id);
    const depth = Math.max(-1, ...parents.get(id).map((parent) => depthOf(parent, path))) + 1;
    depths.set(id, depth);
    return depth;
  };
  for (const e of entities) depthOf(e.id);

  const ranks = [];
  for (const e of entities) (ranks[depths.get(e.id)] ??= []).push(e.id);
  const slots = new Map();
  for (const row of ranks) {
    const middle = (id) => {
      const placed = parents.get(id).filter((parent) => slots.has(parent));
      return placed.length ? placed.reduce((sum, parent) => sum + slots.get(parent), 0) / placed.length : 0;
    };
    row.sort((a, b) => middle(a) - middle(b));
    row.forEach((id, i) => slots.set(id, i - (row.length - 1) / 2));
  }

  return new Map(entities.map(({ id }) => [id, { away: depths.get(id) * layer, right: slots.get(id) * slot }]));
}

const PLACES = {
  layers: (scene, spread, { layer, slot }) => layers(scene, layer, slot * spread),
  rows: (scene, spread, { deep }) => rows(scene, ROW * spread, deep),
  ladder,
  triangle,
  column,
};

const form = ({ entities }) => (entities.some(({ kind }) => kind === "desk") ? "ladder" : entities.some(({ kind }) => kind === "app") ? "column" : entities.some(({ kind }) => kind === "cache") ? "triangle" : entities.some(({ kind }) => STORES.has(kind)) ? "rows" : "layers");

export function layout(scene, view, spread = 1) {
  const { away, right, turn } = VIEWS[view];
  const kind = form(scene);
  const own = spread > 0 || FRAMES[kind][view].spreads.includes(spread);
  const spots = PLACES[kind](scene, own ? spread : 1, VIEWS[view]);
  return new Map([...spots].map(([id, spot]) => [id, { x: spot.away * away.x + spot.right * right.x, y: spot.away * away.y + spot.right * right.y, turn: kind === "layers" ? 0 : turn, rung: spot.rung, alone: spot.alone, aside: spot.aside }]));
}

export const framing = (scene, view) => FRAMES[form(scene)][view];
