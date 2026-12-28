import { $ } from "./dom.js";
import { lines } from "./lines.js";
import { called, wordRings } from "./mentions.js";
import { ruler } from "./ruler.js";

const nothing = () => {};

export function leads({ box, next, ring, run, to, plan, choices, set, stand, clear, space, sheet, calm, play, tell, words }) {
  const naming = wordRings({ box, ring, uncover, words });
  const guides = lines({ box, go, play, ring, seen: reveal, words });
  const later = { lines: lines({ box: next, go: nothing, play: nothing, ring: nothing, seen: nothing, words }), names: wordRings({ box: next, ring: nothing, uncover: nothing, words }) };
  const moves = () => document.documentElement.classList.contains("moving");
  const show = () => reveal(guides.row());

  function uncover() {
    if (space.low()) $("stage").scrollIntoView({ block: "nearest", behavior: calm() ? "auto" : "smooth" });
    if (space.frame() && (space.behind().scene || space.hidden())) sheet().set("half");
  }

  function reveal(row) {
    if (!row || !space.frame()) return;
    const text = row.closest(".scroll");
    const over = row.getBoundingClientRect().bottom - text.getBoundingClientRect().bottom + parseFloat(getComputedStyle(text).paddingBottom);
    if (over > 0) text.scrollBy({ top: over, behavior: calm() || moves() ? "auto" : "smooth" });
  }

  function go({ t, set: values, now }) {
    uncover();
    clear();
    tell(t);
    if (now) return to(t);
    set(values);
    stand();
    run.seek(t);
  }

  function loops({ lesson }, own, values) {
    const chosen = choices(lesson);
    const now = !values || Object.entries(values).every(([id, value]) => chosen[id] === value);
    return { now, loop: now ? own : plan(lesson.lab.step({ ...chosen, ...values }).scene) };
  }

  function dress(here, loop, { lines, names }, lang) {
    const { lesson, step } = here;
    lines.arm(loop && ((values) => loops(here, loop, values)), step.watch?.when, loop && { t: loop.still, part: ruler(loop).at(loop.still), ring: null, now: true });
    names(called(step, lesson), lang);
  }

  return {
    arm: (here, lang) => dress(here, run.loop(), { lines: guides, names: naming }, lang),
    ahead: (here, lang) => dress(here, plan(here.step.scene), later, lang),
    draw(now) {
      guides.draw(now);
      if (moves()) show();
    },
    show,
    leads: guides.leads,
    ringAt: guides.ringAt,
  };
}
