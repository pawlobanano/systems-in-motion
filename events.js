const APART = 0.25;
const SEEN = { refused: 0.4, limited: 0.2, needless: 0.4, timeout: 0.4 };
const AFTER = 0.8;
const EDGE = 0.05;
const NEAR = 1e-6;
const RANKS = ["unstopped", "down", "lost", "skipped", "missing", "stray", "doubled", "half", "waits", "undone", "both", "parcels", "numbered", "repeated", "orders", "deliveries", "messages", "acks", "back", "silent", "slows", "restarts", "delayed", "removed", "lowered", "turned", "chosen", "raised", "stops", "hangs", "expired", "aged", "stored", "told", "called", "ready", "crowd", "returns", "wave", "asked", "equal", "joins", "full", "older", "single", "passes", "useless", "late", "needless", "opens", "again", "closes", "trial", "backup", "timeout", "refused", "limited", "answers", "quick", "real"];
export const HARM = ["down", "lost", "skipped", "missing", "stray", "doubled", "silent", "late", "needless", "again", "backup", "restarts", "delayed", "unstopped", "turned"];
const TURNS = { down: true, back: false, silent: true, answers: false, slows: false, quick: false, restarts: true, returns: false };

export function events(found, length) {
  const kept = [];
  const strong = found.filter(({ t }) => t > 0 && t < length).sort((a, b) => RANKS.indexOf(a.kind) - RANKS.indexOf(b.kind) || a.t - b.t);
  for (const event of strong) if (kept.every(({ t }) => Math.abs(t - event.t) >= APART - NEAR)) kept.push(event);
  const turns = found.filter(({ kind }) => kind in TURNS).sort((a, b) => a.t - b.t);
  const list = [{ t: 0, kind: "start" }, ...kept.sort((a, b) => a.t - b.t)];
  const turnAt = (t) => turns.findLast((turn) => turn.t <= t + NEAR)?.kind;
  return list.map((event, i) => ({
    ...event,
    seen: i ? Math.min(event.t + (SEEN[event.kind] ?? AFTER), i < list.length - 1 ? list[i + 1].t - EDGE : length) : 0,
    harm: HARM.includes(event.kind),
    down: Boolean(TURNS[turnAt(event.t)]),
    slow: turnAt(event.t) === "slows",
    again: strong.some(({ t, kind, order }) => t < event.t && kind === event.kind && order !== undefined && order === event.order),
  }));
}

export const bounds = ({ length, first = 0 }) => [first, length];

export const ended = (time, length) => time > length - NEAR;

export const passed = (list, t) => list.findLast((event) => event.t <= t + NEAR);

export const settled = (list, t) => Math.max(t, passed(list, t).seen);

export function beside(list, length, time, way) {
  const next = list.filter(({ t }) => t <= time + NEAR).length;
  if (way > 0) return list[next]?.seen ?? length;
  if (ended(time, length)) return list.findLast(({ seen }) => seen < length - APART).seen;
  return list.slice(0, Math.max(0, next - 1)).findLast(({ seen }) => seen < time - NEAR)?.seen ?? 0;
}
