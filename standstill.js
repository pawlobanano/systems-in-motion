import { asleep, chip } from "./asleep.js";
import { $, element } from "./dom.js";
import { refusal } from "./gpu.js";
import { loss } from "./loss.js";
import { notice } from "./notice.js";

const waits = (words) => chip(words, element("i", { className: "spinner" }));

export function standstill({ prefs, reload, loading, brings, sleeps, hidden, plain, middle, coarse, changed }) {
  const { tie } = prefs;
  const sign = asleep($("stage"));
  let why = "";

  const gone = loss((state) => {
    $("stage").classList.toggle("lost", Boolean(state));
    if (state === "over") why = loading() ? "unloaded" : refusal() || "stopped";
    for (const button of document.querySelectorAll('.tool:is([data-part="scene"], [data-part="hints"])')) button.disabled = state === "over";
    changed(state);
  });

  function trouble() {
    if (gone.state !== "over") return null;
    const words = prefs.trouble(why);
    const own = coarse() && prefs.ui.touch[why];
    return own ? { ...words, text: tie(own) } : words;
  }

  const missing = () => notice(prefs.trouble("lesson"), reload);

  return {
    end: gone.end,
    back: gone.back,
    lost: () => gone.lost(performance.now(), document.hidden),
    seen: () => gone.seen(document.hidden),
    on: () => Boolean(gone.state),
    trouble,
    show() {
      if (hidden()) sign.show("");
      else if (gone.state === "over" && !plain()) sign.show(why + prefs.lang, middle, () => notice(trouble(), reload));
      else if (gone.state === "late") sign.show(tie(prefs.ui.returns), middle, waits);
      else if (brings.state() === "failed") sign.show("lesson" + prefs.lang, middle, missing);
      else if (brings.state()) sign.show(tie(prefs.ui.opens), middle, waits);
      else if (plain()) sign.show("");
      else if (loading()) sign.show(tie(prefs.ui.loads), middle, waits);
      else sign.show(sleeps() ? tie((coarse() ? prefs.ui.touch : prefs.ui).asleep) : "", middle);
    },
  };
}
