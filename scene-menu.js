import { $ } from "./dom.js";
import { menu } from "./menu.js";
import { press } from "./pause.js";
import { wheel } from "./wheel.js";

export function sceneMenu({ engine, prefs, space, sheet, touch, stands, ends, blocked, opens, large, view }) {
  const toggle = (part) => {
    prefs.flip(part);
    engine.diorama.focus();
  };
  const act = {
    large,
    strip: () => toggle("strip"),
    names() {
      prefs.set("names", prefs.named() ? "hidden" : "shown");
      engine.diorama.names = prefs.named();
    },
    numbers: () => toggle("labels"),
    view,
    replay: () => $("replay").click(),
    pause: () => $("pause").click(),
  };

  const items = () => {
    const frame = Boolean(space.frame());
    const { ui, tie, view } = prefs;
    return menu(ui, { view, big: frame ? sheet().height === "peek" : space.large, touch: touch(), strip: prefs.shows("strip"), wide: !frame, names: prefs.named(), numbers: prefs.shows("labels"), press: press({ stands: stands(), ends: ends() }), tie }, act);
  };

  const own = wheel(
    $("stage"),
    () => {
      opens();
      return items();
    },
    blocked,
    engine.lens,
  );

  for (const button of document.querySelectorAll('.tool[data-part="scene"]')) {
    button.onclick = engine.staged(() => {
      const { x, y } = space.centre();
      const { left, top, width, height } = button.getBoundingClientRect();
      own.open(x, y, { x: left + width / 2, y: top + height / 2 });
    });
  }

  return { ...own, items };
}
