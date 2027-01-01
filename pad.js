import { track } from "./roll.js";
import { fading } from "./swipe.js";

const APART = 120;
const CLEAR = 6;

export function pad(box, { able, start, push, drop }) {
  const fades = fading();
  let was = -Infinity;
  let across = 0;
  let along = 0;
  let spent = false;
  let trail = null;
  let timer = 0;
  let place = 0;

  function stop() {
    clearTimeout(timer);
    trail = null;
  }

  function loosen(speed) {
    stop();
    drop(speed);
  }

  box.addEventListener(
    "wheel",
    (event) => {
      const { deltaX, deltaY, deltaMode, ctrlKey, timeStamp, momentum } = event;
      if (ctrlKey || deltaMode) return;
      if (timeStamp - was > APART) {
        across = along = 0;
        spent = false;
        fades.clear();
      }
      was = timeStamp;
      if (!trail) {
        across += Math.abs(deltaX);
        along += Math.abs(deltaY);
      }
      if (across <= along) return;
      event.preventDefault();
      const glides = momentum ?? fades.next(Math.hypot(deltaX, deltaY));
      if (!glides) spent = false;
      if (spent || across < CLEAR || !able()) return;
      if (!trail) {
        place = start();
        trail = track();
        trail.add(timeStamp, place);
      }
      if (glides) {
        spent = true;
        return loosen(trail.speed(timeStamp));
      }
      place -= deltaX;
      push(place);
      trail.add(timeStamp, place);
      clearTimeout(timer);
      timer = setTimeout(loosen, APART, 0);
    },
    { passive: false },
  );

  return stop;
}
