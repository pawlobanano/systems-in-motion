const NS = "http://www.w3.org/2000/svg";
const APART = 7;
const DENSE = 4;
const SOFT = 6;
const REST = 0.3;
const PLACES = [0.44, 0.2, 0.7];
const BEAD = 9;
const FULL = 0.55;
const OPEN = 400;

function make(tag, props, ...children) {
  const node = document.createElementNS(NS, tag);
  for (const [name, value] of Object.entries(props)) node.setAttribute(name, value);
  node.append(...children);
  return node;
}

const set = (node, props) => {
  for (const [name, value] of Object.entries(props)) if (node.getAttribute(name) !== String(value)) node.setAttribute(name, value);
};
const at = ([x, y]) => `${x.toFixed(1)} ${y.toFixed(1)}`;
const far = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1]);
const middle = (a, b) => [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2];

export function thin(points) {
  return points.filter((point, i, all) => !i || i === all.length - 1 || far(point, all[i - 1]) > 0).reduce((kept, point) => (kept.length && far(kept.at(-1), point) < DENSE ? kept : [...kept, point]), []);
}

export function aside(points, by) {
  if (!by) return points;
  return points.map(([x, y], i) => {
    const [a, b] = [points[Math.max(0, i - 1)], points[Math.min(points.length - 1, i + 1)]];
    const long = far(a, b) || 1;
    return [x - ((b[1] - a[1]) / long) * by, y + ((b[0] - a[0]) / long) * by];
  });
}

export function curve(points) {
  if (points.length < 2) return "";
  const turns = points.slice(1, -1).map((point, i) => `Q${at(point)} ${at(i === points.length - 3 ? points.at(-1) : middle(point, points[i + 2]))}`);
  return `M${at(points[0])}${turns.length ? turns.join("") : `L${at(points[1])}`}`;
}

export function beyond(points, from, gap) {
  const i = points.findIndex((point) => far(point, from) >= gap);
  if (i < 1) return null;
  const [a, b] = [points[i - 1], points[i]];
  return { at: b, turn: (Math.atan2(b[1] - a[1], b[0] - a[0]) * 180) / Math.PI };
}

const spots = (nodes) => nodes.map(({ at }) => at);
const bent = (legs) => legs.map((leg) => curve(thin(leg))).join("");
const long = (points) => points.slice(1).reduce((sum, point, i) => sum + far(point, points[i]), 0);
const longest = (legs) => legs.reduce((a, b) => (long(b) > long(a) ? b : a));

function halfway(points, share) {
  let left = long(points) * share;
  const i = points.findIndex((point, i) => i && (left -= far(point, points[i - 1])) <= 0);
  return points[i];
}

function halves(legs, now, here) {
  const past = legs.filter(([{ t }]) => t < now).map((nodes) => spots(nodes.filter(({ t }) => t < now)));
  const next = legs.filter((nodes) => nodes.at(-1).t > now).map((nodes) => spots(nodes.filter(({ t }) => t > now)));
  if (legs.some((nodes) => nodes[0].t < now && nodes.at(-1).t > now)) {
    past.at(-1).push(here);
    next[0].unshift(here);
  }
  return [past, next];
}

export function route(host) {
  const glows = ["done", "ahead"].map((name) => make("radialGradient", { id: `route-${name}`, gradientUnits: "userSpaceOnUse" }, ...[0, 1, 1, 0].map((level) => make("stop", { class: name, "stop-opacity": level }))));
  const [others, ahead, done] = ["others", "ahead", "done"].map((name) => make("path", { class: name }));
  const stays = make("g", { class: "stays" });
  const marks = [0, 1].map(() => make("path", { class: "mark", d: "M-3.5 -5 L2 0 L-3.5 5" }));
  const numbers = make("g", { class: "numbers" });
  const node = make("svg", { class: "route", "aria-hidden": "true" }, make("defs", {}, ...glows), others, ahead, done, stays, ...marks, numbers);
  host.append(node);
  let drawn = "";
  let shown = [];

  function dots(parts, now, here, wide, reach) {
    const shown = parts.filter(({ stay, size, from, to, at }) => stay && size && to - from >= REST && far(at, here) > wide && far(at, here) < reach * FULL);
    return shown.map(({ at: [x, y], to }) => make("circle", { cx: x.toFixed(1), cy: y.toFixed(1), r: 3, class: to <= now ? "done" : "ahead" }));
  }

  function number(points, k, own, here, wide) {
    const spots = PLACES.map((share) => halfway(points, share + 0.12 * (k % 2)));
    const spot = spots.find((each) => far(each, here) >= wide + BEAD) ?? spots[0];
    return make("g", { class: own ? "here" : "", transform: `translate(${at(spot)})` }, make("circle", { r: BEAD }), Object.assign(make("text", { y: 4 }), { textContent: k + 1 }));
  }

  return {
    node,
    clear() {
      node.style.opacity = 0;
      drawn = "";
    },
    draw({ passes, i, now, at: here, reach, gap, wide }) {
      node.style.opacity = 1;
      const state = [i, now.toFixed(3), at(here), reach.toFixed(0)].join();
      if (state === drawn && passes.every((parts, k) => parts === shown[k])) return;
      [drawn, shown] = [state, passes];
      const stops = [(wide - SOFT) / reach, wide / reach, Math.max(FULL, (wide + SOFT) / reach), 1];
      for (const glow of glows) {
        [...glow.children].forEach((stop, i) => set(stop, { offset: stops[i].toFixed(4) }));
        set(glow, { cx: here[0].toFixed(1), cy: here[1].toFixed(1), r: reach.toFixed(1) });
      }
      const legs = passes.map((parts) => parts.filter(({ stay }) => !stay).map(({ nodes }) => nodes));
      const [past, next] = halves(legs[i], now, here);
      const lines = legs.map((each, k) => (k === i ? each.map(spots) : each.map((nodes) => aside(thin(spots(nodes)), APART * (k - i)))));
      set(done, { d: bent(past) });
      set(ahead, { d: bent(next) });
      set(others, { d: lines.map((each, k) => (k === i ? "" : bent(each))).join("") });
      stays.replaceChildren(...dots(passes[i], now, here, wide, reach));
      numbers.replaceChildren(...(passes.length > 1 && reach > OPEN ? lines.flatMap((each, k) => (each.length ? [number(longest(each), k, k === i, here, wide)] : [])) : []));
      for (const [mark, way] of [[marks[0], beyond(past.flat().toReversed(), here, gap)], [marks[1], beyond(next.flat(), here, gap)]]) {
        mark.style.display = way ? "" : "none";
        if (way) set(mark, { transform: `translate(${at(way.at)}) rotate(${way.turn.toFixed(0)})` });
      }
    },
  };
}
