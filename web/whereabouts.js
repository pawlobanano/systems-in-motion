import { travel } from "./back.js";
import { lessons, ready } from "./lessons/index.js";
import { settings } from "./link.js";
import { bare, beside, href, known, onward, views, where } from "./place.js";
import { trail } from "./trail.js";

export function whereabouts(lead) {
  const way = trail(lessons);
  const newcomer = !way.last();
  const choices = new Map();
  let last = null;
  let past = {};
  const home = () => way.last() || href({ lesson: lessons[0], index: 0 });
  const strays = (opens) => !known(location.hash, lessons) || (opens && bare(location.hash) && Boolean(way.last()));
  const wanted = () => where(location.hash, lessons, newcomer);

  function chosen({ id, lab }) {
    if (!choices.has(id)) choices.set(id, settings(lab, past[id] ?? {}));
    return choices.get(id);
  }

  function address() {
    const to = wanted();
    if (ready(to.lesson)) last = to;
    return last ?? to;
  }

  const filled = (here) => ({ ...here, step: here.lab ? here.lesson.lab.step(chosen(here.lesson)) : here.lesson.steps[here.index] });

  function current() {
    const here = filled(address());
    const words = lead();
    return words ? { ...here, step: { ...here.step, lead: words, alt: null } } : here;
  }

  const opened = (lesson) => way.read(lesson).some(Boolean);
  const near = (delta) => (delta > 0 ? onward(current(), lessons, opened) : beside(current(), lessons, delta));
  const go = (place) => travel(href(place));

  return {
    address,
    chosen,
    current,
    filled,
    first: () => where(strays(true) ? home() : location.hash, lessons, newcomer).lesson,
    go,
    home,
    keep: way.keep,
    kept: () => ({ ...past, ...Object.fromEntries(choices) }),
    near,
    opened,
    read: way.read,
    scenes: ({ lesson, lab }) => (lab ? views(lesson.lab, chosen(lesson)) : lesson.steps.map(({ scene }) => scene)),
    strays,
    step(delta) {
      const to = near(delta);
      if (to) go(to);
    },
    take(labs) {
      past = labs;
      for (const { id, lab } of lessons) if (choices.has(id)) Object.assign(choices.get(id), settings(lab, { ...choices.get(id), ...past[id] }));
    },
    waits() {
      const { lesson } = wanted();
      return ready(lesson) ? null : lesson;
    },
    widest({ lesson, lab }) {
      const most = lab && lesson.lab.widest;
      return most ? lesson.lab.step({ ...chosen(lesson), ...most }).scene : null;
    },
  };
}
