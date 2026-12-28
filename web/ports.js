import { locate, relative } from "./kit.js";

const MIDDLE = [[0, 0, 0]];
const ROOM = 0.15;
const SAME = 0.01;

const port = ({ model: { group } }, [x, y, z]) => locate(x, y, z, group.rotation.y, group.position);

const reach = ({ model, spot, turn }) => model.outline.map((point) => locate(...point, turn, spot));

function clear([from, to], points) {
  const long = Math.hypot(to.x - from.x, to.z - from.z);
  const [x, z] = [(to.x - from.x) / long, (to.z - from.z) / long];
  const aside = points.map((point) => (point.x - from.x) * z - (point.z - from.z) * x);
  const along = points.map((point) => (point.x - from.x) * x + (point.z - from.z) * z);
  return Math.min(...aside) > ROOM || Math.max(...aside) < -ROOM || Math.min(...along) > long || Math.max(...along) < 0;
}

export function nearest(ends, others = []) {
  const [from, to] = ends.map(({ model, spot, turn }) => (model.ports ?? MIDDLE).map((at) => ({ at, spot: locate(...at, turn, spot) })));
  const shapes = others.map(reach);
  const pairs = from.flatMap((a) => to.map((b) => ({ ports: [a.at, b.at], spots: [a.spot, b.spot], gap: a.spot.distanceTo(b.spot) }))).sort((a, b) => a.gap - b.gap);
  return (pairs.find(({ spots }) => shapes.every((points) => clear(spots, points))) ?? pairs[0]).ports;
}

export const doors = (ends, by, others) => (by ? ends.map(({ model }) => model.doors[by]) : nearest(ends, others));

export function way(ends, ports, by) {
  const spots = ends.map((item, i) => port(item, ports[i]));
  const rung = by ? 0 : ends.findIndex(({ model }) => model.rung);
  if (rung < 0) return spots;
  const { group, rung: deep } = ends[rung].model;
  const [x, y, z] = ports[rung];
  const lane = relative(spots[1 - rung], group).x;
  if (by && Math.abs(lane - x) < SAME) return spots;
  const at = (...point) => locate(...point, group.rotation.y, group.position);
  const inside = deep && (lane - x) * Math.sign(x) < -SAME;
  const corner = at(lane, y, inside ? -deep : z);
  return (inside ? spots.with(rung, corner) : spots).toSpliced(1, 0, corner);
}
