import { $, element, fill } from "./dom.js";
import { icon } from "./icons.js";

const GAP = 12;

const apart = (one, two) => one.right + GAP <= two.left || two.right + GAP <= one.left || one.bottom <= two.top || two.bottom <= one.top;

export function glance({ words, ready }) {
  const note = element("p", { className: "glance", inert: true });
  $("time").append(note);

  const write = () => fill(note, icon("eye"), words());

  function text(node) {
    const range = document.createRange();
    range.selectNodeContents(node);
    return range.getBoundingClientRect();
  }

  function fits() {
    const box = text(note);
    return [$("time").querySelector(".event"), $("caption").querySelector(".lead")].every((other) => !other || apart(box, text(other)));
  }

  return {
    name: "glimpse",
    once: true,
    ready() {
      if (!ready()) return false;
      if (!note.classList.contains("on")) write();
      return fits();
    },
    show(on) {
      if (on) write();
      note.classList.toggle("on", on);
    },
  };
}
