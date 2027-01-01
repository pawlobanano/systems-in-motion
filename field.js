import { layer } from "./back.js";
import { wayBack } from "./focus.js";

const GAP = 8;

export function grown(from, to) {
  return `inset(${from.top - to.top}px ${to.right - from.right}px ${to.bottom - from.bottom}px ${from.left - to.left}px round 16px)`;
}

export const covers = (card, view) => card.left - GAP <= view.left && card.right + GAP >= view.right && card.bottom + GAP >= view.bottom;

export function field(chip, card, leave) {
  let back = null;
  let watcher = null;
  let forget = null;
  let growth = null;
  const aim = () => card.style.setProperty("--from", grown(chip.getBoundingClientRect(), card.getBoundingClientRect()));

  function fit() {
    if (growth?.playState === "running") return;
    const text = card.querySelector(".scroll");
    card.classList.remove("tall");
    card.classList.toggle("tall", text.scrollHeight > text.clientHeight);
  }

  return {
    fit,
    open() {
      fit();
      card.style.transition = "none";
      aim();
      getComputedStyle(card).clipPath;
      card.style.transition = "";
      back = wayBack();
      watcher = globalThis.CloseWatcher ? new CloseWatcher() : null;
      if (watcher) watcher.onclose = leave;
      forget = layer(leave);
    },
    turn(draw) {
      const from = card.offsetHeight;
      growth?.cancel();
      draw();
      fit();
      const to = card.offsetHeight;
      if (from === to || matchMedia("(prefers-reduced-motion: reduce)").matches) return;
      const tall = [from, to].map((size) => `${size}px`);
      growth = card.animate({ height: tall, maxHeight: tall }, { duration: 300, easing: "ease" });
    },
    close() {
      aim();
      watcher?.destroy();
      forget();
      if (card.contains(document.activeElement)) back();
    },
  };
}
