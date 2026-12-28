import { idle } from "./idle.js";

const BEAT = 0.2;
const INPUTS = ["pointerdown", "pointermove", "pointerup", "click", "wheel", "keydown", "scroll", "input", "hashchange", "resize"];

export function slumber({ engine, stops, beat, changed, seen }) {
  const clock = idle();
  let asleep = false;
  let alarm = 0;
  let timer = 0;

  function sleep(covered) {
    const on = covered || asleep || stops();
    engine.world.sleep(on, covered);
    if (on === !timer) return;
    clearInterval(timer);
    timer = on ? 0 : setInterval(() => beat(BEAT), BEAT * 1000);
  }

  function check() {
    const wait = clock.wait(performance.now());
    clearTimeout(alarm);
    alarm = wait && setTimeout(check, wait);
    if (asleep === !wait) return;
    asleep = !wait;
    changed(asleep);
  }

  function poke(event) {
    if (event instanceof MouseEvent && event.target === document.documentElement) return;
    clock.input(performance.now());
    if (asleep) check();
    if (event?.type !== "pointermove") engine.world.ask();
  }

  function focus(on) {
    clock.focus(performance.now(), on);
  }

  function show() {
    clock.show(performance.now(), !document.hidden);
  }

  return {
    on: () => asleep,
    poke,
    sleep,
    start() {
      for (const type of INPUTS) addEventListener(type, poke, { capture: true, passive: true });
      addEventListener("focus", () => {
        focus(true);
        check();
      });
      addEventListener("blur", () => {
        focus(false);
        check();
      });
      document.addEventListener("visibilitychange", () => {
        show();
        check();
        seen();
      });
      focus(document.hasFocus());
      show();
      sleep(false);
      check();
    },
  };
}
