import { layer } from "./back.js";
import { wayBack } from "./focus.js";

export function modal(dialog, { closed, closing = () => {}, press = () => {}, spare }) {
  let pressed = null;
  let place = null;
  let back = null;
  let leave = null;

  function close() {
    if (dialog.open) dialog.close();
  }

  function fit() {
    const box = place();
    if (box) {
      delete dialog.dataset.fit;
      Object.assign(dialog.style, { left: `${box.left}px`, top: `${box.top}px`, width: `${box.width}px`, maxHeight: `${box.height}px` });
    } else {
      dialog.dataset.fit = "screen";
      Object.assign(dialog.style, { left: "", top: "", width: "", maxHeight: "" });
    }
  }

  function open(at) {
    place = at;
    back = wayBack(spare);
    fit();
    dialog.showModal();
    leave = layer(close);
  }

  dialog.addEventListener("keydown", (event) => {
    if (event.key !== "Escape") return;
    event.preventDefault();
    event.stopPropagation();
    close();
  });
  dialog.addEventListener("mousedown", (event) => {
    pressed = event.target;
    press(event);
  });
  dialog.addEventListener("mouseup", (event) => {
    if (event.target !== dialog) pressed = null;
  });
  dialog.addEventListener("click", (event) => {
    if (event.target === dialog && pressed === dialog) close();
  });
  dialog.addEventListener("contextmenu", (event) => {
    if (event.target === dialog) event.preventDefault();
  });
  dialog.addEventListener("close", () => {
    leave();
    closing();
    back();
    closed();
  });
  window.addEventListener("resize", () => {
    if (dialog.open) fit();
  });
  window.addEventListener("hashchange", () => close());

  return { open, close, opened: () => dialog.open, covers: () => dialog.open && dialog.dataset.fit === "screen" };
}
