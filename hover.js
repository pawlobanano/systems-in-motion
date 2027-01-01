import { element } from "./dom.js";

const GAP = 16;
const FAR = 24;
const REST = 400;
const EVEN = { right: { below: GAP, above: GAP }, left: { below: GAP, above: GAP } };

export function hover(stage, pick, content) {
  const card = element("div", { className: "hover-card", hidden: true });
  document.body.append(card);
  let id = null;
  let x = 0;
  let y = 0;
  let width = 0;
  let height = 0;
  let gaps = EVEN;
  let quiet = null;
  let rest = 0;
  let last = null;

  function place() {
    const side = x + Math.max(gaps.right.below, gaps.right.above) + width > innerWidth ? "left" : "right";
    const below = y + gaps[side].below + height <= innerHeight;
    const gap = gaps[side][below ? "below" : "above"];
    const left = side === "right" ? x + gap : x - gap - width;
    const top = below ? y + gap : y - gap - height;
    card.style.transform = `translate(${Math.max(8, left)}px, ${Math.max(8, top)}px)`;
  }

  function refresh() {
    const about = id ? content(id) : null;
    card.hidden = !about || Boolean(quiet);
    if (about?.cursor) stage.style.setProperty("--cursor", about.cursor);
    else stage.style.removeProperty("--cursor");
    if (!about) return;
    gaps = about.gaps ?? EVEN;
    card.replaceChildren(...about.nodes);
    ({ width, height } = card.getBoundingClientRect());
    place();
  }

  function speak() {
    clearTimeout(rest);
    quiet = null;
  }

  function clear() {
    speak();
    id = null;
    refresh();
  }

  function hush(on) {
    speak();
    quiet = { on, x, y };
    refresh();
  }

  function listen(on) {
    if (on !== quiet.on) speak();
    else if (Math.hypot(x - quiet.x, y - quiet.y) > FAR) {
      clearTimeout(rest);
      rest = setTimeout(() => {
        speak();
        refresh();
      }, REST);
    }
  }

  function aim() {
    if (id && !last.buttons && pick(last) !== id) clear();
  }

  stage.addEventListener("pointermove", (event) => {
    last = event;
    x = event.clientX;
    y = event.clientY;
    const next = event.buttons ? null : pick(event);
    if (quiet && !event.buttons) listen(next);
    if (next === id) {
      if (id) place();
      return;
    }
    id = next;
    refresh();
  });
  stage.addEventListener("pointerleave", clear);

  return { refresh, clear, hush, aim };
}
