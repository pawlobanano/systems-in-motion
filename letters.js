import { load, save } from "./prefs.js";

export const muted = ({ key, metaKey, ctrlKey, altKey, target }) => key.length === 1 && key !== " " && !metaKey && !ctrlKey && !altKey && !target.matches?.('input[type="text"]');

export const lettersOn = () => load("sim:letters", ["on", "off"], "on") === "on";

export function letters(changed = () => {}) {
  let on = lettersOn();
  window.addEventListener("keydown", (event) => !on && muted(event) && event.stopImmediatePropagation(), true);
  return {
    on: () => on,
    flip() {
      on = !on;
      save("sim:letters", on ? "on" : "off");
      changed();
    },
  };
}
