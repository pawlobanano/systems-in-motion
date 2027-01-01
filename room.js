import { $ } from "./dom.js";
import { covers } from "./field.js";

const OVER = 16;
const LIST = { width: 440, top: 72 };
const EDGE = 36;
const FOOT = 52;
const THIN = 280;
const PAUSED = 24;
const LIFT = 6;
const APART = 16;

export function room({ strip, lab, sheet, low = () => false, front = () => null, split = () => false }) {
  let large = false;

  function frame() {
    const box = $("frame").getBoundingClientRect();
    return box.width ? box : null;
  }

  function spans() {
    return $("caption").getBoundingClientRect().width >= $("stage").getBoundingClientRect().width;
  }

  function hidden() {
    return sheet().height === "full" && Boolean(frame()) && spans();
  }

  function behind() {
    const view = frame();
    const card = document.querySelector('.model.open .model-note[data-form="field"]');
    return view && card ? { scene: covers(card.getBoundingClientRect(), view), text: card.classList.contains("tall") } : { scene: false, text: false };
  }

  function freeArea() {
    const open = front();
    if (open) return open;
    const view = frame();
    if (view) return { left: view.left, right: view.right, top: view.top, bottom: view.bottom };
    if (low()) return $("stage").getBoundingClientRect();
    const above = strip() ? $("hud") : document.querySelector(".top");
    const dock = document.querySelector(".dock").getBoundingClientRect().top;
    const side = large ? Infinity : document.querySelector(".side").getBoundingClientRect().top;
    const left = large ? 24 : $("caption").getBoundingClientRect().right + 24;
    return { left, right: innerWidth - 24, top: above.getBoundingClientRect().bottom + 16, bottom: Math.min(dock, side) - 40 };
  }

  function stage() {
    const home = $("stage").getBoundingClientRect();
    const { left, top, right, bottom } = frame() ?? { left: large || low() ? home.left : $("caption").getBoundingClientRect().right, top: home.top, right: home.right, bottom: Math.min(home.bottom, $("drawer").getBoundingClientRect().top) };
    return { left: left - home.left, top: top - home.top, right: right - home.left, bottom: bottom - home.top };
  }

  function clearing() {
    const home = $("stage").getBoundingClientRect();
    const { left, top, right, bottom } = freeArea();
    const floor = frame() ? rows().top : low() ? bottom : ground();
    return { left: left - home.left, top: top - home.top, right: right - home.left, bottom: floor - home.top };
  }

  function mark(view) {
    const chip = $("model").getBoundingClientRect();
    return chip.top >= view.top ? chip : null;
  }

  function brim() {
    if (front()) return 0;
    const view = frame();
    return view ? Math.round(view.top - parseFloat(getComputedStyle($("frame")).marginTop) - $("stage").getBoundingClientRect().top) : 0;
  }

  function under() {
    const view = frame();
    const chip = view && mark(view);
    return chip ? { left: view.left, right: view.right, top: chip.bottom, bottom: view.bottom } : view;
  }

  const lifted = (node) => parseFloat(getComputedStyle(node).translate.split(" ")[1]) || 0;

  function legendBox() {
    const box = $("legend").getBoundingClientRect();
    const side = document.querySelector(".side");
    const node = side.classList.contains("raised") ? side : $("legend");
    const lift = lifted(node) + (parseFloat(getComputedStyle(node).getPropertyValue("--raise")) || 0);
    return lift === 0 ? box : { left: box.left, right: box.right, top: box.top - lift, bottom: box.bottom - lift };
  }

  function ground() {
    const drawer = $("time").hidden ? 0 : parseFloat(getComputedStyle(document.documentElement).getPropertyValue("--drawer"));
    return document.querySelector(".dock").getBoundingClientRect().top - Math.max(0, drawer - OVER);
  }

  function sceneAreas() {
    const open = front();
    if (open) return [open];
    if (low()) return [{ left: 0, right: $("stage").clientWidth, top: foot(), bottom: $("stage").clientHeight, margin: 8 }];
    const rejected = document.querySelectorAll(".key.rejected");
    const shown = rejected[0]?.classList.contains("on");
    for (const key of rejected) key.classList.add("on");
    placeBars();
    const area = freeArea();
    const legend = legendBox();
    const brief = $("brief").getBoundingClientRect();
    const hint = $("hint").getBoundingClientRect();
    for (const key of rejected) key.classList.toggle("on", shown);
    placeBars();
    const view = frame();
    const deep = foot();
    if (view) {
      if (view.height < 1 || (document.documentElement.dataset.sheet === "full" && sheet().kept.half === "full") || document.documentElement.classList.contains("moving") || sheet().dragging) return [];
      const stage = $("stage").getBoundingClientRect();
      const local = (box) => ({ left: box.left - stage.left, right: box.right - stage.left, top: box.top - stage.top, bottom: box.bottom - stage.top });
      const free = local(view);
      const room = { ...free, view: free, margin: 8 };
      if (document.documentElement.dataset.sheet !== "peek") {
        const keys = local(thin(view) ? rows() : brief);
        const above = { ...room, bottom: keys.top - deep };
        const chip = mark(view);
        if (split()) return [chip ? { ...above, top: local(chip).bottom } : above];
        if (!chip) return [{ ...room, avoid: [keys] }, above];
        const icon = local(chip);
        return [
          { ...room, avoid: [keys, icon] },
          { ...room, left: icon.right, avoid: [keys] },
          { ...room, top: icon.bottom, avoid: [keys] },
          { ...above, avoid: [icon] },
          { ...above, left: icon.right },
          { ...above, top: icon.bottom },
        ];
      }
      const keys = local(thin(view) ? rows() : legend);
      const line = local(hint);
      return [{ ...room, avoid: [keys, line] }, { ...room, bottom: line.top - 8, avoid: [keys] }, { ...room, bottom: keys.top - 8 }].slice(split() ? 2 : 0).map((area) => ({ ...area, bottom: area.bottom - deep }));
    }
    if (large) return [{ left: 0, right: innerWidth, top: deep && area.top + deep, bottom: innerHeight }];
    const floor = document.querySelector(".dock").getBoundingClientRect().top - (hint.height && hint.height + OVER);
    return [{ ...area, top: area.top + deep, bottom: Math.min(floor - 16, ground()), beside: legend }];
  }

  const thin = (view) => split() && view.height < THIN;

  function rows() {
    const view = frame();
    const peek = document.documentElement.dataset.sheet === "peek";
    if (view && thin(view)) return { left: view.left, right: view.right, top: view.bottom - (peek ? PAUSED : 0), bottom: view.bottom };
    return $(!view || peek ? "legend" : "brief").getBoundingClientRect();
  }

  const scale = () => parseFloat(getComputedStyle(document.documentElement).getPropertyValue("--k")) || 1;
  const foot = () => (split() ? FOOT * scale() : 0);

  function strait() {
    const view = frame();
    const { left, top } = freeArea();
    const stage = $("stage").getBoundingClientRect();
    const half = (FOOT * scale()) / 2;
    const y = (view ? rows().top - half : low() ? top + half : top - 10 + half) - stage.top;
    const from = left - stage.left;
    return { ends: [view || low() ? from + EDGE : from, stage.width - EDGE], right: stage.width, foot: view || low() ? 0 : stage.bottom - document.querySelector(".dock").getBoundingClientRect().top, y, hangs: Boolean(view), corner: [from + 10, top + 10 - stage.top], scale: scale() };
  }

  function enlarge(on) {
    large = on && !frame() && !low();
    document.documentElement.classList.toggle("large", large);
  }

  function tightAreas() {
    if (front()) return [front()];
    const root = document.documentElement;
    const height = root.dataset.sheet;
    if ((height === "full" && (spans() || sheet().kept.half === "full")) || root.classList.contains("moving") || sheet().dragging) return [];
    const text = $("caption").querySelector(".scroll");
    const top = text.scrollTop;
    const size = root.style.getPropertyValue("--sheet");
    root.style.removeProperty("--sheet");
    const areas = [...new Set(Object.values(sheet().kept))].flatMap((stop) => {
      root.dataset.sheet = stop;
      return sceneAreas().slice(-1).map(({ avoid, view, ...area }) => area);
    });
    root.dataset.sheet = height;
    if (size) root.style.setProperty("--sheet", size);
    text.scrollTop = top;
    const tall = (area) => area.bottom - area.top;
    return areas.sort((a, b) => tall(a) - tall(b)).slice(0, 1);
  }

  let broad = 0;

  function placeBars() {
    const side = document.querySelector(".side");
    const dock = document.querySelector(".dock");
    side.style.bottom = "";
    dock.classList.remove("tight");
    dock.style.maxWidth = "";
    const view = frame();
    document.documentElement.classList.toggle("thin", Boolean(view) && thin(view));
    if (view || low()) {
      $("hud").style.left = "";
      dock.style.left = "";
      side.classList.remove("raised");
      Object.assign($("hint").style, { left: "", bottom: "", maxWidth: "" });
      return;
    }
    const start = freeArea().left;
    let end = side.getBoundingClientRect().left - 16;
    if (lab() && !large) {
      const slider = dock.querySelector('.lab input[type="range"]');
      const least = () => dock.offsetWidth - (slider ? slider.offsetWidth - parseFloat(getComputedStyle(slider).minWidth) : 0);
      const wide = least();
      dock.classList.add("tight");
      if (least() > end - start) {
        side.style.bottom = `${innerHeight - dock.getBoundingClientRect().top + 16}px`;
        end = innerWidth - 22;
      }
      dock.classList.toggle("tight", wide > end - start);
      dock.style.maxWidth = `${end - start}px`;
    }
    side.classList.toggle("raised", Boolean(side.style.bottom));
    const { left, right, top } = freeArea();
    const { left: edge, top: brow } = side.getBoundingClientRect();
    const bar = dock.getBoundingClientRect();
    const hint = $("hint");
    const beside = !large && bar.top - 16 > brow;
    hint.style.maxWidth = beside ? `${edge - APART - left}px` : "";
    const half = hint.getBoundingClientRect().width / 2;
    const centre = (left + right) / 2;
    hint.style.setProperty("--brow", `${top - OVER + LIFT}px`);
    hint.style.setProperty("--axis", `${centre}px`);
    $("stage").style.setProperty("--eaves", `${top - OVER}px`);
    $("stage").style.setProperty("--sill", `${bar.top + OVER}px`);
    const middle = large ? centre : (left + end - 8) / 2;
    const model = $("model");
    const chip = large && !model.classList.contains("open") ? model.getBoundingClientRect().right + 16 + bar.width / 2 : 0;
    const axis = Math.max(middle, left + half, chip);
    $("hud").style.left = `${centre}px`;
    dock.style.transition = bar.width === broad ? "" : "none";
    broad = bar.width;
    dock.style.left = `${large ? axis : Math.max(left + bar.width / 2, Math.min(axis, end - bar.width / 2))}px`;
    Object.assign(hint.style, { left: `${beside ? Math.min(axis, edge - APART - half) : axis}px`, bottom: `${innerHeight - bar.top + 16}px` });
  }

  function wheelCentre() {
    const area = hidden() ? $("stage").getBoundingClientRect() : freeArea();
    return { x: (area.left + area.right) / 2, y: (area.top + area.bottom) / 2 };
  }

  function sceneMiddle() {
    const area = freeArea();
    if (low()) return { x: (area.left + area.right) / 2, y: (area.top + area.bottom) / 2 + scrollY };
    const card = document.querySelector(".pin").getBoundingClientRect();
    const high = card.top + card.bottom < area.top + area.bottom;
    const top = card.height && high ? Math.max(area.top, card.bottom) : area.top;
    const bottom = card.height && !high ? Math.min(area.bottom, card.top) : area.bottom;
    return { x: (area.left + area.right) / 2, y: (top + bottom) / 2 };
  }

  function corner() {
    const view = frame();
    const keys = rows();
    return view ? { x: view.right - 8, y: keys.top - lifted($("legend")) - 8 - foot(), top: view.top + 8 } : { x: keys.right, y: keys.top - 12, top: 0 };
  }

  function dialogBox() {
    if (frame() || low()) return null;
    if (front()) return { left: (innerWidth - LIST.width) / 2, top: LIST.top, width: LIST.width, height: innerHeight - 2 * LIST.top };
    const column = document.querySelector(".left").getBoundingClientRect();
    return { left: column.left, top: column.top, width: column.width, height: $("model").getBoundingClientRect().top - 10 - column.top };
  }

  return {
    frame,
    low,
    stage,
    clearing,
    under,
    brim,
    areas: sceneAreas,
    tight: tightAreas,
    placeBars,
    get large() {
      return large;
    },
    enlarge,
    hidden,
    behind,
    centre: wheelCentre,
    middle: sceneMiddle,
    corner,
    strait,
    box: dialogBox,
  };
}
