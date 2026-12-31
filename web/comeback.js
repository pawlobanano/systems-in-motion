import { $ } from "./dom.js";
import { held } from "./focus.js";
import { recall, save } from "./prefs.js";

const KEY = "sim:return";
const NIL = 0.02;
const store = () => sessionStorage;

function read() {
  try {
    const found = JSON.parse(recall(KEY, store));
    return found.address === location.hash ? found : null;
  } catch {
    return null;
  }
}

export function comeback({ engine, run, rests, spot, sheet, space, stack, visit, versus, prefs, tried, busy }) {
  let was = read();
  const text = () => $("caption").querySelector(".scroll");
  const lines = () => [...text().querySelectorAll(".line")];
  const loose = () => space.large || "loose" in document.documentElement.dataset;
  const fleeting = () => !run.loop() && (rests.paused() || tried());
  const still = () => $("caption").classList.contains("still");

  function address() {
    const loop = run.loop();
    const posed = loop && still() && Math.abs(run.now().t - loop.still) < NIL;
    return spot.current().front || posed || !loop || engine.world.refused ? visit.plain() : visit.moment();
  }

  function plays() {
    const alone = run.loop() && run.now().ends && !document.documentElement.classList.contains("drawer-open");
    return !rests.stands() || Boolean(alone);
  }

  if (was) addEventListener("hashchange", () => (was = null), { once: true });

  return {
    able() {
      if (engine.loading || busy() || stack().refused("change")) return false;
      return Boolean(spot.current().front) || !(versus().on || loose() || fleeting());
    },
    keep() {
      const { height, size } = sheet();
      const now = {
        address: address(),
        height,
        size,
        top: text().scrollTop,
        page: scrollY,
        still: still(),
        line: lines().findIndex(({ ariaPressed }) => ariaPressed === "true"),
        focus: held()?.id ?? "",
        view: prefs.view,
        turn: engine.world.turned(),
        speed: engine.diorama.speed,
        paused: rests.paused(),
        plays: plays(),
        linked: visit.on(),
        labs: spot.kept(),
      };
      save(KEY, JSON.stringify(now), store);
      return now.address;
    },
    first() {
      if (!was) return;
      spot.take(was.labs);
      prefs.view = engine.diorama.view = was.view;
      engine.diorama.speed = was.speed;
      if (was.paused) rests.toggle();
    },
    text() {
      if (!was) return;
      spot.take(was.labs);
      $("caption").classList.toggle("still", was.still);
      if (was.height !== "peek" && space.frame()) sheet().stay(was.height, was.size);
      text().scrollTop = was.top;
      scrollTo(0, was.page);
      if (was.focus) $(was.focus).focus({ preventScroll: true });
    },
    async seen() {
      if (was && document.hidden) await new Promise((done) => document.addEventListener("visibilitychange", done, { once: true }));
    },
    scene() {
      save(KEY, "", store);
      if (!was) return;
      if (was.plays) rests.play();
      if (!was.linked) visit.leave();
      if (was.turn) engine.world.turnTo(was.turn);
      lines()[was.line]?.click();
    },
  };
}
