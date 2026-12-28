import { href } from "./place.js";
import { load, recall, save } from "./prefs.js";

const places = (lessons) => lessons.flatMap((lesson) => [...lesson.steps.map((_, index) => href({ lesson, index })), ...(lesson.lab ? [href({ lesson, lab: true })] : [])]);

export function trail(lessons, store) {
  const saved = () => recall("sim:read", store).split(" ").filter(Boolean);
  const read = new Set(saved());
  let last = load("sim:place", places(lessons), "", store);
  return {
    last: () => last,
    keep(here) {
      last = href(here);
      save("sim:place", last, store);
      if (here.lab || read.has(last)) return;
      for (const place of [...saved(), last]) read.add(place);
      save("sim:read", [...read].join(" "), store);
    },
    read: (lesson) => lesson.steps.map((_, index) => read.has(href({ lesson, index }))),
  };
}
