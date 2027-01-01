import { layer as entry } from "./back.js";
import { element, fill } from "./dom.js";
import { icon } from "./icons.js";

const STEP = 1700;
const ARRIVE = 500;

function rehearse(demo) {
  const cursor = element("span", { className: "tour-cursor" }, icon("pointer"));
  demo.node.append(cursor);
  let next = 0;
  let arrive = 0;
  let timer = 0;
  let first = 0;
  const move = () => {
    if (!demo.awake()) return;
    const i = next;
    const at = demo.spot(i);
    cursor.style.transform = `translate(${at.x.toFixed(1)}px, ${at.y.toFixed(1)}px)`;
    arrive = setTimeout(() => demo.awake() && demo.pick(i), ARRIVE);
    next = (i + 1) % demo.count;
  };
  return {
    node: demo.node,
    place: demo.place,
    start() {
      demo.show();
      demo.pick(-1);
      timer = setInterval(move, STEP);
      first = setTimeout(move, 600);
    },
    stop() {
      demo.hide();
      clearInterval(timer);
      clearTimeout(first);
      clearTimeout(arrive);
    },
  };
}

export function tour({ demo, text, lines, spot, open, hold }) {
  const wheel = demo ? rehearse(demo()) : null;
  const ok = element("button", { type: "button", className: "tour-ok", textContent: text.ok });
  const card = element(
    "div",
    { className: "tour-card" },
    element("h2", { id: "tour-title", textContent: text.title }),
    element("p", { className: "tour-lead", textContent: text.lead }),
    element("ol", {}, ...lines.map((cells) => element("li", {}, ...cells.map((cell) => (typeof cell === "string" ? element("span", { textContent: cell }) : cell))))),
    text.try && element("p", { className: "tour-try", textContent: text.try }),
    ok,
  );
  const beacon = element("button", { type: "button", className: "tour-spot" });
  const aim = () => {
    const at = spot();
    const box = at.getBoundingClientRect();
    beacon.style = `left: ${box.left}px; top: ${box.top}px; width: ${box.width}px; height: ${box.height}px`;
    beacon.title = at.title;
    beacon.ariaLabel = at.ariaLabel;
    fill(beacon, at.querySelector(".icon").cloneNode(true));
  };
  const fit = () => {
    aim();
    wheel?.place();
  };
  aim();
  const stack = element("div", { className: "tour-stack" }, wheel?.node, card);
  const layer = element("div", { className: "tour", role: "dialog", ariaModal: "true" }, stack, beacon);
  layer.setAttribute("aria-labelledby", "tour-title");
  if (wheel) wheel.node.ariaHidden = "true";
  const back = document.activeElement;
  const under = [...document.body.children].filter((node) => !node.inert);
  for (const node of under) node.inert = true;
  document.body.append(layer);
  void layer.offsetWidth;
  layer.classList.add("open");
  ok.focus();
  wheel?.start();
  const leave = entry(() => end());

  const settled = (event) => event.target === stack && wheel?.place();

  function end(after) {
    leave();
    wheel?.stop();
    window.removeEventListener("keydown", key, true);
    window.removeEventListener("resize", fit);
    stack.removeEventListener("transitionend", settled);
    for (const node of under) node.inert = false;
    if (after) {
      layer.remove();
      after();
      return;
    }
    layer.classList.remove("open");
    back?.focus();
    setTimeout(() => layer.remove(), 400);
  }

  function key(event) {
    if (event.key === "Escape") {
      event.stopImmediatePropagation();
      end();
    } else if (event.key.toLowerCase() === "q") end(() => {});
  }

  ok.onclick = () => end();
  beacon.onclick = () => end(open);
  layer.addEventListener("contextmenu", (event) => event.preventDefault());
  layer.addEventListener("pointerdown", (event) => {
    if (event.button !== 2) return;
    event.preventDefault();
    end(() => hold(event.clientX, event.clientY));
  });
  window.addEventListener("keydown", key, true);
  window.addEventListener("resize", fit);
  stack.addEventListener("transitionend", settled);

  return { opened: () => layer.isConnected };
}
