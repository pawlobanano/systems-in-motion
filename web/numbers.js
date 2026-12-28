import { legendChanged, strip, tags, tally } from "./live.js";
import { NUMBERS } from "./words.js";

export function numbers({ engine, prefs, spot, space, versus, shapes, gripped }) {
  const words = () => NUMBERS[prefs.lang];

  const label = () => tags(engine.diorama.servers(), prefs.ui);

  function name(here) {
    const { diorama } = engine;
    strip(prefs.ui, diorama.totals(), versus.legend(), diorama.legends(spot.scenes(here)), here.lab, prefs.tie);
    space.placeBars();
  }

  return {
    name,
    ahead(here) {
      name(here);
      tally(engine.diorama.totals(), false, words());
    },
    label,
    roll: () => tally(engine.diorama.totals(), true, words()),
    tell() {
      const totals = versus.totals();
      tally(totals, !gripped(), words(), versus.rivals());
      if (legendChanged(totals)) space.placeBars();
      label();
      shapes.refresh();
    },
  };
}
