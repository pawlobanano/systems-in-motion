import { $, element, fill } from "./dom.js";
import { tag } from "./facts.js";
import { cardGaps } from "./gaps.js";
import { cursor, icon } from "./icons.js";
import { markup } from "./signs.js";

const CURSORS = { break: cursor("hammer", "#e11d48", [12, 5]), repair: cursor("wrench", "#14935a", [12, 5], [-1.2, 1.15]) };
const REJECTED = markup("rejected");
const FAST = 800;
const gaps = new Map();
const changes = new WeakMap();

export function measure() {
  for (const tool of Object.values(CURSORS)) cardGaps(tool).then((measure) => gaps.set(tool, measure), () => {});
}

export function strip(ui, totals, legend, others, lab, tie) {
  fill($("hud"), ...totals.map(({ name }) => element("div", { className: `stat ${name}` }, element("small", { textContent: ui.compare.at.a }), element("b", { id: `stat-${name}`, textContent: "0" }), element("small", { textContent: ui.compare.at.b }), element("b", { id: `rival-${name}`, className: "rival" }), element("span", { textContent: tie(ui.stats[name]) }))));
  const keys = (className, kinds, words) => element("div", { className }, ...kinds.map((kind) => element("span", { className: `key ${kind}` }, element("i", { innerHTML: markup(kind) }), ...words(kind))));
  const short = (kind) => ui.brief[kind] ?? ui.legend[kind];
  const long = (kind) => element("span", { className: "long", textContent: tie(ui.legend[kind]) });
  const all = [...new Set(others.flat())];
  const rooms = lab ? [...new Set(others.map(String))].map((kinds) => kinds.split(",")) : [];
  const both = (kind) => [long(kind), element("span", { className: "short", textContent: short(kind) })];
  const brief = (kind) => [short(kind)];
  fill($("legend"), keys("keys", legend, both), ...rooms.map((kinds) => keys("keys room", kinds, both)), !lab && keys("widest", all, (kind) => [long(kind)]));
  fill($("brief"), keys("keys", legend, brief), ...rooms.map((kinds) => keys("keys room", kinds, brief)));
}

export const written = ({ value, unit }, number) => (value === null ? "–" : unit ? `${number.format(value)}\u00a0${unit}` : String(value));

function put(part, totals, rolls, number) {
  const changed = [];
  const now = performance.now();
  for (const total of totals) {
    const { name, value, warn } = total;
    const node = $(`${part}-${name}`);
    const { classList } = part === "stat" ? node.parentElement : node;
    classList.toggle("warn", Boolean(warn));
    classList.toggle("nil", value === 0 && !warn);
    const text = written(total, number);
    if (node.textContent === text) continue;
    node.textContent = text;
    node.classList.remove("tick");
    if (rolls && !(now - changes.get(node) < FAST)) changed.push(node);
    changes.set(node, now);
  }
  if (changed.length) void $("hud").offsetWidth;
  for (const node of changed) node.classList.add("tick");
}

export function tally(totals, rolls, number, rivals = []) {
  put("stat", totals, rolls, number);
  put("rival", rivals, rolls, number);
}

export function legendChanged(totals) {
  const on = totals.some(({ name, warn }) => name === "dropped" && warn);
  const rejected = [...document.querySelectorAll(".key.rejected")];
  if (rejected.every((key) => key.classList.contains("on") === on)) return false;
  for (const key of rejected) key.classList.toggle("on", on);
  return true;
}

export function tags(servers, ui) {
  for (const { live, info } of servers) {
    const { key, status, served, waiting, dropped } = tag(live, ui);
    if (info.dataset.key === key) continue;
    info.dataset.key = key;
    fill(
      info,
      status && element("em", { textContent: status }),
      element("span", { textContent: `✓ ${served}` }),
      waiting !== null && element("span", { className: "waiting" }, element("i"), String(waiting)),
      dropped > 0 && element("span", { className: "rejected" }, element("i", { innerHTML: REJECTED }), String(dropped)),
    );
  }
}

export function about(facts) {
  if (!facts) return null;
  const { moves } = facts;
  const nodes = [
    element("header", {}, icon(facts.glyph), element("b", { textContent: facts.name })),
    element("span", { className: "kind", textContent: facts.kind }),
    element("dl", {}, ...facts.rows.flatMap(([label, value]) => [element("dt", { textContent: label }), element("dd", { textContent: String(value) })])),
    facts.note && element("p", { className: "note", textContent: facts.note }),
    ...moves.map(({ hint }) => element("p", { className: "action", textContent: hint })),
  ].filter(Boolean);
  const tool = moves.length ? (CURSORS[moves[0].tool] ?? "pointer") : null;
  return { nodes, cursor: tool, gaps: gaps.get(tool) };
}
