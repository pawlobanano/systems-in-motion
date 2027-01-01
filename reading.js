import { caption, crowd, farewell, page } from "./caption.js";
import { $ } from "./dom.js";
import { lessons, local } from "./lessons/index.js";
import { ahead } from "./onward.js";
import { href } from "./place.js";

export function reading({ prefs, filled, chosen, opened, pause, touch, sheet, guides, link }) {
  const box = $("caption");
  let told = "";

  function onwards(here) {
    const { onward: words } = prefs.ui;
    const titles = { lab: ({ lesson }) => lesson.lab.step(chosen(lesson)).title, lesson: ({ lesson }) => lesson.title, end: () => words.last };
    return ahead(here, lessons, opened).map((place) => ({ kind: place.kind, lesson: place.lesson.id, href: href(place), name: words[place.kind], title: prefs.tie(local(titles[place.kind](place), prefs.lang)) }));
  }

  const text = (here) => page(here, prefs.ui, prefs.lang, touch, onwards(here));

  return {
    ahead(place, next) {
      if (place.front) {
        farewell(next, prefs.ui.onward);
        return null;
      }
      const here = filled(place);
      const words = text(here);
      caption(next, words, prefs.ui, prefs.lang, { stays: false, link });
      next.classList.toggle("still", pause.rests(here.step) && Boolean(words.alt));
      guides().ahead(here, prefs.lang);
      crowd(next);
      return here;
    },
    show(here, fresh, { stays, linked } = {}) {
      const own = text(here);
      const words = JSON.stringify(own);
      const open = box.classList.contains("still");
      const opens = fresh ? Boolean(own.alt) && pause.stands() && !linked : open;
      if (words === told && opens === open) return null;
      const { size } = sheet();
      box.classList.toggle("still", opens);
      if (words !== told) {
        caption(box, own, prefs.ui, prefs.lang, { stays, link });
        $("grip").setAttribute("aria-label", prefs.ui.sheet.grip);
        crowd(box);
        told = words;
      }
      sheet().fit();
      return size;
    },
  };
}
