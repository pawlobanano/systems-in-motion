const BASE = { places: 2, timeout: 5, pause: 5, window: 4, need: 4, ratio: 0.5, answer: 1.2, own: 0.6, refuse: 0.6, tidy: 0.4, late: 1, drag: 4.5, atOnce: Infinity, copies: 1, breaker: true, silent: [], slow: [], lost: [] };
const r1 = (x) => Math.round(x * 100) / 100;

export function rival(settings) {
  const s = { ...BASE, ...settings };
  const start = { state: "closed", marks: "✓".repeat(s.window), until: 0, ...s.start };
  const copies = Array.from({ length: s.copies }, (_, id) => ({ id, name: "AB"[id], busy: Array(s.places).fill(null), line: [], ...start, marks: [...start.marks] }));
  const requests = s.requests.map(([kind, at, buyer], i) => ({ n: i + 1, buyer: buyer ?? i + 1, kind, at, copy: i % s.copies }));
  const todo = requests.map((r) => ({ t: r.at, order: 2, run: () => arrive(r) }));
  let t = 0;
  const later = (wait, order, run) => todo.push({ t: r1(t + wait), order, run });
  const during = (spans) => spans.some(([from, to]) => t >= from && t < to);

  function arrive(r) {
    const c = copies[r.copy];
    c.line.push(r);
    fill(c);
    if (r.enter === undefined) {
      later(s.late, 3, () => { if (r.enter === undefined || r.enter > r.at + s.late) r.late = true; });
    }
  }
  function fill(c) {
    for (let place = c.busy.indexOf(null); place >= 0 && c.line.length; place = c.busy.indexOf(null)) {
      const r = c.line.shift();
      Object.assign(r, { enter: t, place });
      c.busy[place] = r;
      begin(c, r);
    }
  }
  function begin(c, r) {
    if (r.kind === "status") return later(s.own, 1, () => finish(c, r, "status"));
    const running = c.busy.filter((other) => other?.called !== undefined && other.ended === undefined).length;
    if (running >= s.atOnce) return later(s.refuse, 1, () => finish(c, r, "backup"));
    if (s.breaker && (c.state === "half-open" || (c.state === "open" && t < c.until))) {
      r.needless = !during([...s.silent, ...s.slow]);
      return later(s.refuse, 1, () => finish(c, r, "backup"));
    }
    if (s.breaker && c.state === "open") {
      c.state = "half-open";
      r.trial = true;
    }
    r.called = t;
    const takes = during(s.slow) ? s.drag : s.answer;
    const good = !during(s.silent) && !s.lost.includes(r.n) && takes < s.timeout;
    later(good ? takes : s.timeout, 1, () => ended(c, r, good));
  }
  function ended(c, r, good) {
    Object.assign(r, { ended: t, good });
    if (s.breaker) {
      if (r.trial) {
        Object.assign(c, good ? { state: "closed", marks: [] } : { state: "open", until: r1(t + s.pause) });
      } else if (c.state === "closed") {
        c.marks = [...c.marks, good ? "✓" : "✕"].slice(-s.window);
        const bad = c.marks.filter((m) => m === "✕").length;
        const opens = c.marks.length >= s.need && bad / c.marks.length >= s.ratio;
        if (opens) Object.assign(c, { state: "open", until: r1(t + s.pause) });
      }
    }
    if (good) finish(c, r, "real"); else later(s.tidy, 1, () => finish(c, r, "backup"));
  }
  function finish(c, r, gets) {
    Object.assign(r, { gets, done: t });
    c.busy[r.place] = null;
    fill(c);
  }
  while (todo.length) {
    todo.sort((a, b) => a.t - b.t || a.order - b.order);
    const next = todo.shift();
    t = next.t;
    next.run();
  }
  const count = (test) => requests.filter(test).length;
  return { real: count((r) => r.gets === "real"), backup: count((r) => r.gets === "backup"), needless: count((r) => r.needless), waited: count((r) => r.kind === "status" && r.late), calls: count((r) => r.called !== undefined), failedTrials: count((r) => r.trial && !r.good) };
}
