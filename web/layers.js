import { check } from "./check.js";
import { citations } from "./citations.js";
import { course } from "./course.js";
import { $ } from "./dom.js";
import { coach, guide } from "./guide.js";
import { installCard } from "./install-card.js";
import { keyboard } from "./keys.js";
import { lift } from "./lift.js";
import { newsCard } from "./news-card.js";
import { offers } from "./offers.js";
import { outline } from "./outline.js";
import { overlays } from "./overlays.js";
import { href } from "./place.js";
import { proof } from "./proof.js";

export function layers({ prefs, spot, shortcuts, touch, coarse, calm, space, face, shapes, model, encore, tray, wheel, turn, quiet, changed, staged, door, preview, install, kept, renew, asked }) {
  const { current, read } = spot;
  const tour = guide({
    allow: () => stack.open("tour"),
    close: () => tray.close(),
    content: () => coach(prefs.ui, touch(), prefs.tie, preview),
    spot: door,
    hold: (x, y) => wheel.hold(x, y),
  });
  const show = staged(() => tour.show());
  const manual = installCard(() => ({ way: install.way(), text: prefs.ui.install, tie: prefs.tie, close: prefs.ui.proof.close }), changed);
  const offer = offers({ words: prefs, install, kept, renew, asked, steps: () => cover(manual, "install") });
  const news = newsCard(() => prefs, changed);
  const tellNews = () => cover(news, "news");
  const list = outline(
    () => {
      const { front, lesson, index, lab } = current();
      return { ...prefs, text: prefs.ui.outline, close: prefs.ui.proof.close, here: front ? {} : { id: lesson.id, href: href({ lab, lesson, index }) }, read };
    },
    changed,
    shortcuts,
    offer,
    tellNews,
  );
  const sources = proof(() => citations(current(), prefs, coarse()), changed, document.querySelector('meta[name="check"]') && check);
  const board = keyboard(() => ({ text: prefs.ui.keys, tie: prefs.tie }), { closed: changed, show });
  const shelf = course({ read: () => ({ ...prefs, here: current(), read }), go: spot.go, allow: () => stack.open("list"), calm, changed, offer, news: tellNews });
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
    install: manual,
    news,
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

  const lessons = (why) => (touch() ? shelf.open(why) : cover(list, "list", why));
  const browse = () => lessons();
  const astray = () => lessons("astray");
  const invited = () => lessons("install");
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

  return { ...stack, browse, astray, invited, help, busy: () => [turn, list, shelf, sources, board, manual, news, tour].some((each) => each.opened()) };
}
