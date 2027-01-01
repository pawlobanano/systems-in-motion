import { element } from "./dom.js";
import { icon } from "./icons.js";
import { OUTER, angleOf, extent, middle } from "./aim.js";
import { HUB } from "./plates.js";

const SVG = "http://www.w3.org/2000/svg";

function shape(name, attributes) {
  const node = document.createElementNS(SVG, name);
  for (const [key, value] of Object.entries(attributes)) node.setAttribute(key, value);
  return node;
}

function point(r, a) {
  return `${(r * Math.cos(a)).toFixed(2)} ${(r * Math.sin(a)).toFixed(2)}`;
}

function tile(item, r, a) {
  return element(
    "span",
    { className: "wheel-tile", role: item.on === undefined ? "menuitem" : "menuitemcheckbox", ariaChecked: item.on === undefined ? null : String(item.on), style: `left: calc(50% + ${(r * Math.cos(a)).toFixed(1)}px); top: calc(50% + ${(r * Math.sin(a)).toFixed(1)}px)` },
    icon(item.icon),
    element("span", { textContent: item.label }),
    item.on === undefined ? null : element("i", { className: item.on ? "on" : "" }),
  );
}

export function dial(menu, scale = 1) {
  const n = menu.items.length;
  const deep = menu.items.findIndex((item) => item.segment);
  const items = deep < 0 ? menu.items : [...menu.items, menu.items[deep].segment];
  const ray = angleOf(deep, n);
  const tiles = items.map((item, i) => {
    const { r, a } = middle(i, n, deep);
    return tile(item, r * scale, a);
  });
  const more = shape("path", { class: "wheel-more", d: `M${point(OUTER - 11, ray - 0.031)} L${point(OUTER - 5, ray)} L${point(OUTER - 11, ray + 0.031)}` });
  const arc = shape("path", { class: "wheel-aim", d: `M${point(HUB - 4, -0.3)} A${HUB - 4} ${HUB - 4} 0 0 1 ${point(HUB - 4, 0.3)}` });
  const art = shape("svg", { viewBox: `${-OUTER} ${-OUTER} ${2 * OUTER} ${2 * OUTER}` });
  art.append(...(deep < 0 ? [] : [more]), arc);
  const hub = element("div", { className: "wheel-hub", ariaHidden: "true" });
  const node = element("div", { className: "wheel-words", role: "menu", ariaLabel: menu.name }, art, ...tiles, hub);
  return {
    node,
    items,
    n,
    deep,
    box: extent(n, deep),
    mark(i, hint) {
      tiles.forEach((tile, k) => tile.classList.toggle("active", k === i));
      node.ariaActiveDescendantElement = tiles[i] ?? null;
      const item = items[i];
      if (item) hub.replaceChildren(element("b", { textContent: item.detail }), ...(item.state ? [element("span", { textContent: item.state })] : []));
      else hub.replaceChildren(element("span", { textContent: hint }));
    },
    turn(x, y, on) {
      arc.classList.toggle("on", on);
      arc.setAttribute("transform", `rotate(${((Math.atan2(y, x) * 180) / Math.PI).toFixed(1)})`);
    },
    fade(words) {
      node.style.opacity = words.all;
      more.style.opacity = words.more;
      if (deep >= 0) tiles[n].style.opacity = words.segment;
    },
  };
}
