import { buzz } from "./buzz.js";
import { inside } from "./ruler.js";
import { SLOP } from "./tap.js";

const QUICK = 300;
const BRIEF = 400;
const FINGER = { slop: SLOP, reach: 16 };
const MOUSE = { slop: 3, reach: 6 };

const kind = ({ pointerType }) => (pointerType === "mouse" ? MOUSE : FINGER);

export function sweep({ zone, track, hand, near }) {
  let ruler = null;
  let at = 0;
  let finger = null;

  function place(x) {
    const { left, width } = track.getBoundingClientRect();
    return inside((x - left) / width);
  }

  function hold(next) {
    finger = next;
    if (finger) zone.dataset.held = finger.type;
    else delete zone.dataset.held;
  }

  function go(event) {
    const next = place(event.clientX + finger.off);
    const { i } = ruler.under(next);
    const end = next === 0 || next === 1;
    hand.slide(ruler.time(next));
    if (i !== finger.mark) buzz("tick", event);
    if (end && !finger.end) buzz("end", event);
    Object.assign(finger, { mark: i, end });
  }

  function flicks({ clientX, clientY, timeStamp }) {
    const [across, along] = [Math.abs(clientX - finger.x), Math.abs(clientY - finger.y)];
    return finger.type !== "mouse" && along > across && Math.hypot(across, along) >= SLOP && timeStamp - finger.t < QUICK;
  }

  const taps = ({ clientY, timeStamp }) => !finger.moves && Math.abs(clientY - finger.y) < SLOP && timeStamp - finger.t < BRIEF;

  function back() {
    hand.back();
    hold(null);
  }

  zone.addEventListener("pointerdown", (event) => {
    if (event.button || event.ctrlKey || !hand.grip()) return;
    const { pointerId: id, pointerType: type, clientX: x, clientY: y, timeStamp: t } = event;
    const { left, width } = track.getBoundingClientRect();
    const on = Math.abs(place(x) - at) * width <= kind(event).reach;
    hold({ id, type, x, y, t, off: on ? left + at * width - x : 0, moves: false, mark: ruler.under(at).i, end: at === 0 || at === 1 });
    zone.setPointerCapture(id);
    near(-1);
    if (!on) go(event);
  });
  zone.addEventListener("pointermove", (event) => {
    if (!finger && event.pointerType === "mouse") near(ruler.under(place(event.clientX)).i);
    if (event.pointerId !== finger?.id) return;
    const far = event.clientX - finger.x;
    if (!finger.moves && Math.abs(far) >= kind(event).slop) {
      finger.moves = true;
      finger.off -= Math.sign(far) * kind(event).slop;
    }
    if (finger.moves) go(event);
  });
  zone.addEventListener("pointerup", (event) => {
    if (event.pointerId !== finger?.id) return;
    if (flicks(event)) return back();
    if (taps(event)) hand.tap(ruler.time(place(finger.x)));
    hand.drop();
    hold(null);
  });
  zone.addEventListener("pointercancel", (event) => event.pointerId === finger?.id && back());
  zone.addEventListener("pointerleave", () => near(-1));
  zone.addEventListener("click", () => {});
  zone.addEventListener("touchstart", (event) => event.preventDefault(), { passive: false });

  return (loop, view) => {
    ruler = loop.track;
    if (!view) return;
    at = inside(ruler.at(view.place));
    if (finger && !view.gripped) hold(null);
  };
}
