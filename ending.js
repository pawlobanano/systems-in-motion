import { $, element, fill } from "./dom.js";
import { icon } from "./icons.js";

const WAIT = 300;

export function ending(words) {
  const face = element("span", { className: "ending", ariaHidden: "true" });
  let ends = false;
  let timer = 0;

  function draw() {
    const { replay, again } = words();
    fill(face, icon("replay"), element("span", { textContent: replay }));
    $("pause").append(face);
    $("pause").ariaLabel = `${replay}: ${again}`;
    document.documentElement.style.setProperty("--reach", `${$("pause").offsetLeft - $("replay").offsetLeft}px`);
  }

  return (on) => {
    if (on) draw();
    if (on === ends) return;
    ends = on;
    clearTimeout(timer);
    if (on) timer = setTimeout(() => face.classList.add("on"), WAIT);
    else face.classList.remove("on");
  };
}
