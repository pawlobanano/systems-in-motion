const FIRST = 4;
const LATER = 9;
const EVERY = 0.2;
const STAY = 10;

export function tips(list, { known, free, learnt }) {
  const done = new Set(known);
  const told = new Set();
  let shown = null;
  let first = FIRST;
  let wait = 0;
  let since = 0;
  let stood = 0;

  const over = () => shown && stood >= (shown.stay ?? STAY);

  function keep(name) {
    if (done.has(name)) return;
    done.add(name);
    learnt([...done]);
  }

  function show(tip) {
    shown?.show(false);
    if (shown?.once || over()) told.add(shown);
    stood = 0;
    if (!tip) wait = LATER;
    shown = tip;
    shown?.show(true);
    if (shown?.ever) keep(shown.name);
  }

  const next = (early) => list.slice(0, shown ? list.indexOf(shown) : list.length).find((tip) => (tip.soon || !early) && !done.has(tip.name) && !told.has(tip) && tip.ready());

  function look() {
    if (shown && (over() || !shown.ready())) show(null);
    if (!free() || first > 0) return;
    const tip = next(!shown && wait > 0);
    if (tip) show(tip);
  }

  return {
    did(name) {
      keep(name);
      if (shown?.name === name) show(null);
    },
    again: () => shown?.show(true),
    tick(dt) {
      since += dt;
      if (since < EVERY) return;
      if (shown) stood += since;
      else if (free()) [first, wait] = [first - since, wait - since];
      since = 0;
      look();
    },
  };
}
