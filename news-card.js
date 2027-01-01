import { REPOSITORY } from "./colophon.js";
import { element, fill, link } from "./dom.js";
import { NEWS } from "./news.js";
import { slip } from "./slip.js";
import { DATES } from "./words.js";

export function newsCard(read, closed) {
  const lines = element("div", { className: "news-lines" });
  const card = slip({ look: "news-card", closed }, lines);

  function open() {
    if (card.opened()) return;
    const { lang, ui, tie } = read();
    const { name, version, all } = ui.news;
    const line = ([lead, rest]) => element("p", {}, element("b", { textContent: tie(lead) }), ` ${tie(rest)}`);
    fill(lines, ...NEWS[lang].map(line), link(`${REPOSITORY}/blob/main/CHANGELOG.md`, tie(all)));
    card.open({ title: name, where: `${version} ${NEWS.version} · ${DATES[lang].format(new Date(NEWS.date))}`, close: ui.proof.close });
  }

  return { ...card, open };
}
