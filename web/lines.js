import { element } from "./dom.js";
import { lit, moments } from "./moments.js";
import { point } from "./rings.js";
import { cut } from "./tie.js";

const SAME = 0.02;

function sign({ part }) {
  const mark = element("i", { className: "when", ariaHidden: "true" }, element("b"));
  mark.style.setProperty("--at", part.toFixed(4));
  return mark;
}

function join(line, mark) {
  const { lastChild } = line;
  const [head, tail] = lastChild.nodeType === 3 ? cut(lastChild.data) : ["", lastChild];
  lastChild.remove();
  line.append(head, element("span", { className: "whole" }, tail, mark));
}

export function lines({ box, go, play, ring, seen, words }) {
  const plain = new WeakMap();
  let rows = [];
  let all = [];
  let near = -1;
  let held = null;

  const mark = (on) => held && (rows[all.indexOf(held)].firstElementChild.ariaPressed = String(on));

  function release() {
    mark(false);
    held = null;
    ring("held");
  }

  function dress(row, moment, i) {
    const line = element("button", { type: "button", className: "line", ariaPressed: "false", ariaDescription: words().show }, ...row.childNodes);
    join(line, sign(moment));
    line.onclick = () => press(i);
    if (moment.now) point(line, moment.ring, ring);
    row.replaceChildren(line);
  }

  function press(i) {
    if (held === all[i]) return play();
    const focused = rows[i].contains(document.activeElement);
    go(all[i]);
    mark(false);
    held = all[i];
    mark(true);
    if (focused) rows[i].firstElementChild.focus({ preventScroll: true });
    ring("held", held.ring);
    seen(rows[i]);
  }

  function undress(row) {
    if (!plain.has(row)) plain.set(row, [...row.cloneNode(true).childNodes]);
    row.replaceChildren(...plain.get(row).map((part) => part.cloneNode(true)));
  }

  return {
    leads: () => all.some(Boolean),
    row: () => held && rows[all.indexOf(held)],
    ringAt: (t) => all[lit(all, t)]?.ring,
    arm(loops, when, still) {
      const alt = loops && box.classList.contains("still") ? [...box.querySelectorAll(".alt")] : [];
      const found = [...box.querySelectorAll(".watch li"), ...alt];
      const times = loops ? [...moments(loops, when), ...alt.map(() => still)] : [];
      if (found[0] === rows[0] && JSON.stringify(times) === JSON.stringify(all)) return;
      release();
      ring("over");
      [rows, all, near] = [found, times, -1];
      rows.forEach((row, i) => {
        row.classList.remove("lit");
        undress(row);
        if (all[i]) dress(row, all[i], i);
      });
    },
    draw(view) {
      if (held && (!view.stands || Math.abs(view.time - held.t) > SAME)) release();
      const next = held ? all.indexOf(held) : lit(all, view.time);
      if (next === near) return;
      rows[near]?.classList.remove("lit");
      rows[next]?.classList.add("lit");
      near = next;
    },
  };
}
