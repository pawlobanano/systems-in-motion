import { passed } from "./events.js";
import { ruler } from "./ruler.js";

const LEAD = 0.6;
const STAY = 1.8;
const EDGE = 0.02;
const FINE = 100;
const NIL = 0.006;

const bare = ({ kind, id, order }) => [id, kind, order === undefined ? undefined : order + 1].filter((part) => part !== undefined).join("-");
const base = (name) => name.replace(/\.\d+$/, "");

export function names(events) {
  const seen = events.map(bare);
  return seen.map((name, i) => {
    const count = seen.slice(0, i + 1).filter((other) => other === name).length;
    return count > 1 ? `${name}.${count}` : name;
  });
}

export function find({ events, length }, text, loose = false) {
  const [, name, more] = text.match(/^(.+?)(?:\+(\d+(?:\.\d+)?))?$/) ?? [];
  const all = names(events);
  const exact = all.indexOf(name);
  const i = exact < 0 && loose && name ? all.findLastIndex((other) => base(other) === base(name)) : exact;
  if (i < 0) return null;
  const event = events[i];
  const last = (events[i + 1]?.t ?? Infinity) - EDGE;
  const t = more === undefined ? event.seen : Math.min(last, event.t + Number(more));
  return { event, t: t > length - 1 / FINE ? length : t };
}

export function tell({ events }, t) {
  const event = passed(events, t);
  const name = names(events)[events.indexOf(event)];
  if (Math.abs(t - event.seen) < NIL) return name;
  return `${name}+${Math.floor((t - event.t) * FINE + NIL) / FINE}`;
}

export function moments(loops, when = []) {
  return when.map((ways) => {
    for (const { at, ring, set } of [ways ?? []].flat()) {
      const { loop, now } = loops(set);
      const found = find(loop, at);
      if (found) return { t: found.t, part: ruler(loop).at(found.t), ring: ring ?? found.event.id, set, now };
    }
    return null;
  });
}

export function lit(all, t) {
  const near = all.map((moment) => (moment?.now && t >= moment.t - LEAD && t < moment.t + STAY ? Math.abs(t - moment.t) : Infinity));
  const least = Math.min(...near);
  return least < Infinity ? near.indexOf(least) : -1;
}
