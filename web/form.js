import { $ } from "./dom.js";
import { upright } from "./upright.js";

const size = () => `${innerWidth}x${innerHeight}`;

export function form({ engine, prefs, space, allow, rest, resized, turned, fit }) {
  let compact = Boolean(space.frame());
  let last = size();

  function check() {
    engine.world.scrolls(space.low());
    if (size() === last) return;
    last = size();
    resized();
    if (compact === Boolean(space.frame())) return fit();
    compact = !compact;
    turned();
  }

  const sign = upright($("upright"), {
    allow,
    words: () => ({ title: prefs.tie(prefs.ui.upright.title), text: prefs.tie(prefs.ui.upright.text) }),
    opened: rest,
    ready(done, moved) {
      rest();
      if (moved) check();
      engine.world.land();
      engine.world.drawn(done);
    },
    closed: rest,
  });

  return {
    covers: sign.covers,
    opened: sign.opened,
    check: () => sign.check() || check(),
  };
}
