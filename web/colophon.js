import { travel } from "./back.js";
import { element, fill, link } from "./dom.js";

const REPOSITORY = "https://github.com/pawlobanano/systems-in-motion";
const AUTHOR = { name: "Paweł Banach", home: "https://pawlobanano.github.io" };
const START = "#/start";

export function colophon(box, { about, start, by, code }, tie, leave) {
  const first = element("a", {
    href: START,
    textContent: tie(start),
    onclick(event) {
      event.preventDefault();
      travel(START);
      leave();
    },
  });
  fill(box, element("div", { className: "outline-by" }, element("p", { textContent: tie(about) }), first), element("div", { className: "outline-by" }, element("span", {}, `${by} `, link(AUTHOR.home, AUTHOR.name)), link(REPOSITORY, tie(code))));
}
