export const MODEL = {
  clientRate: 4.5,
  serviceRate: 3,
  slowRate: 1,
  maxWaiting: 7,
  checkEvery: 1.2,
  unhealthyAfter: 2,
  healthyAfter: 2,
  breakAt: 5.6,
  brokenFor: 12,
  breakEvery: 24,
};

export const waiting = (queue) => Math.max(0, queue - 1);

function server(id, checkDue) {
  return { id, down: false, slow: false, checkDue, healthy: true, hot: false, fails: 0, passes: 0, coming: 0, queue: 0, busy: 0, served: 0, dropped: 0 };
}

function slot(servers) {
  const due = servers.map((s) => s.checkDue).sort((a, b) => a - b);
  const [size, at] = due.reduce(
    (widest, at, i) => {
      const size = (due[i + 1] ?? due[0] + MODEL.checkEvery) - at;
      return size > widest[0] ? [size, at] : widest;
    },
    [0, 0],
  );
  return (at + (size || MODEL.checkEvery) / 2) % MODEL.checkEvery;
}

const pace = ({ slow }) => (slow ? MODEL.slowRate : MODEL.serviceRate);

const load = ({ coming, queue }) => coming + queue;

export class Traffic {
  constructor(scene, hooks) {
    this.scene = scene;
    this.hooks = hooks;
    const found = scene.entities.filter((e) => e.kind === "server");
    this.servers = new Map(found.map((e, i) => [e.id, server(e.id, 0.4 + (i * MODEL.checkEvery) / found.length)]));
    this.flows = (scene.flows ?? []).map((flow) => ({ ...flow, due: 0, turn: 0 }));
    this.balancer = scene.balancer ? { ...scene.balancer, due: 0, turn: 0 } : null;
    this.stats = { served: 0, dropped: 0, failed: 0 };
    this.retired = new Set();
    this.time = 0;
  }

  adopt(scene) {
    this.scene = scene;
    const found = scene.entities.filter((e) => e.kind === "server");
    const servers = new Map(found.map((e) => [e.id, this.servers.get(e.id)]));
    for (const e of found) {
      if (!servers.get(e.id)) servers.set(e.id, server(e.id, slot([...servers.values()].filter(Boolean))));
    }
    for (const [id, s] of this.servers) {
      if (servers.has(id)) continue;
      this.stats.failed += s.queue;
      this.retired.add(id);
      this.hooks.lost(id);
    }
    this.servers = servers;
    const b = this.balancer;
    if (!b) return;
    const { rate, routes, algorithm } = scene.balancer;
    Object.assign(b, { rate, routes, algorithm, due: Math.min(b.due, 1 / Math.max(rate, 0.1)) });
  }

  toggle(id) {
    const s = this.servers.get(id);
    if (!s) return false;
    s.down = !s.down;
    if (s.down) {
      this.stats.failed += s.queue;
      this.hooks.lost(id);
      s.queue = 0;
      s.busy = 0;
      s.hot = false;
      this.hooks.queued(id, 0);
    }
    this.hooks.state(id, s.down ? "down" : "ok");
    return true;
  }

  drag(id) {
    const s = this.servers.get(id);
    if (!s || s.down) return false;
    const before = pace(s);
    s.slow = !s.slow;
    s.busy *= before / pace(s);
    this.hooks.slowed(id, s.slow);
    return true;
  }

  outage(dt) {
    const s = this.servers.get(this.scene.breaks);
    if (!s) return;
    this.time = (this.time + dt) % MODEL.breakEvery;
    const since = this.time - MODEL.breakAt;
    if ((since >= 0 && since < MODEL.brokenFor) !== s.down) this.toggle(s.id);
  }

  tick(dt) {
    if (dt <= 0) return;
    this.outage(dt);
    for (const flow of this.flows) {
      flow.due -= dt;
      while (flow.due <= 0) {
        this.spawn(flow);
        flow.due += 1 / flow.rate;
      }
    }
    const b = this.balancer;
    if (b) {
      if (b.rate > 0) {
        b.due -= dt;
        while (b.due <= 0) {
          this.request();
          b.due += 1 / b.rate;
        }
      }
      for (const s of this.servers.values()) {
        s.checkDue -= dt;
        if (s.checkDue <= 0) {
          this.check(s);
          s.checkDue += MODEL.checkEvery;
        }
      }
    }
    for (const s of this.servers.values()) this.serve(s, dt);
  }

  spawn(flow) {
    const hops = flow.route.map((hop) => (Array.isArray(hop) ? hop[flow.turn % hop.length] : hop));
    flow.turn++;
    this.hop(hops, 0);
  }

  hop(hops, i) {
    this.hooks.send(hops[i], "req", (to) => {
      if (i === hops.length - 1) {
        this.land(to);
        return;
      }
      this.hooks.passed(to, "req");
      this.hooks.chose(to, hops[i + 1]);
      this.hop(hops, i + 1);
    });
  }

