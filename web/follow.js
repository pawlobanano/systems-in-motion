const CHORD = 28;
const LOOK = 24;
const LEAP = 90;
const CATCH = 4;
const NEAR = 10;
const TINY = 0.9;
const CORNER = 36;
const BLUR = 1;
const BENT = -0.5;
const ROOM = 0.6;
const TURN = 8;
const [LIGHT, HEAVY, PER] = [22, 60, 12];
const BRIEF = 26;
const RATE = 10;

const minus = (a, b) => [a[0] - b[0], a[1] - b[1]];
const dot = (a, b) => a[0] * b[0] + a[1] * b[1];
const mix = (a, b, k) => a + (b - a) * k;
const between = (a, b, k) => ({ t: mix(a.t, b.t, k), at: [mix(a.at[0], b.at[0], k), mix(a.at[1], b.at[1], k)] });
const clamp = (k) => Math.min(1, Math.max(0, k));

function unit(v) {
  const long = Math.hypot(...v);
  return long ? [v[0] / long, v[1] / long] : null;
}

const effort = (lasts) => Math.min(HEAVY, LIGHT + PER * lasts);

const gap = (a, b) => Math.hypot(...a.map((x, i) => x - b[i]));

function run(nodes) {
  let [long, real] = [0, 0];
  return nodes.map((node, i) => {
    const last = nodes[i - 1] ?? node;
    long += gap(node.at, last.at);
    real += gap(node.spot, last.spot);
    return { ...node, long, real };
  });
}

const away = (nodes) => (point) => gap(point.at, nodes[0].at);

function chord(nodes, long) {
  return unit(minus((nodes.find((node) => away(nodes)(node) >= Math.max(CHORD, long)) ?? nodes.at(-1)).at, nodes[0].at));
}

const reach = (part) => (part ? ROOM * Math.max(...part.nodes.map(away(part.nodes))) : Infinity);
const turned = (part) => part && { nodes: part.nodes.toReversed() };

function sharp(nodes) {
  const lean = nodes.map(({ at, long }) => {
    const [a, b] = [nodes.findLast((node) => long - node.long >= NEAR), nodes.find((node) => node.long - long >= NEAR)];
    return a && b ? dot(unit(minus(at, a.at)) ?? [0, 0], unit(minus(b.at, at)) ?? [0, 0]) : 1;
  });
  const inner = lean.map((each, i) => (Math.min(nodes[i].real, nodes.at(-1).real - nodes[i].real) >= TINY ? each : 1));
  const least = Math.min(...inner);
  return least < BENT ? inner.indexOf(least) : 0;
}

const pause = (nodes) => ({ stay: true, from: nodes[0].t, to: nodes[0].t, nodes: nodes.slice(0, 1) });

function cut(nodes) {
  const line = run(nodes);
  const i = sharp(line);
  if (!i) return [{ stay: false, from: line[0].t, to: line.at(-1).t, nodes: line, size: line.at(-1).long }];
  return [...cut(line.slice(0, i + 1)), pause(line.slice(i)), ...cut(line.slice(i))];
}

export function rail({ parts }, place) {
  const flat = parts.flatMap(({ stay, from, to, nodes }) => (stay ? [{ stay, from, to, nodes: [{ t: from, at: place(nodes[0].at) }] }] : cut(nodes.map(({ t, at }) => ({ t, spot: at, at: place(at) })))));
  if (!flat[0].stay) flat.unshift(pause(flat[0].nodes));
  if (!flat.at(-1).stay) flat.push(pause(flat.at(-1).nodes.slice(-1)));
  return flat.map((part, i) => {
    if (!part.stay) return part;
    const [before, after] = [turned(flat[i - 1]), flat[i + 1]];
    const size = part.to > part.from ? Math.min(effort(part.to - part.from), reach(before), reach(after)) : 0;
    const [out, home] = [after && chord(after.nodes, size), before && chord(before.nodes, size)];
    const on = out ?? (home ? [-home[0], -home[1]] : [1, 0]);
    return { ...part, at: part.nodes[0].at, on, back: home ?? [-on[0], -on[1]], size };
  });
}

