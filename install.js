import { safari } from "./safari.js";

const NEXT = 500;

const apart = matchMedia("(display-mode: standalone), (display-mode: minimal-ui)");
const byHand = safari(navigator);
const heard = new Set();
let offer = null;
let asks = false;
let done = false;

const tell = () => heard.forEach((run) => run());
const inside = () => apart.matches || Boolean(navigator.standalone);

function hold(event) {
  offer = event;
  asks = false;
  tell();
}

addEventListener("beforeinstallprompt", (event) => {
  event.preventDefault();
  hold(event);
});
addEventListener("appinstalled", () => {
  done = true;
  hold(null);
});
apart.addEventListener("change", tell);

export const install = {
  done: () => done || inside(),
  inside,
  way() {
    if (inside()) return "";
    return offer || asks ? "prompt" : byHand;
  },
  follow: (run) => heard.add(run),
  async ask() {
    if (!offer) return false;
    const event = offer;
    offer = null;
    asks = true;
    const { outcome } = await event.prompt().catch(() => ({}));
    const taken = outcome === "accepted";
    if (taken) hold(null);
    else setTimeout(() => asks && hold(null), NEXT);
    return taken;
  },
};
