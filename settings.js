import { flip, load, save, scheme, shows } from "./prefs.js";
import { tie } from "./tie.js";
import { UI } from "./words.js";

export const LANGS = Object.keys(UI);

export function settings(coarse) {
  const { dataset, lang } = document.documentElement;
  const light = matchMedia("(prefers-color-scheme: light)");
  const own = {
    lang,
    view: load("sim:view", ["front", "iso"], coarse ? "front" : "iso"),
    readout: load("sim:readout", ["both", "strip", "labels", "none"], "both"),
    names: load("sim:names", ["shown", "hidden"], "shown"),
    theme: load("sim:theme", ["light", "dark", "system"], "dark"),
    graphics: load("sim:graphics", ["full", "simple"], "full"),
    get ui() {
      return UI[own.lang];
    },
    tie: (text) => tie(text, own.lang),
    trouble(name) {
      const { title, text, button } = own.ui.trouble[name];
      return { title: own.tie(title), text: own.tie(text), button };
    },
    other() {
      const lang = LANGS.find((id) => id !== own.lang);
      return { lang, name: UI[lang].native };
    },
    shows: (part) => shows(own.readout, part),
    named: () => own.names === "shown",
    simple: () => own.graphics === "simple",
    scheme: () => scheme(own.theme, light.matches),
    follow: (act) => light.addEventListener("change", act),
    set(name, value) {
      own[name] = value;
      save(`sim:${name}`, value);
      mark();
    },
    flip: (part) => own.set("readout", flip(own.readout, part)),
  };
  const mark = () => Object.assign(dataset, { readout: own.readout, names: own.names });
  mark();
  return own;
}
