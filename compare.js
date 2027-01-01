import { layer } from "./back.js";
import { rod } from "./rod.js";
import { $, element } from "./dom.js";
import { glimpse } from "./glimpse.js";
import { local } from "./lessons/index.js";
import { choose, merge, odd, plain, rival, tested, union } from "./pair.js";
import { WHEEL } from "./tap.js";

export function compare({ box, lead, here, words, span, calm, play }) {
  const peek = element("p", { className: "split-peek", hidden: true });
  const bar = rod({ span: () => bounds, moved: () => engine?.world.ask(), calm, picked: aim });
  for (const type of ["pointerdown", "pointerup", "mousedown", "dblclick"]) bar.node.addEventListener(type, (event) => event.stopPropagation());
  let bounds = { ends: [0, 0], right: 0, y: 0, corner: [0, 0], scale: 1 };
  let engine = null;
  let rig = null;
  let scene = null;
  let on = false;
  let over = false;
  let place = null;
  let other = null;
  let side = "b";
  let brief = null;
  let edge = 0;
  let uncover = () => {};

  function test() {
    const { lab, values } = here();
    return lab ? tested(lab, values) : null;
  }

  const ready = () => !over && Boolean(test()?.pair);
  const able = () => Boolean(engine) && ready() && !on && play.shows();
  const own = () => here().values[test().id];
  const name = (id) => plain(local(test().options.find((one) => one.id === id).name, here().lang));
  const sides = () => (on ? [lead(), rig.twin] : [lead()]);

  function open(id) {
    rig ??= engine.make();
    scene = here().lab.step({ ...here().values, [test().id]: id }).scene;
    bounds = span();
    rig.open(scene, here().lang);
    engine.world.tickers.add(tick);
  }

  function close() {
    engine.world.tickers.delete(tick);
    rig.close();
    bar.node.hidden = true;
  }

  function follow() {
    const { twin } = rig;
    const { view, spread, lang } = lead();
    if (twin.view === view && twin.spread === spread && twin.lang === lang) return;
    Object.assign(twin, { view, spread });
    twin.show(scene, lang);
    if (on) say();
  }

  function tick(dt) {
    follow();
    const moving = rig.twin.tick(dt);
    if (brief) return moving;
    const spot = bar.step(dt);
    if (spot.gone) {
      close();
      return moving;
    }
    cut(spot.x);
    rig.show(spot);
    return moving || spot.moving;
  }

  function cut(x) {
    edge = x;
    rig.cut(x);
  }

  function say() {
    const { at, slider, value, pick } = words();
    const [a, b] = [name(own()), name(other)];
    bar.say({ a, b, slider, value: (part) => value(part, a, b), pick: { a: pick(at.a, a), b: pick(at.b, b) } }, side);
  }

  function aim(to) {
    side = to;
    say();
    play.changed();
  }

  function oppose(id) {
    other = id;
    open(other);
    say();
  }

  function subject() {
    const id = odd(...sides().map((each) => each.shapes().map(({ id }) => id))) ?? test().shape;
    const { left, right } = rig.twin.reach(id) ?? lead().reach(id);
    return (left + right) / 2 - box.getBoundingClientRect().left;
  }

  function start(id) {
    on = true;
    place = here().lab;
    side = "b";
    oppose(id);
    rig.show(bar.step(0));
    bar.enter(subject());
    uncover = layer(toggle);
  }

  function stop() {
    on = false;
    uncover();
    if (bar.leave()) $("lab").querySelector(".versus").focus({ preventScroll: true });
  }

  function blink(id) {
    play.leave();
    play.seeks();
    brief = id;
    open(id);
    cut(0);
    play.freeze(true, name(id));
    peek.textContent = name(id);
    peek.style.transform = `translate(${bounds.corner.map((at) => `${at.toFixed(1)}px`).join()})`;
    peek.hidden = false;
  }

  function unblink() {
    if (!brief) return;
    brief = null;
    peek.hidden = true;
    close();
    play.freeze(false);
  }

  glimpse($("lab"), {
    takes: (button) => able() && bar.node.hidden && button.matches('.settings .segments button[aria-pressed="false"]'),
    show: ({ value }) => blink(value),
    hide: unblink,
  });

  function fit() {
    if (!rig || bar.node.hidden) return;
    bounds = span();
    rig.fit();
    bar.fit();
  }

  function drop() {
    unblink();
    if (on) uncover();
    on = false;
    if (rig) close();
  }

  const even = () => JSON.stringify(lead().totals()) === JSON.stringify(rig.twin.totals());

  function begin(id, { keyed, holds }) {
    play.lower();
    start(id);
    play.changed();
    if (keyed) bar.focus();
    if (holds) return;
    const { still } = lead().traffic;
    for (const at of [still, Math.max(still, lead().plan(scene).still)]) {
      if (!even()) return;
      play.stop(at);
      rig.twin.tick(0);
    }
  }

  function toggle(keyed) {
    if (on && here().lab !== place) return drop();
    if (!engine || !ready()) return;
    play.leave();
    play.seeks();
    if (!on) return begin(rival(test(), own()), { keyed });
    stop();
    play.changed();
  }

  return {
    enter(world, make) {
      box.append(bar.node, peek);
      bar.node.addEventListener("wheel", (event) => world.zoom(event), { passive: false });
      bar.node.addEventListener("pointerdown", (event) => event.button === WHEEL && world.take(event));
      bar.node.addEventListener("mousedown", (event) => event.button === WHEEL && event.preventDefault());
      new ResizeObserver(fit).observe($("frame"));
      engine = { world, make };
    },
    ready,
    able,
    get on() {
      return on && here().lab === place;
    },
    get lead() {
      return words().lead(name(own()), name(other));
    },
    seat(control, id) {
      const at = this.on && control === test().id && { [own()]: "a", [other]: "b" }[id];
      return at ? { at: words().at[at], className: `seat ${at}${side === at ? " aims" : ""}` } : null;
    },
    held: () => on && bar.held(),
    slide(key) {
      if (on) bar.slide(key);
      return on;
    },
    toggle,
    begin(id, holds) {
      if (engine && ready()) begin(id, { holds });
    },
    get second() {
      return this.on ? other : null;
    },
    drop,
    end() {
      drop();
      over = true;
    },
    take(values) {
      if (!on || "test" in values) return false;
      const next = choose({ a: own(), b: other, side }, values[test().id]);
      const moved = next.a !== own();
      if (!moved && next.b === other) aim(next.side);
      else if (moved) play.set({ [test().id]: next.a });
      else {
        play.leave();
        oppose(next.b);
        play.changed();
      }
      return true;
    },
    change(values) {
      const { traffic } = lead();
      const moved = "test" in values;
      if (moved) oppose(rival(test(), own()));
      else say();
      play.again();
      if (moved) return play.frame();
      lead().traffic.follow(traffic);
      play.live();
    },
    warm() {
      if (!engine || on || brief || !ready() || !bar.node.hidden) return false;
      if (!rig) {
        rig = engine.make();
        rig.warm();
        return true;
      }
      if (scene) return false;
      open(rival(test(), own()));
      close();
      return false;
    },
    fit,
    sides,
    front: (x) => (on && x - box.getBoundingClientRect().left > edge ? rig.twin : lead()),
    signed: (facts, from) => (facts && on ? { ...facts, kind: `${words().at[from === lead() ? "a" : "b"]}: ${facts.kind}` } : facts),
    named: ({ side: at }, text) => (at ? `${words().at[at]}: ${text}` : text),
    loop() {
      const loop = lead().loop();
      return on && loop ? { ...loop, events: merge(loop.events, rig.twin.loop().events) } : loop;
    },
    tell: (event) => (event.side === "b" ? rig.twin : lead()).tell(event),
    totals: () => (brief ? rig.twin : lead()).totals(),
    rivals: () => (on ? rig.twin.totals() : []),
    legend: () => union(...sides().map((each) => each.legend())),
    dress: () => rig?.twin.setTheme(lead().theme),
  };
}
