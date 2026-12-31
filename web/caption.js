import { plain, worded } from "./copy.js";
import { element, fill, link, scroller } from "./dom.js";
import { icon } from "./icons.js";
import { ways } from "./onward.js";
import { local } from "./lessons/index.js";
import { TAKEAWAY, markers, refs } from "./refs.js";
import { chain } from "./share.js";
import { cut, runs, tie } from "./tie.js";

function whole(text, lang) {
  return runs(tie(text, lang)).map((part, i) => (i % 2 ? element("span", { className: "whole", textContent: part }) : part));
}

function noted(text, rows, part, ui, lang) {
  const marks = markers(rows, part).map(({ text: shown, numbers }) => {
    const name = ui.proof.ref(shown);
    return element("button", { type: "button", className: "ref", value: numbers.join(" "), title: name, ariaLabel: name, ariaHasPopup: "dialog", textContent: shown });
  });
  if (marks.length === 0) return whole(text, lang);
  const [head, tail] = cut(tie(text, lang));
  return [...whole(head, lang), element("span", { className: "whole" }, tail, ...marks)];
}

export function page({ lesson, index, lab, step }, ui, lang, touch, ahead = []) {
  const { order, steps } = refs(lesson);
  const body = local(step.body, lang);
  return {
    chapter: step.chapter,
    where: lab ? ui.lab : ui.step(index + 1, lesson.steps.length),
    title: local(step.title, lang),
    lead: step.lead && local(step.lead, lang),
    body: step.touch && touch() ? body.with(0, local(step.touch, lang)) : body,
    takeaway: step.takeaway && local(step.takeaway, lang),
    watch: step.watch ? local(step.watch, lang) : [],
    alt: step.alt ? [step.alt, step.invite].filter(Boolean).map((words) => local(words, lang)).join(" ") : null,
    sources: !lab && index === lesson.steps.length - 1 ? order.map((source) => lesson.sources[source]) : null,
    ahead: lab || index === lesson.steps.length - 1 ? ahead : [],
    copy: lab ? ui.copy.lab : ui.copy.step,
    send: { ...ui.time.link, ...(lab ? ui.send.lab : ui.send.step), label: "" },
    cited: order.filter((source) => step.proof?.some((item) => item.source === source)).map((source) => lesson.sources[source]),
    rows: lab ? [] : steps[index],
  };
}

export function caption(box, p, ui, lang, { stays, link: make }) {
  const top = stays ? box.querySelector(".scroll").scrollTop : 0;
  const alt = p.alt && element("p", { className: "alt" }, ...whole(p.alt, lang));
  const text = (words, part) => noted(words, p.rows, part, ui, lang);
  fill(
    box,
    element(
      "p",
      { className: "eyebrow" },
      element("span", { className: `tag ${p.chapter}`, textContent: ui.chapter[p.chapter] }),
      element("span", { textContent: p.where }),
      p.cited.length > 0 && element("button", { type: "button", className: "proof-chip", title: ui.proof.button, ariaLabel: ui.proof.button, ariaHasPopup: "dialog" }, icon("quote"), ui.proof.chip(p.cited.length)),
      element("button", { type: "button", className: "word", hidden: true }, element("span", { className: "read" }, ui.sheet.read, icon("up")), element("span", { className: "less" }, ui.sheet.less, icon("down"))),
    ),
    element(
      "div",
      { className: stays ? "reveal stays" : "reveal" },
      element("div", { className: "title" }, element("h1", {}, ...whole(p.title, lang)), chain(make, p.send)),
      scroller(
        p.takeaway && element("div", { className: "point" }, icon("bulb"), element("div", {}, element("strong", { textContent: ui.point }), element("p", {}, ...text(p.takeaway, TAKEAWAY)))),
        p.lead && element("p", { className: "lead" }, ...whole(p.lead, lang)),
        p.lead && alt,
        p.watch.length > 0 && element("div", { className: "watch" }, element("strong", {}, icon("eye"), ui.watch), !p.lead && alt, element("ul", {}, ...p.watch.map((words) => element("li", {}, ...whole(words, lang))))),
        element("div", { className: "body" }, ...p.body.map((words, i) => element("p", {}, ...text(words, i)))),
        worded(p.copy, ui.copy, plain(p, ui)),
        p.ahead.length > 0 && element("nav", { className: "ahead", ariaLabel: ui.onward.name }, element("strong", {}, icon("right"), ui.onward.name), ...ways(p.ahead)),
        p.sources?.length > 0 && element("div", { className: "sources" }, element("strong", {}, icon("quote"), ui.sources), element("ol", {}, ...p.sources.map((s) => element("li", { lang: "en" }, link(s.url, s.title))))),
      ),
    ),
  );
  box.querySelector(".scroll").scrollTop = top;
}

export function farewell(box, { end, last }) {
  fill(box, element("p", { className: "eyebrow" }, element("span", { textContent: end })), element("div", { className: "title" }, element("h1", { textContent: last })));
}

export function crowd(box) {
  const row = box.querySelector(".eyebrow");
  row.classList.remove("crowded");
  box.classList.remove("tall-title", "wide-title");
  row.classList.toggle("crowded", row.scrollWidth > row.clientWidth);
  const title = box.querySelector("h1");
  const rows = Math.round(title.offsetHeight / parseFloat(getComputedStyle(title).lineHeight));
  box.style.setProperty("--rows", rows);
  box.classList.toggle("tall-title", rows > 2);
  const words = document.createRange();
  words.selectNodeContents(title);
  box.classList.toggle("wide-title", words.getBoundingClientRect().right > box.querySelector(".word").getBoundingClientRect().left);
}
