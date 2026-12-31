import { key } from "./place.js";

const CALM = 4;
const READS = 5;

export function invite({ able, lessons, read, here, left }) {
  let place = "";
  let since = 0;
  let on = false;

  const finished = (at) => lessons.some((lesson) => read(lesson).every(Boolean) && (at.lab || at.lesson !== lesson));

  return () => {
    const at = here();
    if (key(at) !== place) {
      place = key(at);
      since = performance.now();
      on = false;
    }
    const calm = performance.now() - since >= CALM * 1000;
    on = able() && finished(at) && (on ? left() > 0 : calm && left() >= READS);
    return on;
  };
}
