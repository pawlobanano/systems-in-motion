import { count } from "./count.js";
import { $, element, fill } from "./dom.js";
import { icon } from "./icons.js";
import { sweep } from "./sweep.js";
import { fingers } from "./swipe.js";
import { tape } from "./tape.js";

const NIL = 1e-3;
const SPEEDS = [1, 0.5, 1.5, 2];

function pale(button, on) {
  if (button.ariaDisabled !== String(on)) button.ariaDisabled = String(on);
}

export function drawer({ box, hand, words, link }) {
  const { node, track, near, draw } = tape({ hand, words });
  const counter = count(hand.name, link);
  const follow = sweep({
    zone: node,
    track,
    hand,
    near(i) {
      near(i);
      counter.near(i);
    },
  });
  const jump = (glyph, way) => element("button", { type: "button", className: "jump", onclick: () => hand.step(way) }, icon(glyph));
  const back = jump("earlier", -1);
  const next = jump("later", 1);
  const label = element("span");
  const button = element("button", { type: "button", className: "speed", onclick: () => hand.speed(SPEEDS[(SPEEDS.indexOf(speed) + 1) % SPEEDS.length]) }, label);
  const badge = element("small", { className: "pace", ariaHidden: "true" });
  let speed = 1;
  fill(box, back, node, next, counter.node, button);
  box.addEventListener("wheel", fingers(hand, () => track.clientWidth), { passive: false });

  function build() {
    back.title = words().back;
    next.title = words().next;
  }

  function pace() {
    if (!$("pause").contains(badge)) $("pause").append(badge);
    const { speed: name, speeds } = words();
    const title = `${name}: ${speeds[speed]}`;
    if (button.title === title) return;
    button.title = button.ariaLabel = title;
    label.textContent = badge.textContent = speeds[speed];
    button.classList.toggle("on", speed !== 1);
    badge.hidden = speed === 1;
  }

  return (loop, view) => {
    draw(loop, view);
    counter.draw(loop, view);
    follow(loop, view);
    if (!view) return build();
    ({ speed } = view);
    pace();
    pale(back, view.time < NIL);
    pale(next, view.ends);
  };
}
