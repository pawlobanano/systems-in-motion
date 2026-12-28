import { check } from "./check.js";
import { citations } from "./citations.js";
import { course } from "./course.js";
import { $ } from "./dom.js";
import { coach, guide } from "./guide.js";
import { keyboard } from "./keys.js";
import { lift } from "./lift.js";
import { outline } from "./outline.js";
import { overlays } from "./overlays.js";
import { href } from "./place.js";
import { proof } from "./proof.js";

export function layers({ prefs, spot, shortcuts, touch, coarse, calm, space, face, shapes, model, encore, tray, wheel, turn, quiet, changed, staged, door, preview }) {
  const { current, read } = spot;
  const tour = guide({
    allow: () => stack.open("tour"),
    close: () => tray.close(),
    content: () => coach(prefs.ui, touch(), prefs.tie, preview),
    spot: door,
    hold: (x, y) => wheel.hold(x, y),
  });
  const show = staged(() => tour.show());
  const list = outline(
    () => {
      const { front, lesson, index, lab } = current();
      return { ...prefs, text: prefs.ui.outline, close: prefs.ui.proof.close, here: front ? {} : { id: lesson.id, href: href({ lab, lesson, index }) }, read };
    },
    changed,
    shortcuts,
  );
  const sources = proof(() => citations(current(), prefs, coarse()), changed, document.querySelector('meta[name="check"]') && check);
  const board = keyboard(() => ({ text: prefs.ui.keys, tie: prefs.tie }), { closed: changed, show });
  const shelf = course({ read: () => ({ ...prefs, here: current(), read }), go: spot.go, allow: () => stack.open("list"), calm, changed });
  const clear = () => shapes.pinned.clear();
  const stack = overlays({
    card: { close: clear, escape: clear, opened: () => shapes.pinned.opened() },
    hover: { close: () => shapes.hovered.clear() },
    note: { close: () => model.close(), escape: () => model.escape(), opened: () => model.opened(), covers: () => space.behind().scene },
    encore: { close: encore.leave, opened: encore.up },
    tray,
    list: {
      close: () => [list, shelf].forEach((each) => each.close()),
      opened: () => list.opened() || shelf.opened(),
      covers: () => list.covers() || shelf.covers(),
    },
    sources,
    keys: board,
    tour,
    wheel,
    upright: { opened: () => turn.opened(), covers: () => turn.covers() },
  });

  function cover(dialog, name, at) {
    if (!stack.open(name)) return;
    quiet();
    dialog.open(() => space.box(), at);
    if (dialog.covers()) changed();
  }

  const lessons = (lost) => (touch() ? shelf.open(lost) : cover(list, "list", lost));
  const browse = () => lessons(false);
  const astray = () => lessons(true);
  const help = () => cover(board, "keys");

  for (const button of document.querySelectorAll('.tool[data-part="hints"]')) button.onclick = () => (touch() ? show() : help());
  lift(document.querySelector(".dock"), { able: () => Boolean(space.frame()) && !face.on && !stack.refused("list"), pull: (event) => shelf.pull(event) });
  $("caption").addEventListener("click", ({ target }) => {
    const mark = target.closest(".ref");
    if (mark || target.closest(".proof-chip")) cover(sources, "sources", mark?.value);
  });
  $("where").onclick = browse;
  document.querySelector(".brand").onclick = (event) => {
    if (event.metaKey || event.ctrlKey || event.shiftKey) return;
    event.preventDefault();
    browse();
  };

  return { ...stack, browse, astray, help, busy: () => [turn, list, shelf, sources, board, tour].some((each) => each.opened()) };
}
