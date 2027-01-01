import { element } from "./dom.js";

const SLACK = 0.02;

const brief = (name) => name.split(": ").toSpliced(-2, 1).join(": ");

function cut(node) {
  const words = document.createRange();
  words.selectNodeContents(node);
  return words.getBoundingClientRect().width > node.getBoundingClientRect().width + SLACK;
}

export function count(named, link) {
  const now = element("b");
  const all = element("span");
  const number = element("div", { className: "number", ariaHidden: "true" }, now, all);
  const name = element("div", { className: "event", ariaHidden: "true" });
  const node = element("div", { className: "count" }, number, name, link);
  let events = [];
  let told = null;
  let ahead = -1;

  function show() {
    const said = ahead < 0 ? told : { count: ahead + 1, name: named(ahead), harm: events[ahead].harm };
    node.classList.toggle("hovered", ahead >= 0);
    name.textContent = said.name;
    name.className = said.harm ? "event harm" : "event";
    if (said.name.includes(": ") && cut(name)) name.textContent = brief(said.name);
    now.textContent = said.count;
  }

  return {
    node,
    near(next) {
      if (next === ahead || !told) return;
      ahead = next;
      show();
    },
    draw(loop, view) {
      if (!view) {
        ({ events } = loop);
        all.textContent = `/${events.length}`;
        node.style.setProperty("--digits", String(events.length).length);
        told = null;
        return;
      }
      if (told && !view.stands) return;
      node.classList.toggle("busy", view.gripped || view.rolls);
      if (view.count === told?.count && view.name === told.name) return;
      told = { count: view.count, name: view.name, harm: view.event.harm };
      ahead = -1;
      show();
    },
  };
}