  land(id) {
    const s = this.servers.get(id);
    if (!s && this.retired.has(id)) {
      this.stats.failed++;
      this.hooks.failed(id);
      return;
    }
    if (!s) {
      this.hooks.passed(id, "req");
      return;
    }
    if (s.down) {
      this.stats.failed++;
      this.hooks.failed(id);
      return;
    }
    if (waiting(s.queue) >= MODEL.maxWaiting) {
      s.dropped++;
      this.stats.dropped++;
      this.hooks.dropped(id);
      return;
    }
    s.queue++;
    this.hooks.queued(id, s.queue);
    if (waiting(s.queue) === MODEL.maxWaiting) this.heat(s, true);
  }

  heat(s, hot) {
    if (s.hot === hot) return;
    s.hot = hot;
    this.hooks.hot(s.id, hot);
  }

  serve(s, dt) {
    if (s.down || s.queue === 0) {
      s.busy = 0;
      return;
    }
    s.busy += dt;
    const time = 1 / pace(s);
    while (s.busy >= time && s.queue > 0) {
      s.busy -= time;
      s.queue--;
      s.served++;
      this.stats.served++;
      this.hooks.served(s.id, s.queue);
      if (waiting(s.queue) < MODEL.maxWaiting / 2) this.heat(s, false);
    }
  }

  request() {
    const b = this.balancer;
    this.hooks.send(b.entry, "req", (lb) => {
      const healthy = [...this.servers.values()].filter((s) => s.healthy);
      if (!healthy.length) {
        this.stats.failed++;
        this.hooks.failed(lb);
        return;
      }
      const s = this.choose(healthy);
      s.coming++;
      const link = b.routes.get(s.id);
      this.hooks.passed(lb, "req");
      this.hooks.chose(lb, link);
      this.hooks.send(link, "req", (id) => {
        s.coming--;
        this.land(id);
      });
    });
  }

  choose(healthy) {
    const b = this.balancer;
    const inTurn = healthy.map((_, i) => healthy[(b.turn + i) % healthy.length]);
    const skipped = b.algorithm === "least connections" ? inTurn.findIndex((s) => load(s) === Math.min(...healthy.map(load))) : 0;
    b.turn += skipped + 1;
    return inTurn[skipped];
  }

  check(s) {
    const link = this.balancer.routes.get(s.id);
    this.hooks.send(link, "ping", (id) => {
      if (this.servers.get(s.id) !== s) return;
      this.beat(s, !s.down);
      if (s.down) {
        s.passes = 0;
        s.fails++;
        this.hooks.missed(id);
        if (s.fails >= MODEL.unhealthyAfter) s.healthy = false;
      } else {
        s.fails = 0;
        s.passes++;
        this.hooks.passed(id, "ping");
        if (s.passes >= MODEL.healthyAfter) s.healthy = true;
      }
    });
  }

  beat(s, passed) {
    this.hooks.beat(s.id, passed ? "pass" : "fail");
  }

  health() {
    const servers = [...this.servers.values()];
    return { up: servers.filter((s) => s.healthy).length, all: servers.length };
  }

  totals() {
    const { served, dropped, failed } = this.stats;
    const { up, all } = this.health();
    return [
      { name: "served", value: served },
      { name: "inFlight", value: this.hooks.inFlight() },
      { name: "queued", value: [...this.servers.values()].reduce((sum, s) => sum + waiting(s.queue), 0) },
      { name: "dropped", value: dropped, warn: dropped > 0 },
      { name: "failed", value: failed, warn: failed > 0 },
      { name: "healthy", value: all ? `${up}/${all}` : "–", warn: up < all },
    ];
  }

  legend() {
    return ["req", ...(this.balancer ? ["ping", "fail"] : []), "queue", "rejected"];
  }

  read(id) {
    const s = this.servers.get(id);
    if (!s) {
      const { up, all } = this.health();
      const flows = this.flows.reduce((sum, flow) => sum + flow.rate, 0);
      return { algorithm: this.balancer?.algorithm ?? "round robin", healthy: `${up}/${all}`, sending: flows + (this.balancer?.rate ?? 0) };
    }
    const { down, slow, healthy, hot, served, dropped } = s;
    const queued = waiting(s.queue);
    const full = queued >= MODEL.maxWaiting;
    const notes = [down && "broken", slow && !down && "slowed", !healthy && "unhealthy", hot && "overloaded", full && "full"].filter(Boolean);
    return { down, slow, healthy, hot, full, rate: pace(s), waiting: queued, served, dropped, state: notes.length ? notes : ["running"] };
  }

  wire(id) {
    const { to } = this.scene.links.find((link) => link.id === id);
    return this.servers.get(to)?.healthy === false ? "down" : "live";
  }
}
