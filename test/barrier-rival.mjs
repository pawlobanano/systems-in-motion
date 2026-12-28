const BASE = { pages: 6, copies: 1, places: 2, query: 2, order: 0.6, walk: 0.5, way: 0.4, poll: 0.05, wait: 20, retry: 0, from: "first", cooldown: 10, lease: 10, timeout: 60, cleanup: false, guard: true, cache: true };

export function rival(options) {
  const m = { ...BASE, ...options };
  const waves = m.waves ?? [{ t: 0 }];
  const orders = m.orders ?? [2, 5.6];
  const key = m.key ?? (() => "all");
  const group = m.group ?? (() => "all");
  const heap = [];
  let n = 0;
  const plan = (t, f) => heap.push({ t: Math.round(t * 1000) / 1000, n: n++, f });
  const shelf = new Map();
  const places = Array(m.places).fill(false);
  const line = [];
  const log = { queries: [], answers: [], refused: 0, atGuard: 0, atApp: 0, chosen: [], errors: 0, orders: [] };
  const guards = Array.from({ length: m.copies }, () => new Map());

  function admit(t) {
    while (line.length && places.includes(false)) {
      const job = line.shift();
      const place = places.indexOf(false);
      places[place] = true;
      job.start = t;
      const leave = (now) => { if (!places[place] || job.left) return; job.left = true; places[place] = false; job.done(now); admit(now); };
      plan(t + job.time, leave);
    }
  }
  const work = (t, job) => { line.push(job); admit(t); };

  function app(t, r, answer) {
    log.atApp += 1;
    const k = key(r);
    if (m.cache && shelf.get(k)) return answer(t, "cache");
    const chosenOne = r.chosen && !r.again;
    const fault = chosenOne && m.fault && !m.used ? m.fault : null;
    if (fault) m.used = true;
    log.queries.push({ t, page: r.page, key: k });
    plan(t + m.way, (now) => work(now, {
      time: fault === "hang" ? m.hang : m.query,
      done: (end) => plan(end + m.way, (home) => {
        if (fault === "error") return answer(home, "500");
        if (m.cache) shelf.set(k, true);
        answer(home, "database");
      }),
    }));
  }

  function evaluate(t, r) {
    const posts = guards[r.page % m.copies];
    const g = group(r);
    if (!posts.has(g)) posts.set(g, { tokens: m.from === "first" ? 0 : m.from, cool: -1, entry: null });
    const post = posts.get(g);
    if (t < post.cool) return "open";
    if (post.tokens > 0) { post.tokens -= 1; post.entry = null; return "open"; }
    if (!post.entry || t >= post.entry.until) { post.entry = { done: false, until: t + m.lease }; return "process"; }
    return post.entry.done ? "open" : "wait";
  }
  const postOf = (r) => guards[r.page % m.copies].get(group(r));

  function got(t, r, how) { log.answers.push({ page: r.page, wave: r.wave, t: t + m.walk, how, after: Math.round((t + m.walk - r.sent) * 100) / 100 }); }

  function forward(t, r, chosen) {
    r.chosen = chosen;
    if (chosen) log.chosen.push({ t, page: r.page });
    let over = false;
    const end = (now, how) => {
      if (over) return;
      over = true;
      if (chosen) {
        const post = postOf(r);
        const bad = how === "timeout" || (how === "500" && m.cleanup);
        if (bad) post.entry = null;
        else { post.entry = { done: true, until: now + m.lease }; post.cool = now + m.cooldown; }
      }
      if (how === "500" || how === "timeout") log.errors += 1;
      got(now, r, how);
    };
    if (chosen) plan(t + m.timeout, (now) => end(now, "timeout"));
    plan(t + m.way, (now) => app(now, r, (back, how) => plan(back + m.way, (home) => end(home, how))));
  }

  function guard(t, r) {
    log.atGuard += 1;
    if (!m.guard) return forward(t, r, false);
    const status = evaluate(t, r);
    if (status !== "wait") return forward(t, r, status === "process");
    const refuse = (now) => {
      log.refused += 1;
      if (m.retry) plan(now + m.walk + m.retry, (again) => plan(again + m.walk, (here) => guard(here, r)));
      else got(now, r, "503");
    };
    if (!m.wait) return refuse(t);
    const until = t + m.wait;
    const look = (now) => {
      if (now >= until) return refuse(now);
      const s = evaluate(now, r);
      if (s !== "wait") return forward(now, r, s === "process");
      plan(now + m.poll, look);
    };
    plan(t + m.poll, look);
  }

  waves.forEach(({ t }, wave) => {
    plan(t, () => shelf.clear());
    for (let page = 0; page < m.pages; page += 1) plan(t + m.walk, (now) => { const r = { page, wave, sent: now }; plan(now + m.walk, (here) => guard(here, r)); });
  });
  for (const t of orders) plan(t, (now) => { const o = { t: now }; log.orders.push(o); work(now, { time: m.order, done: (end) => { o.waited = Math.round((end - m.order - o.t) * 100) / 100; } }); });

  while (heap.length) {
    heap.sort((a, b) => a.t - b.t || a.n - b.n);
    const { t, f } = heap.shift();
    if (t > 120) break;
    f(t);
  }
  return log;
}
