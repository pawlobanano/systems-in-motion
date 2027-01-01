export function menu(ui, { view, big, touch, strip, wide, names, numbers, press, tie }, act) {
  const w = ui.wheel;
  const state = (on) => tie(on ? w.on : w.off);
  const turn = view === "front" ? "iso" : "front";
  const both = names && numbers;
  const reveal = () => {
    act.names();
    if (!numbers) act.numbers();
  };
  const hint = touch ? { hold: ui.touch.slide, click: ui.touch.pick } : w.hint;
  return {
    name: ui.touch.menu,
    hint: { hold: tie(hint.hold), click: tie(hint.click) },
    items: [
      { icon: big ? "shrink" : "expand", label: w.large, detail: tie(touch ? ui.touch.large : w.largeDetail), state: state(big), on: big, run: act.large },
      { icon: "panel", label: w.strip, detail: tie(w.stripDetail), state: state(strip), on: strip, run: act.strip },
      {
        icon: "tag",
        label: w.names,
        detail: tie(w.namesDetail),
        state: state(names),
        on: names,
        run: act.names,
        ...(wide && { segment: { icon: "hash", label: w.numbers, detail: tie(names ? w.numbersDetail : w.numbersBoth), state: state(both), on: both, run: names ? act.numbers : reveal } }),
      },
      { icon: "rotate", label: `${w.view} ${turn === "iso" ? "45°" : "0°"}`, detail: tie(ui.views[turn]), run: () => act.view(turn) },
      ...(press.name === "again" ? [] : [{ icon: "replay", label: ui.replay, detail: tie(ui.replay), run: act.replay }]),
      { icon: press.sign, label: ui[press.name], detail: tie(ui[press.name]), run: act.pause },
    ],
  };
}
