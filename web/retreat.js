import { held } from "./focus.js";

const QUIET = 2000;
const BARS = ".top, .dock, .model";
const OVER = ".top, .hud, .dock";
const BUSY = `:is(${OVER}):is(:hover, :active, :has([aria-expanded="true"])), dialog[open], .wheel-layer.open`;

export function retreat(root = document.documentElement) {
  let on = false;
  let timer = 0;
  let at = "";
  const box = (name) => document.querySelector(name).getBoundingClientRect();
  const wakes = {
    pointermove({ clientY, screenX, screenY }) {
      const spot = `${screenX} ${screenY}`;
      if (at === spot) return false;
      at = spot;
      return clientY <= box(".top").bottom || clientY >= box(".dock").top;
    },
    pointerdown: ({ pointerType }) => pointerType !== "mouse",
    focusin: ({ target }) => Boolean(target.closest?.(BARS)),
  };
  function wait() {
    clearTimeout(timer);
    timer = on && setTimeout(leave, QUIET);
  }
  function leave() {
    if (document.querySelector(BUSY) || held()?.closest(OVER)) wait();
    else root.classList.add("bare");
  }
  function show() {
    root.classList.remove("bare");
    wait();
  }
  for (const [type, wake] of Object.entries(wakes)) addEventListener(type, (event) => on && wake(event) && show(), { capture: true, passive: true });
  return (large) => {
    on = large;
    show();
  };
}
