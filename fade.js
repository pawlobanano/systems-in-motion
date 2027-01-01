import { sighted } from "./sight.js";

const LASTS = 900;
const LEAVES = 120;
const MOST = 2;

const going = [];

export function clear() {
  for (const own of going) {
    if (own.leaves) continue;
    own.leaves = true;
    own.move.updatePlaybackRate(Math.max(1, (own.lasts - own.move.currentTime) / LEAVES));
  }
}

export function fade(world, change, lasts = LASTS) {
  if (!world.awake) return change();
  clear();
  if (going.length === MOST) going[0].drop();
  const past = world.shot();
  past.className = "faded";
  world.renderer.domElement.after(past);
  const quit = sighted(world, clear);
  change();
  const own = {
    lasts,
    leaves: false,
    move: past.animate([{ opacity: 1 }, { opacity: 0 }], { duration: lasts, easing: "ease-in-out", fill: "forwards" }),
    drop() {
      const i = going.indexOf(own);
      if (i < 0) return;
      going.splice(i, 1);
      quit();
      past.remove();
    },
  };
  going.push(own);
  own.move.finished.finally(own.drop);
}
