import { compare } from "./compare.js";
import { knobs } from "./dock.js";
import { $ } from "./dom.js";
import { local } from "./lessons/index.js";
import { fresh, key } from "./place.js";
import { outcome, say, sums } from "./voice.js";
import { NUMBERS } from "./words.js";

const [RESTS, STANDS] = [10, 60];

export function lab({ engine, prefs, spot, space, sheet, shapes, numbers, calm, leave, seeks, stand, grip, glimpsed, begin, again, reread, redraw }) {
  const { chosen, current } = spot;
  let drawn = "";
  let tried = false;
  let since = 0;
  const onScreen = (act) => (...given) => key(current()) === drawn && act(...given);
  const live = () => numbers().tell();
  const results = () => sums(versus.totals(), versus.rivals(), prefs.ui, NUMBERS[prefs.lang]);
  const lead = () => say(local(current().step.lead, prefs.lang).replace(/\.$/, ""), versus.on && engine.diorama.paused && results());

  const versus = compare({
    box: $("stage"),
    lead: () => engine.diorama,
    here: () => {
      const { lesson, lab } = spot.address();
      return { lab: lab && lesson.lab, values: chosen(lesson), lang: prefs.lang };
    },
    words: () => prefs.ui.compare,
    span: () => space.strait(),
    calm,
    play: {
      set: onScreen(set),
      changed: contrast,
      again,
      live,
      frame: () => engine.diorama.focus({ duration: 0.6 }),
      leave,
      seeks,
      shows: () => !space.hidden(),
      lower: () => space.frame() && sheet().set("peek"),
      stop(t) {
        stand();
        engine.diorama.seek(t);
        live();
        lead();
      },
      freeze(on, name) {
        if (on) {
          glimpsed();
          say(name, results());
        }
        grip(on);
        live();
      },
    },
  });

  function contrast() {
    const here = current();
    document.documentElement.classList.toggle("comparing", versus.on);
    shapes().aim();
    redraw(here);
    engine.diorama.focus({ duration: 0.6 });
    lead();
  }

  function set(values, slides) {
    leave();
    Object.assign(chosen(current().lesson), values);
    if (versus.on) {
      versus.change(values);
      return lead();
    }
    const { diorama } = engine;
    const adopted = diorama.adopts();
    if (!slides) say(outcome(current(), values, adopted, prefs.lang));
    if (!adopted) return begin(true);
    if (diorama.adopt(current().step.scene)) {
      shapes().reach();
      numbers().label();
      diorama.focus({ duration: 0.8 });
      numbers().roll();
    }
    shapes().pinned.refresh();
    if (slides) return;
    reread(current());
    show(current());
  }

  function touched() {
    tried = true;
    since = 0;
  }

  function choose(values, slides) {
    touched();
    if (!versus.take(values)) set(values, slides);
  }

  function reset() {
    const { lesson } = current();
    if (versus.on) versus.toggle();
    Object.assign(chosen(lesson), fresh(lesson.lab));
    begin();
  }

  const toggle = engine.staged(() => versus.toggle());

  function show(here) {
    const { lab, lesson } = here;
    if (drawn !== key(here)) [tried, since] = [false, 0];
    drawn = key(here);
    knobs(lab && lesson.lab, chosen(lesson), { ...prefs, set: onScreen(choose), reset: onScreen(reset), versus, toggle });
  }

  return {
    choose: onScreen(choose),
    contrast,
    show,
    touched,
    tried: () => tried,
    versus,
    tick: (dt) => (since += dt),
    leads: () => Boolean(current().lab) && !versus.on && since >= (tried ? RESTS : STANDS),
    single() {
      const { on } = versus;
      versus.drop();
      if (on) contrast();
    },
  };
}
