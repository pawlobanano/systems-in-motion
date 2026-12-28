import { load, save } from "./prefs.js";

const WORDS = {
  tick: { lasts: 6, apart: 80 },
  back: { lasts: 6, apart: 120 },
  line: { lasts: 12, apart: 120 },
  arrive: { lasts: 12, apart: 120 },
  end: { lasts: 12, apart: 300 },
  open: { lasts: 20, apart: 300 },
  break: { lasts: 20, apart: 400 },
};
const SPOKEN = ["line", "end", "open", "break"];
const RINGS = 120;

export function buzzer({ spoken = SPOKEN, now = () => performance.now(), store } = {}) {
  const said = {};
  let last = { lasts: 0, t: -Infinity };
  let on = load("sim:buzz", ["on", "off"], "on", store) === "on";

  return {
    say(word, event) {
      if (!on || event?.pointerType !== "touch" || !spoken.includes(word) || !navigator.userActivation?.hasBeenActive) return;
      const { lasts, apart } = WORDS[word];
      const t = now();
      if (t - said[word] < apart || (lasts < last.lasts && t - last.t < RINGS)) return;
      said[word] = t;
      last = { lasts, t };
      navigator.vibrate?.(lasts);
    },
    on: () => on,
    flip() {
      on = !on;
      save("sim:buzz", on ? "on" : "off", store);
    },
  };
}

export const touch = buzzer();
export const buzz = touch.say;
