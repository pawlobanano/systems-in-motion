import { catalog } from "./catalog.js";
import { $, element, fill } from "./dom.js";
import { pass } from "./share.js";
import { say as tell } from "./voice.js";

const EDGE = 8;
const WIDE = 24;
const ARRIVES = 600;
const SAID = 2000;
const WAYS = { ArrowLeft: -1, ArrowRight: 1 };

export function front({ read, acts }) {
  const other = element("button", { type: "button", className: "front-lang", onclick: () => acts.lang() });
  const node = $("front");
  const brand = element("p", { className: "front-brand" }, element("img", { src: "favicon.svg", alt: "", width: 22, height: 22 }), "Systems in Motion");
  const title = node.querySelector("h1");
  const line = element("p", { className: "front-line", ariaLive: "polite" });
  const ways = element("div", { className: "front-ways" });
  const list = catalog(() => acts.reload());
  const foot = $("ways");
  const root = document.documentElement;
  let told = {};
  let on = false;
  let plain = false;
  node.prepend(element("header", {}, brand, other));
  node.append(line);
  fill(foot, ways);

  function say(words) {
    for (const past of line.querySelectorAll(".old")) past.remove();
    const old = line.lastChild;
    if (old) {
      old.classList.add("old");
      old.ariaHidden = "true";
    }
    line.append(element("span", { textContent: words }));
  }

  function flatten(to) {
    plain = to;
    root.classList.toggle("plain", to);
    if (!to) list.node.remove();
    else if (!node.contains(list.node)) node.append(list.node);
  }

  function leave() {
    root.classList.remove("fronted");
    flatten(false);
    node.inert = foot.inert = true;
    if (!on) return;
    on = false;
    root.classList.add("arrives");
    setTimeout(() => root.classList.remove("arrives"), ARRIVES);
  }

  async function share(button, { done, failed, text }, name) {
    const result = await pass(node, { title: "Systems in Motion", text, url: new URL("./", location.href).href });
    if (!result) return;
    button.textContent = { done, failed }[result];
    tell(button.textContent);
    setTimeout(() => (button.textContent = name), SAID);
  }

  function way({ name, more, to, main, next }, words) {
    const run = to === "share" ? (event) => share(event.currentTarget, words, name) : () => acts[to]();
    return element("button", { type: "button", className: main ? "main" : next ? "next" : "", textContent: more ? `${name} ` : name, onclick: run }, more && element("small", { textContent: more }));
  }

  return {
    get on() {
      return on;
    },
    get plain() {
      return plain;
    },
    holds: (target) => node.contains(target) || foot.contains(target),
    show(name, phase) {
      if (!name) return leave();
      const { prefs, next, early, loading, trouble } = read();
      const { tie } = prefs;
      const text = prefs.ui.fronts[name];
      flatten(Boolean(trouble) && name === "start");
      const now = { ...text, ...text.phases?.[plain ? "plain" : phase] };
      if (name === "end" && early) now.ways = now.ways.map((each) => ({ ...each, main: each.to === "list" }));
      if (loading && !plain) now.line = "";
      if (plain) list.draw(prefs, now.note, trouble);
      const names = JSON.stringify(now.ways);
      on = true;
      root.classList.add("fronted");
      node.inert = foot.inert = false;
      node.dataset.name = name;
      if (now.title !== told.title) title.textContent = tie(now.title);
      if (now.line !== told.line) say(tie(now.line));
      if (names !== told.names) fill(ways, ...now.ways.map((each) => way(each, now.share)));
      Object.assign(other, { textContent: next.name, lang: next.lang });
      told = { ...now, names };
    },
    key(name) {
      if (plain) return;
      if (name === "Escape") acts.skip();
      if (WAYS[name]) acts.move(WAYS[name]);
    },
    area() {
      const style = getComputedStyle(node);
      if (!on || style.display === "contents") return null;
      const foot = parseFloat(style.getPropertyValue("--foot"));
      const margin = innerWidth < 700 ? EDGE : WIDE;
      return { left: 0, right: innerWidth, top: title.getBoundingClientRect().bottom, bottom: innerHeight - foot, margin };
    },
  };
}
