import { $ } from "./dom.js";

export function timeline({ engine, prefs, versus, first, stands, reads, changed, moved }) {
  const own = {
    loop: () => engine.diorama.loop(),
    now: () => engine.diorama.now(),
    seek(t, opens) {
      engine.diorama.seek(t, opens);
      changed();
    },
    stands,
  };
  const shown = {
    ...own,
    loop() {
      const loop = versus().loop();
      return loop && { ...loop, first: first() };
    },
    name(event) {
      const { kind, what, again } = versus().tell(event);
      return prefs.tie(versus().named(event, prefs.ui.time.events[kind](what, again)));
    },
    open(on, alone) {
      const shows = on && !(alone && reads());
      const { classList } = document.documentElement;
      if (classList.contains("drawer-open") !== shows) {
        classList.toggle("drawer-open");
        moved();
      }
      if (!shows && $("drawer").contains(document.activeElement)) $("pause").focus();
      return shows;
    },
    turn: (part) => $("pause").style.setProperty("--played", Math.max(0, part).toFixed(4)),
    speed: () => engine.diorama.speed,
    pace(speed) {
      engine.diorama.speed = speed;
      engine.world.ask();
    },
  };
  return { own, shown };
}