export function follower(whole, t) {
  const last = whole.at(-1);
  const parts = t > last.to ? [...whole.slice(0, -1), { ...last, to: t }] : whole;
  let i = Math.max(0, parts.findIndex((part) => t < part.to));
  if (t >= parts.at(-1).to) i = parts.length - 1;
  let far = parts[i].stay ? parts[i].size * clamp((t - parts[i].from) / (parts[i].to - parts[i].from || 1)) : along(parts[i].nodes, t);
  let way = 0;
  let rest = parts[i].stay ? far : null;
  let seen = [far, far];
  let finger = null;

  function along(nodes, t) {
    const next = Math.max(1, nodes.findIndex((node) => node.t >= t));
    const [a, b] = [nodes[next - 1], nodes[next]];
    return mix(a.long, b.long, clamp((t - a.t) / (b.t - a.t)));
  }

  function spot(part, far) {
    if (part.stay) return { at: part.at, t: part.size ? mix(part.from, part.to, far / part.size) : part.from };
    const next = Math.max(1, part.nodes.findIndex(({ long }) => long >= far));
    const [a, b] = [part.nodes[next - 1], part.nodes[next]];
    return between(a, b, b.long > a.long ? clamp((far - a.long) / (b.long - a.long)) : 1);
  }

  const space = (step) => (step > 0 ? parts[i].size - far : far);

  function near(part, goal, step, look = LOOK, from = far) {
    const gap = (far) => Math.hypot(...minus(goal, spot(part, far).at));
    let best = { far: from, gap: gap(from) };
    for (let next = from + step; Math.abs(next - best.far) <= look; next += step) {
      const held = Math.min(part.size, Math.max(0, next));
      const found = gap(held);
      if (found < best.gap) best = { far: held, gap: found };
      if (held !== next) break;
    }
    return best;
  }

  function leap(goal) {
    if (parts[i].stay) return false;
    far = Math.min(parts[i].size - 1, Math.max(1, near(parts[i], goal, way, LEAP).far));
    seen = [far, far];
    return true;
  }

  function bends(goal, gap, to) {
    const next = parts[i + 2 * to];
    const left = to > 0 ? parts[i].size - seen[1] : seen[0];
    if (!next || left > LEAP) return false;
    return near(next, goal, to, LEAP, to > 0 ? 0 : next.size).gap <= (left > CORNER ? gap / 2 : gap + BLUR);
  }

  function ride(part, goal) {
    const [on, back] = [near(part, goal, 1), near(part, goal, -1)];
    const best = Math.abs(on.gap - back.gap) < 0.5 ? (way < 0 ? back : on) : on.gap < back.gap ? on : back;
    const turn = (way < 0 ? [-1, 1] : [1, -1]).find((to) => (best.far - far) * to < 0 && bends(goal, best.gap, to));
    if (turn) return enter(turn);
    if (best.far !== far) way = Math.sign(best.far - far);
    far = best.far;
    seen = [Math.min(seen[0], far), Math.max(seen[1], far)];
    const edge = Math.min(CATCH, part.size / 3);
    return far >= part.size - (way > 0 ? edge : 0) ? enter(1) : far <= (way < 0 ? edge : 0) && enter(-1);
  }

  function enter(step) {
    if (!parts[i + step]) return false;
    i += step;
    way = step;
    rest = null;
    far = step > 0 ? 0 : parts[i].size;
    seen = [far, far];
    return true;
  }

  function wait(part, goal) {
    const lean = minus(goal, part.at);
    const [on, back] = [dot(lean, part.on), dot(lean, part.back)];
    const turns = (one, other) => one > Math.max(0, other) + TURN;
    if (rest !== null) {
      const pull = turns(back, on) ? -back : on;
      const room = pull < 0 ? Math.min(rest, BRIEF) : part.size - rest;
      far = pull < 0 ? (room ? rest * (1 - Math.min(1, -pull / room)) : 0) : rest + Math.min(room, pull);
      if (Math.abs(pull) <= room) return false;
      return pull < 0 ? back > 0 && enter(-1) && leap(goal) : enter(1) && leap(goal);
    }
    const [along, against] = way < 0 ? [back, on] : [on, back];
    const gone = Math.min(part.size, Math.max(0, along));
    far = way < 0 ? part.size - gone : gone;
    if (turns(against, along)) return enter(way < 0 ? 1 : -1);
    return along > Math.max(part.size, 2 * CATCH) && enter(way < 0 ? -1 : 1) && leap(goal);
  }

  return {
    to(goal) {
      finger = goal;
      const was = i;
      for (let turn = 0; turn < 2 * parts.length; turn++) if (!(parts[i].stay ? wait(parts[i], goal) : ride(parts[i], goal))) break;
      return was === i && !parts[i].stay;
    },
    push(by) {
      finger = null;
      rest = null;
      const step = Math.sign(by);
      let left = Math.abs(by);
      for (let room = space(step); left > room; room = space(step)) {
        if (!enter(step)) return void (far = step > 0 ? parts[i].size : 0);
        left -= room;
      }
      far += step * left;
    },
    end(way) {
      finger = null;
      i = way > 0 ? parts.length - 1 : 0;
      far = way > 0 ? parts[i].size : 0;
    },
    time: () => spot(parts[i], far).t,
    at: () => spot(parts[i], far).at,
    lean: () => (finger ? minus(finger, spot(parts[i], far).at) : [0, 0]),
    waits: () => (parts[i].stay && parts[i].size ? far / parts[i].size : null),
    station: () => (parts[i].stay && (parts[i].size || !parts[i - 1] || !parts[i + 1]) ? i : null),
    way() {
      const part = parts[i];
      if (part.stay) return way < 0 ? [-part.back[0], -part.back[1]] : part.on;
      return unit(minus(spot(part, Math.min(part.size, far + 3)).at, spot(part, Math.max(0, far - 3)).at)) ?? [1, 0];
    },
    rate() {
      const part = parts[i];
      if (part.stay) return part.size ? (part.to - part.from) / part.size : 0;
      const [a, b] = [Math.max(0, far - RATE), Math.min(part.size, far + RATE)];
      return (spot(part, b).t - spot(part, a).t) / (b - a || 1);
    },
  };
}
