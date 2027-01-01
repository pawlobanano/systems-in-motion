import { local } from "./lessons/index.js";
import { label, refs } from "./refs.js";
import { DATES } from "./words.js";

export function citations({ lesson, index }, { ui, lang, tie }, touch) {
  const foot = (date) => [...ui.proof.foot(date), ...(touch ? [] : [ui.proof.keys])];
  return {
    text: ui.proof,
    copy: ui.copy,
    where: `${ui.step(index + 1, lesson.steps.length)} · ${local(lesson.steps[index].title, lang)}`,
    foot: foot(DATES[lang].format(new Date(lesson.checked))),
    fresh: () => foot(),
    items: refs(lesson).steps[index].map((row) => {
      const { claim, quote, lead } = row.item;
      const { title, url } = lesson.sources[row.item.source];
      return { number: label(row), claim: tie(local(claim, lang)), quote, lang: "en", title, url, lead };
    }),
  };
}
