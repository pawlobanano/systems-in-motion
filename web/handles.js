import { element } from "./dom.js";

export function handles(shapes, open) {
  for (const { id, root, name } of shapes) {
    const old = root.querySelector(".label-key");
    const key = old ?? element("button", { type: "button", className: "label-key", ariaHasPopup: "dialog" });
    if (!old) root.append(key);
    key.ariaLabel = name;
    key.onclick = () => open(id, key);
  }
}
