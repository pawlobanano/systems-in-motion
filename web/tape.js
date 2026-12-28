import { element, fill } from "./dom.js";
import { ended, passed } from "./events.js";
import { range } from "./range.js";

const percent = (part) => `${(100 * part).toFixed(3)}%`;
const place = ({ from, to }) => `left: ${percent(from)}; width: ${percent(to - from)}`;

function piece(part, { harm, side }) {
  const style = `${place(part)}; --mid: ${((part.from + part.to) / 2).toFixed(4)}`;
  return element("i", { className: ["part", harm && "harm", side && `of-${side}`].filter(Boolean).join(" "), style });
}

function lasting(parts, events) {
  const spans = [];
  for (const { i, from, to } of parts) {
    const { down, slow } = events[i];
    const name = down ? "down" : slow ? "slow" : "";
    const last = spans.at(-1);
    if (last?.name === name) last.to = to;
    else spans.push({ name, from, to });
  }
  return spans.filter(({ name }) => name);
}

function under({ events, length }, { place, fast, count }) {
  if (ended(place, length)) return events.length;
  return fast ? count - 1 : events.indexOf(passed(events, place));
}

export function tape({ hand, words }) {
  const row = element("div", { className: "parts", ariaHidden: "true" });
  const handle = element("div", { className: "handle", ariaHidden: "true" });
  const track = element("div", { className: "track" }, row, handle);
  const keys = range({ hand, words });
  const node = element("div", { className: "tape" }, track, keys.node);
  let pieces = [];
  let drawn = "";
  let over = -1;
  let told = 0;

  function build(loop) {
    const { events, track } = loop;
    const states = lasting(track.parts, events).map(({ name, ...span }) => element("i", { className: name, style: place(span) }));
    pieces = track.parts.map((part) => ({ i: part.i, node: piece(part, events[part.i]) }));
    fill(row, ...states, ...pieces.map(({ node }) => node));
    keys.draw(loop);
    drawn = "";
    over = -1;
  }

  function near(i) {
    if (i === over) return;
    over = i;
    for (const piece of pieces) piece.node.classList.toggle("near", piece.i === i);
  }

  return {
    node,
    track,
    near,
    draw(loop, view) {
      if (!view) return build(loop);
      const now = `${view.place} ${view.time} ${view.name} ${view.fast} ${view.stands}`;
      if (now === drawn || (drawn && !view.stands)) return;
      drawn = now;
      if (view.count !== told) near(-1);
      told = view.count;
      track.style.setProperty("--at", loop.track.at(view.place).toFixed(5));
      const here = under(loop, view);
      for (const { i, node } of pieces) {
        node.classList.toggle("past", i < here);
        node.classList.toggle("now", i === here);
      }
      if (!view.fast) keys.draw(loop, view);
    },
  };
}
