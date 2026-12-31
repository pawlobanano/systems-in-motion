import { $ } from "./dom.js";
import { takesSpace } from "./focus.js";

export function hotkeys({ busy, escape, browse, help, face, lab, step, compare, slide, pull, seek, large, leave }) {
  const press = (id) => $(id).click();

  document.addEventListener("keydown", (event) => {
    const { key, repeat, target } = event;
    if (repeat && (key === "Enter" || key === " ") && target.ariaHasPopup) return event.preventDefault();
    if (busy() || event.metaKey || event.ctrlKey || event.altKey) return;
    if (key === "Escape" && escape()) return;
    if (key === "/" && !target.matches?.('input:not([type="range"])')) {
      event.preventDefault();
      browse();
      return;
    }
    if (face.on && (face.plain || !" ,.".includes(key))) return face.key(key);
    const range = target.matches?.('input[type="range"]');
    if (target.matches?.("input") && (!range || key.startsWith("Arrow"))) return;
    if (key === "?") help();
    else if ((key === "ArrowRight" || key === "ArrowLeft") && slide(key)) event.preventDefault();
    else if (key === "ArrowRight") step(1);
    else if (key === "ArrowLeft") step(-1);
    else if (key === " " && !takesSpace(target)) {
      event.preventDefault();
      if (!repeat) press("pause");
    } else if (key === "r" || key === "R") {
      if (!repeat) press("replay");
    } else if (key === "l" || key === "L") press(lab() ? "mode-lesson" : "mode-lab");
    else if (key === "c" || key === "C") compare();
    else if (key === "e" || key === "E") pull();
    else if (key === ",") seek(-1);
    else if (key === ".") seek(1);
    else if (key === "f" || key === "F") large();
    else if (key === "Escape" && !repeat) leave();
  });
}
