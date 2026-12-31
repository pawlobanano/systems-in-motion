import { travel } from "./back.js";
import { element, fill, link } from "./dom.js";
import { VERSION } from "./version.js";

const REPOSITORY = "https://github.com/pawlobanano/systems-in-motion";
export const AUTHOR = { name: "Paweł Banach", home: "https://pawlobanano.github.io" };
const START = "#/start";

export function colophon(box, { about, start, by, version, news, code }, tie, leave, offer) {
  const first = element("a", {
    href: START,
    textContent: tie(start),
    onclick(event) {
      event.preventDefault();
      travel(START);
      leave();
    },
  });
  const release = Object.assign(link(`${REPOSITORY}/blob/main/CHANGELOG.md#v${VERSION.replaceAll(".", "")}`, `${version} ${VERSION}`), { title: news });
  fill(box, element("div", { className: "outline-by" }, element("p", { textContent: tie(about) }), first), offer.node, offer.heard, element("div", { className: "outline-by" }, element("span", {}, `${by} `, link(AUTHOR.home, AUTHOR.name), " · ", release), link(REPOSITORY, tie(code))));
}
