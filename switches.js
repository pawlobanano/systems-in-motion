import { buzz, touch } from "./buzz.js";
import { choice, toggle } from "./choice.js";
import { dissolve } from "./dissolve.js";
import { $, element } from "./dom.js";
import { LANGS } from "./settings.js";
import { UI } from "./words.js";

const vibrates = () => matchMedia("(pointer: coarse)").matches && Boolean(navigator.vibrate);
const NATIVE = Object.fromEntries(LANGS.map((id) => [id, UI[id].native]));

export function switches({ engine, prefs, colours, leave, event, top, all }) {
  const pick = {
    view(to) {
      if (to === prefs.view) return;
      leave();
      event("view");
      prefs.set("view", to);
      engine.diorama.setView(to);
      top();
    },
    lang(to) {
      if (to === prefs.lang) return;
      prefs.set("lang", to);
      event("lang");
      all();
    },
    theme(to) {
      prefs.set("theme", to);
      dissolve(() => {
        colours.theme();
        top();
      });
    },
    graphics() {
      prefs.set("graphics", prefs.simple() ? "full" : "simple");
      colours.theme();
      show();
    },
  };

  const view = choice(
    "view",
    "rotate",
    [
      { id: "front", code: "0°", short: "0°" },
      { id: "iso", code: "45°", short: "45°" },
    ],
    pick.view,
  );
  const lang = choice(
    "lang",
    "globe",
    LANGS.map((id) => ({ id, code: id.toUpperCase(), lang: id })),
    pick.lang,
  );
  const listed = element("button", { type: "button", role: "menuitemcheckbox", tabIndex: -1 });
  const graphics = [$("graphics"), listed];
  for (const row of graphics) row.onclick = pick.graphics;
  const theme = choice(
    "theme",
    null,
    [
      { id: "light", glyph: "sun" },
      { id: "dark", glyph: "moon" },
      { id: "system", glyph: "monitor" },
    ],
    pick.theme,
    listed,
  );
  $("buzz").onclick = (event) => {
    touch.flip();
    buzz("line", event);
    show();
  };

  function show() {
    const { ui } = prefs;
    view(prefs.view, ui.views.group, ui.views);
    lang(prefs.lang, ui.language, NATIVE);
    theme(prefs.theme, ui.themes.group, ui.themes);
    $("buzz").hidden = !vibrates();
    toggle($("buzz"), "vibrate", { name: ui.touch.buzz }, touch.on(), ui.wheel);
    for (const row of graphics) toggle(row, "leaf", ui.graphics, prefs.simple(), ui.wheel);
  }

  return { lang: pick.lang, view: pick.view, show };
}
