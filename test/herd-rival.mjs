const micro = (x) => Math.round(x * 1e6) / 1e6;

export function rival({ lists = [], orders = [], expiry = Infinity, share = false, grace = 0, life = 20, places = 2, query = 3, hang = query, timeout = Infinity, patience = Infinity, leaves = "one", failure = 0, waits = [] }) {
  const s = { order: 0.6, own: 1.5, way: 0.4, walk: 0.6 };
  const out = { queries: 0, stood: 0, old: 0, listWait: [], orderWait: [], stored: null, last: null };
  const todo = [];
  const row = [];
  const ledge = [];
  let list = { end: expiry };
  let flying = false;
  let sent = 0;
  let busy = 0;
  let t = 0;
  const later = (time, order, run) => todo.push({ t: micro(time), order, run });

  function fill() {
    while (busy < places && row.length) {
      const job = row.shift();
      busy++;
      job.starts?.(t);
      later(t + job.takes, 0, () => {
        busy--;
        job.ends?.();
        fill();
      });
    }
  }
  function work(job) {
    row.push(job);
    fill();
  }
  function fetch(who, forAll = true) {
    const needs = out.queries++ ? query : hang;
    const cut = needs > timeout;
    if (forAll) [flying, sent] = [true, t];
    later(t + s.way, 1, () => work({ takes: cut ? timeout : needs, ends: () => later(t + s.way, 0, () => (cut ? fetch(who, forAll) : bring(who, forAll))) }));
  }
  function bring(who, forAll) {
    if (!forAll) return out.listWait.push(micro(t - who));
    list = { end: micro(t + life) };
    out.stored ??= t;
    flying = false;
    for (const came of [who, ...(share ? ledge.splice(0) : [])]) if (came !== null) out.listWait.push(micro(t - came));
  }
  function stand(came) {
    ledge.push(came);
    if (patience === Infinity) return;
    const tired = () => {
      const at = ledge.indexOf(came);
      if (at < 0) return;
      if (leaves === "one" && t < micro(sent + patience)) return later(sent + patience, 3, tired);
      ledge.splice(at, 1);
      fetch(came, leaves === "one");
    };
    later((leaves === "one" ? sent : t) + patience, 3, tired);
  }
  function look(came) {
    if (t < list.end) return out.listWait.push(0);
    if (t < list.end + grace) {
      out.old++;
      out.listWait.push(0);
      if (!share || !flying) fetch(null);
      return;
    }
    out.stood++;
    if (share && flying) stand(came);
    else fetch(came);
  }

  for (const came of lists) later(came, 2, () => look(came));
  for (const came of orders) later(came, 1, () => work({ takes: s.order, starts: (now) => out.orderWait.push(micro(now - came)) }));
  for (const wait of waits) later(failure + wait + s.walk, 1, () => work({ takes: s.own, ends: () => (out.last = micro(t - failure)) }));
  while (todo.length) {
    todo.sort((a, b) => a.t - b.t || a.order - b.order);
    const next = todo.shift();
    t = next.t;
    next.run();
  }
  return out;
}
