export function tag(live, ui) {
  const status = !live.healthy ? ui.unhealthy : live.down ? ui.card.broken : null;
  const waiting = live.down ? null : live.waiting;
  const key = [status, live.served, waiting, live.dropped].join("|");
  return { key, status, served: live.served, waiting, dropped: live.dropped };
}

function moves({ hand, live }, card) {
  if (hand !== "break") return hand ? [{ ...hand, icon: "flask" }] : [];
  if (live.down) return [{ act: "toggle", hint: card.turnOn, label: card.repairServer, icon: "wrench", tool: "repair" }];
  return [
    { act: "toggle", hint: card.turnOff, label: card.breakServer, icon: "hammer", tool: "break" },
    live.slow ? { act: "drag", hint: card.speedUp, label: card.speedServer, icon: "clock" } : { act: "drag", hint: card.slowDown, label: card.slowServer, icon: "clock" },
  ];
}

export function entity(seen, text, { model, glyphs, number, tie }) {
  if (!seen) return null;
  const { card, stats } = text;
  const { live } = seen;
  const server = seen.kind === "server";
  const show = (value) => {
    if (Array.isArray(value)) return value.map((name) => card[name] ?? text[name] ?? name).join(" · ");
    return typeof value === "number" && !Number.isInteger(value) ? number.format(value) : value;
  };
  return {
    glyph: glyphs[seen.kind],
    name: seen.name,
    kind: tie(seen.about),
    rows: seen.rows.map((name) => [card[name] ?? stats[name], show(live[name])]),
    note: server ? card.model({ ...model, serviceRate: live.rate }) : null,
    moves: moves(seen, card),
  };
}
