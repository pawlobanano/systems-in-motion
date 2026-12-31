import { again } from "./again.js";
import { layered, travel, watch } from "./back.js";
import { bring } from "./bring.js";
import { crowd } from "./caption.js";
import { cards } from "./cards.js";
import { colours } from "./colours.js";
import { comeback } from "./comeback.js";
import { cue } from "./cue.js";
import { dissolve } from "./dissolve.js";
import { controls, steps } from "./dock.js";
import { $ } from "./dom.js";
import { drawer } from "./drawer.js";
import { ending } from "./ending.js";
import { encore } from "./encore.js";
import { build } from "./engine.js";
import { ended, passed } from "./events.js";
import { clear, fade } from "./fade.js";
import { fit } from "./fit.js";
import { follow, goOn, steady } from "./focus.js";
import { form } from "./form.js";
import { front } from "./front.js";
import { glance } from "./glance.js";
import { hints } from "./hints.js";
import { hold as holds } from "./hold.js";
import { hotkeys } from "./hotkeys.js";
import { HUES } from "./hues.js";
import { install } from "./install.js";
import { invite } from "./invite.js";
import { lab } from "./lab.js";
import { layers } from "./layers.js";
import { measure } from "./live.js";
import { leaf } from "./leaf.js";
import { leads } from "./leads.js";
import { letters } from "./letters.js";
import { lull } from "./lull.js";
import { modelNote } from "./model-note.js";
import { nudge } from "./nudge.js";
import { numbers } from "./numbers.js";
import { offline } from "./offline.js";
import { opening } from "./opening.js";
import { pause } from "./pause.js";
import { href, key, known } from "./place.js";
import { recall, save } from "./prefs.js";
import { press } from "./press.js";
import { presses } from "./presses.js";
import { reading } from "./reading.js";
import { retreat } from "./retreat.js";
import { rings } from "./rings.js";
import { room } from "./room.js";
import { sceneMenu } from "./scene-menu.js";
import { seek } from "./seek.js";
import { settings } from "./settings.js";
import { share } from "./share.js";
import { Sheet } from "./sheet.js";
import { slumber } from "./slumber.js";
import { standstill } from "./standstill.js";
import { switches } from "./switches.js";
import { timeline } from "./timeline.js";
import { tips } from "./tips.js";
import { squeeze, top } from "./top.js";
import { tray } from "./tray.js";
import { understudy } from "./understudy.js";
import { visits } from "./visits.js";
import { arrival, say } from "./voice.js";
import { preview } from "./wheel.js";
import { whereabouts } from "./whereabouts.js";
import { lessons, local, open, ready } from "./lessons/index.js";

const GLIDE = 1.2;
const APPEAR = 150;
const LEVEL = 0.9;
const MELT = 500;
const WARM = 700;

const coarse = matchMedia("(pointer: coarse)");
const still = matchMedia("(prefers-reduced-motion: reduce)");
const prefs = settings(coarse.matches);
const { tie } = prefs;
const touchWords = () => coarse.matches && Boolean(space.frame());
let sheet;
let shown = "";
let ends = false;
let read = "";
const rests = pause(() => still.matches);
const { stands } = rests;
const spot = whereabouts(() => versus?.on && versus.lead);
const { chosen, current, near, step } = spot;
const brings = bring(() => lost.show());
const kept = offline({ installed: install.done, able: () => returns.able(), leave: () => kept.load(returns.keep()) });
const shortcuts = letters(() => {
  renderBar();
  renderControls();
});
let lost;
let radial;
let shapes;
let fitter;
let bar;
let ring;
let guides;
let visit;
let returns;
let sharing;
let seeker;
let pages;
let labs;
let versus;
let figures;
let warming = 0;
let coat;
let tools;
let stack;
let inLab = false;
let raised = false;
let owed = false;
let story;
const face = front({
  read: () => ({ prefs, next: prefs.other(), early: !lessons.every(spot.opened), loading: engine.loading, trouble: lost?.trouble() }),
  acts: {
    lang: () => tools.lang(prefs.other().lang),
    list: () => stack.browse(),
    skip: () => location.replace(spot.home()),
    reload: () => window.reload(),
    solve() {
      const { lesson, index } = current();
      location.replace(href({ lesson, index: index + 1 }));
    },
    move(delta) {
      if (current().front === "end") step(delta);
      else if (stands()) seeker.step(delta);
    },
  },
});
const space = room({ strip: () => prefs.shows("strip"), lab: () => inLab, sheet: () => sheet, low: () => getComputedStyle(document.documentElement).getPropertyValue("--low") === "1", front: () => face.area(), split: () => Boolean(versus?.on) });
const engine = build({ ...understudy(), prefs, space });
const stepBack = retreat();
const homes = ({ front, lesson }) => (front ?? lesson.id) !== read && Boolean(engine.world.turned());
const covered = () => stack.covered() || space.hidden();
const meet = () => face.show(current().front, story.phase());
const sleeper = slumber({
  engine,
  stops: () => lost.on(),
  beat(seconds) {
    figures.tell();
    labs.tick(seconds);
    taught.tick(seconds);
  },
  changed(asleep) {
    if (asleep && !covered()) stack.event("sleep");
    rest();
  },
  seen: () => lost.seen(),
});
const { own, shown: run } = timeline({ engine, prefs, versus: () => versus, first: () => story.first(), stands, reads: () => Boolean(space.frame()) && sheet.height !== "peek", changed: () => figures.tell(), moved: () => crowd($("caption")) });
const pausing = cue({ words: () => tie(prefs.ui.time.cue), low: () => Boolean(space.frame()) && sheet.height === "peek" });
const thing = holds({
  stage: $("stage"),
  world: () => engine.world,
  scene: () => engine.diorama,
  room: () => space.stage(),
  ready: () => stands() && !face.on && !sleeper.on() && !$("time").inert && !$("time").hidden,
  calm: () => still.matches,
  words: () => prefs.ui.time.pull,
  ring: () => ring,
  over: () => shapes.clear(),
  learnt: () => taught.did("pull"),
  leave: () => $("pause").focus(),
  hushed: () => circle.hushed(),
});
const circle = encore({
  stage: $("stage"),
  words: () => prefs.ui,
  clearing: space.clearing,
  allow: () => !versus.on && !covered() && !lost.on() && !sheet.dragging && engine.world.still() && !(space.frame() && model.opened()) && stack.open("encore"),
  act: () => $("pause").click(),
  zoom: (event) => engine.world.zoom(event),
  take: (event) => engine.world.take(event),
});
const invites = invite({ able: () => Boolean(install.way()) && !brings.state() && !stack.refused("tip"), lessons, read: spot.read, here: current, left: remains });
const [invitation, ...gestures] = hints({
  words: tipWords,
  placed: () => space.placeBars(),
  able: (name) => ({ install: invites, line: guides.leads, push: () => !inLab, onward: () => labs.leads() })[name]?.() ?? true,
  shown: (name) => name === "push" && touchWords() && !still.matches && pages.nod(),
  press: { install: () => stack.invited() },
});
const taught = tips(
  [
    invitation,
    nudge(() => Boolean(space.frame()) && sheet.height === "peek" && !stack.refused("tip") && !radial.opened()),
    pausing,
    thing.tip,
    glance({ words: () => tie(prefs.ui.compare.hold), ready: () => stands() && versus.able() && (!space.frame() || sheet.height === "peek") }),
    ...gestures,
  ],
  {
    known: recall("sim:tips").split(" "),
    free: () => !engine.loading && !face.on && !visit.on() && !stack.refused("tip") && !radial.opened() && !engine.world.held && !sheet.dragging && !rests.gripped(),
    learnt: (names) => save("sim:tips", names.filter(Boolean).join(" ")),
  },
);
function tipWords(name) {
  const said = (touchWords() ? prefs.ui.touch : prefs.ui).tips[name];
  if (name !== "onward") return tie(said);
  const to = near(1);
  return tie(said(!to.front && local(to.lesson.title, prefs.lang)));
}

function remains() {
  const loop = run.loop();
  if (over()) return 0;
  return loop && !stands() ? loop.length - run.now().t : Infinity;
}

function named({ lesson, lab, step }) {
  const [course, part] = [lesson.title, step.title].map((words) => local(words, prefs.lang));
  return lab ? `${prefs.ui.lab}: ${course}` : `${part} · ${course}`;
}

function goesOn() {
  taught.did("push");
  if (inLab) taught.did("onward");
}

const widens = ending(() => prefs.ui);
const model = modelNote({ prefs, space, sheet: () => sheet, allow: () => stack.open("note"), changed: rest });
const words = reading({ ...spot, prefs, pause: rests, touch: touchWords, sheet: () => sheet, guides: () => guides, link: () => visit.page() });

function renderBar() {
  const { lesson, lab } = current();
  top(lesson, lab, { ...prefs, touch: touchWords() });
  taught.again();
  tools.show();
  squeeze();
}

function renderSteps(here) {
  const { lesson, index, lab } = here;
  const [past, then] = [near(-1), near(1)];
  steady($("step-list"), () => steps(lesson, index, lab, { ...prefs, go: (lesson, index) => spot.go({ lesson, index }), past, then }));
}

function halt() {
  engine.diorama.paused = rests.stops();
  engine.world.ask();
}

const over = () => (face.on ? story.over() : seeker.ended());

function renderControls() {
  ends = over();
  controls({ stands: stands(), ends }, prefs.ui);
  widens(ends && !face.on);
  if (ends) circle.draw();
  else circle.leave();
  halt();
}

function grip(on) {
  rests.grip(on);
  if (on) circle.leave();
  halt();
}

function stand() {
  if (rests.stand()) renderControls();
}

function rewinds() {
  if (!face.on) taught.did("pause");
  stand();
}

function finish() {
  if (face.on) return;
  stand();
  say(prefs.ui.time.over);
  circle.soon();
}

function tell(t) {
  const loop = run.loop();
  say(loop && (ended(t, loop.length) ? prefs.ui.time.over : run.name(passed(loop.events, t))));
}

function leave() {
  pages.end(false);
  visit.leave();
}

function setLarge(on) {
  pages.end(false);
  space.enlarge(on);
  stepBack(space.large);
  model.close();
  space.placeBars();
  widens(ends && !face.on);
  circle.fit();
  lost.show();
  engine.diorama.focus();
}

const reads = layered(space.hidden, () => sheet.set(sheet.kept.half === "full" ? "peek" : "half"));

function toggleLarge() {
  if (space.frame()) sheet.set(sheet.height === "peek" ? "half" : "peek");
  else setLarge(!space.large);
}

function rest() {
  const { scene, text } = space.behind();
  document.documentElement.classList.toggle("no-scene", scene);
  document.documentElement.classList.toggle("no-text", text);
  engine.world.shade(scene || space.hidden());
  $("time").inert = scene || text || space.hidden() || lost.on();
  lost.show();
  sleeper.sleep(covered());
}

const door = () => ($("menu").offsetParent ? $("menu") : $("more"));

function reframe() {
  const home = owed;
  owed = false;
  engine.diorama.focus({ duration: home ? GLIDE : 0.6, reset: home });
  if (home && still.matches) engine.world.land();
}

function renderScene(here, fresh, size, { stays, turned, home } = {}) {
  const { step } = here;
  const glides = size !== null && Math.abs(sheet.size - size) >= 1;
  engine.diorama.widest = spot.widest(here);
  engine.diorama.show(step.scene, prefs.lang, { fresh, turned });
  const alt = step.alt ? local(step.alt, prefs.lang) : null;
  Object.assign(engine.world.renderer.domElement, { role: alt && "img", ariaLabel: alt });
  shapes.reach();
  const bare = !seeker.show();
  guides.arm(here, prefs.lang);
  sharing.draw();
  if ($("time").hidden !== bare) {
    $("time").hidden = bare;
    crowd($("caption"));
    sheet.fit();
  }
  figures.name(here);
  figures.tell();
  if ((fresh || glides) && !stays) owed = !engine.diorama.focus({ duration: glides ? GLIDE : undefined, reset: home }) && Boolean(home);
  if (home && still.matches) engine.world.land();
  if (glides) sheet.glide(size);
  if (versus.on) ring.again();
  versus.fit();
}

function enact(link) {
  versus.drop();
  Object.assign(chosen(current().lesson) ?? {}, link.values);
  if (link.view) prefs.view = engine.diorama.view = link.view;
  if (link.at) engine.world.turnTo(link.turn ?? [0, 0]);
  shown = "";
}

function compares() {
  if (engine.loading) return;
  visit.compare((id, holds) => {
    engine.settle();
    versus.begin(id, holds);
  });
}

function begin(stays) {
  if (!rests.held() || seeker.ended()) rests.hold(current().step);
  restart(stays);
}

const lands = (lab) => (lab === inLab ? sheet.height : !lab && (raised || sheet.height !== "peek") ? "half" : "peek");

function restart(stays) {
  const here = current();
  leave();
  seeker.leave();
  stack.event("step");
  redraw(here, true, { stays });
}

const melt = (change) => fade(engine.world, change, MELT);

function rerun() {
  leave();
  const glides = seeker.again();
  rests.play();
  if (glides) renderControls();
  else restart();
}

function redraw(here, fresh, { stays } = {}) {
  const size = words.show(here, fresh, { stays: fresh });
  labs.show(here);
  halt();
  renderScene(here, fresh, size, { stays });
  renderControls();
}

function warm() {
  clearTimeout(warming);
  warming = setTimeout(() => {
    if (engine.diorama.passage || face.on) return;
    const scenes = [near(1), near(-1)].filter((place) => place && !place.front && ready(place.lesson)).map((place) => spot.filled(place).step.scene);
    if (scenes.some((scene) => engine.diorama.warm(scene)) || versus.warm()) warm();
  }, WARM);
}

function render() {
  const link = spot.waits() ? null : visit.read();
  if (link) enact(link);
  const here = current();
  const { lesson, index, lab, step } = here;
  const shownKey = key(here);
  const place = pages.place();
  const turned = Boolean(place) && key(place) === shownKey;
  pages.end(turned);
  $("caption").classList.toggle("turned", turned);
  const fresh = shownKey !== shown;
  const switched = lab !== inLab;
  const moved = switched || lesson.id !== read;
  const home = !link?.at && (owed || homes(here));
  if (fresh && read) {
    if (!here.front) say(...arrival(here, lesson.id !== read, prefs.ui, prefs.lang));
    if (space.low()) $("stage").scrollIntoView();
  }
  read = here.front ?? lesson.id;
  shown = shownKey;
  const height = lands(lab);
  if (switched) raised = lab && sheet.height !== "peek";
  inLab = lab;
  if (fresh) {
    if (!here.front) spot.keep(here);
    seeker.leave();
    stack.event("step");
    versus.drop();
    document.documentElement.classList.remove("comparing");
  }
  document.documentElement.lang = prefs.lang;
  document.title = here.front ? prefs.ui.course : `${lab ? named(here) : local(step.title, prefs.lang)} · Systems in Motion`;

  if (fresh) {
    if (here.front || face.on) rests.play();
    rests.hold(step);
    story.begin(rests.held(), !engine.loading && here.front);
  }
  if (link?.at) rests.stand();
  coat.lesson(lesson);
  const leaves = !here.front && face.holds(document.activeElement);
  meet();
  const edge = switched ? sheet.edge() : 0;
  renderBar();
  const size = words.show(here, fresh, { linked: Boolean(link?.at) });
  renderSteps(here);
  labs.show(here);
  if (switched) {
    sheet.hold(edge);
    sheet.set(height);
  }
  model.render(here, fresh, moved);
  halt();
  renderScene(here, fresh, switched ? null : size, { turned, home });
  if (link && !visit.open(link) && link.at) {
    rests.hold(step);
    restart();
  }
  if (link) visit.wants(link.compare);
  if (fresh) story.open();
  renderControls();
  if (leaves) goOn($("caption").querySelector("h1"));
  compares();
  lost.show();
  warm();
}

function start() {
  sharing = share({ make: () => visit.link(), words: () => prefs.ui.time.link });
  seeker = seek({
    run,
    hold: grip,
    stand: rewinds,
    stop: finish,
    calm: () => still.matches,
    melt,
    clear,
    follow(now) {
      if (over() !== ends) renderControls();
      guides.draw(now);
      visit.draw(now);
    },
    cue: pausing.see,
    control(hand) {
      const show = drawer({ box: $("drawer"), hand, words: () => prefs.ui.time, link: sharing.node });
      thing.by(hand);
      return (loop, now) => {
        show(loop, now);
        if (now) thing.tell(now);
      };
    },
  });
  labs = lab({
    engine,
    prefs,
    spot,
    space,
    sheet: () => sheet,
    shapes: () => shapes,
    numbers: () => figures,
    calm: () => still.matches,
    leave,
    seeks() {
      seeker.leave();
      circle.leave();
    },
    stand,
    grip,
    glimpsed: () => taught.did("glimpse"),
    begin,
    again: () => restart(true),
    reread(here) {
      if (words.show(here, false, { stays: true }) !== null) guides.arm(here, prefs.lang);
    },
    redraw: (here) => redraw(here, false),
  });
  ({ versus } = labs);
  ring = rings((id) => versus.sides().forEach((each) => each.mark(id)));
  guides = leads({
    box: $("caption"),
    next: $("leaf"),
    ring,
    run: own,
    to: seeker.to,
    plan: (scene) => engine.diorama.plan(scene),
    choices: chosen,
    set: labs.choose,
    stand: rewinds,
    clear: () => shapes.pinned.clear(),
    space,
    sheet: () => sheet,
    calm: () => still.matches,
    play: () => $("pause").click(),
    tell(t) {
      taught.did("line");
      tell(t);
    },
    words: () => prefs.ui.time,
  });
  visit = visits({
    here: current,
    run: own,
    place: seeker.place,
    ring,
    ringAt: guides.ringAt,
    look: () => ({ values: chosen(current().lesson), compare: versus.second, view: prefs.view, turn: engine.world.turned() }),
    named,
  });
  story = opening({
    run,
    stop: stand,
    slow: (pace) => (engine.diorama.pace = pace),
    level: () => !engine.world.held && engine.diorama.focus({ reset: true, duration: LEVEL }),
    fade: (change) => fade(engine.world, change),
    melt: (change) => (still.matches ? change() : melt(change)),
    glide: seeker.to,
    gripped: seeker.gripped,
    calm: () => still.matches,
    changed: meet,
  });
  engine.tick((dt) => seeker.tick(dt));
  engine.tick((dt) => story.tick(dt));
  sheet = new Sheet({
    grip: $("grip"),
    card: $("caption"),
    word: ".word",
    text: ".scroll",
    stays: ".point p, .lead",
    zones: ".eyebrow, .title",
    active: () => Boolean(space.frame()),
    moved: (height) => {
      engine.moved();
      sleeper.sleep(stack.covered());
      stack.event("panel");
      if (sheet.dragging) engine.world.halt();
      if (height === "full") stack.event("full");
      if (height !== "peek" && (sheet.dragging || document.documentElement.classList.contains("moving"))) {
        stack.event("rise");
        taught.did("panel");
      }
    },
    settled: (height) => {
      reads();
      rest();
      guides.show();
      if (height !== "peek" && !shapes.pinned.fits()) shapes.pinned.clear();
      if ((owed || !engine.framed()) && !space.hidden() && space.frame()) reframe();
    },
  });
  coat = colours({ engine, prefs, versus });
  tools = switches({
    engine,
    prefs,
    colours: coat,
    leave,
    event: (name) => stack.event(name),
    top: renderBar,
    all() {
      fitter.refresh();
      if (versus.on) visit.leave();
      render();
    },
  });
  coat.theme();
  prefs.follow(() => {
    sleeper.poke();
    pages.end(false);
    if (prefs.theme === "system") dissolve(coat.theme);
  });
  const turn = form({
    engine,
    prefs,
    space,
    allow: () => stack.open("upright"),
    rest,
    resized() {
      pages.end(false);
      sheet.fit();
      crowd($("caption"));
      squeeze();
    },
    turned() {
      stack.event("form");
      renderBar();
      setLarge(space.large);
      rest();
    },
    fit() {
      space.placeBars();
      rest();
      engine.diorama.focus({ duration: 0.5 });
    },
  });
  window.addEventListener("resize", () => {
    turn.check();
    versus.fit();
    widens(ends && !face.on);
    circle.fit();
  });

  const quiet = lull($("caption"), engine);

  measure();
  shapes = cards({ engine, prefs, versus, ring, space, face, sheet: () => sheet, stack: () => stack, taught, choose: labs.choose, touched: labs.touched });
  figures = numbers({ engine, prefs, spot, space, versus, shapes, gripped: rests.gripped });
  fitter = fit({
    words: (way) => prefs.ui[way],
    acts: { fit: () => engine.world.refit(), home: () => engine.diorama.focus({ reset: true }) },
    spot: () => space.corner(),
    back: door,
    watch: [$("frame"), $("legend"), $("brief")],
  });
  bar = tray(document.querySelector(".top"), () => stack.open("tray"));
  radial = sceneMenu({
    engine,
    prefs,
    space,
    sheet: () => sheet,
    touch: touchWords,
    stands,
    ends: over,
    blocked: () => stack.refused("wheel") || lost.on() || face.on,
    opens() {
      stack.event("wheel");
      taught.did("menu");
      if (space.hidden()) sheet.set("peek");
      if (space.behind().scene) model.close();
    },
    large: toggleLarge,
    view: tools.view,
  });

  stack = layers({
    prefs,
    spot,
    shortcuts,
    touch: touchWords,
    coarse: () => coarse.matches,
    calm: () => still.matches,
    space,
    face,
    shapes,
    model,
    encore: circle,
    tray: bar,
    wheel: radial,
    turn,
    quiet,
    changed: rest,
    staged: engine.staged,
    door,
    install,
    kept,
    renew: () => brings.ask(kept.take, (taken) => (taken ? kept.load(returns.keep()) : stack.browse())),
    asked: () => taught.did("install"),
    preview: () => preview(radial.items(), engine.lens),
  });
  $("caption").addEventListener("click", (event) => {
    const on = event.target.closest(".way");
    if (!on || event.metaKey || event.ctrlKey || event.shiftKey) return;
    event.preventDefault();
    travel(on.getAttribute("href"));
  });

  presses($("stage"), {
    cards: shapes,
    space,
    face,
    hushed: circle.hushed,
    home: () => engine.diorama.focus({ reset: true }),
    escape: () => model.escape(),
    menu: (event) => radial.press(event) && engine.world.release(event),
  });

  pages = leaf({
    box: $("caption"),
    next: $("leaf"),
    read: current,
    write: words.ahead,
    rests: ({ step }) => rests.rests(step),
    able: () => !face.on && !thing.held() && !radial.opened() && (space.frame() ? !sheet.dragging && !sheet.falls : !space.large && !space.low()),
    beside(way) {
      const place = near(way);
      return place && ready(place.lesson) ? place : null;
    },
    lands,
    claim() {
      if (versus.on) visit.part();
      labs.single();
      stack.event("step");
      goesOn();
    },
    turn: spot.go,
    diorama: () => (engine.loading || lost.on() ? null : engine.diorama),
    widest: spot.widest,
    homes,
    colours: coat,
    hud: figures.ahead,
    space,
    sheet: () => sheet,
    said: () => [engine.diorama.legend(), engine.diorama.totals().map(({ name }) => name)].map(String),
  });
  $("mode-lesson").onclick = () => spot.go({ lesson: current().lesson, index: 0 });
  $("mode-lab").onclick = () => spot.go({ lab: true, lesson: current().lesson });
  $("back").onclick = () => step(-1);
  $("next").onclick = () => step(1);
  press(window);
  again(document.querySelector(".dock"));
  $("replay").onclick = rerun;
  $("pause").onclick = () => {
    if (!face.on && seeker.ended()) return rerun();
    if (rests.toggle() && !face.on) taught.did("pause");
    renderControls();
  };
  follow(document);
  hotkeys({
    busy: stack.busy,
    escape() {
      circle.leave();
      return stack.escape();
    },
    browse: stack.browse,
    help: stack.help,
    face,
    lab: () => current().lab,
    step(delta) {
      if (delta > 0) goesOn();
      step(delta);
    },
    compare: engine.staged(() => versus.toggle(true)),
    pull: engine.staged(() => {
      if (!thing.able()) return;
      stand();
      thing.focus();
    }),
    slide: (key) => versus.slide(key),
    seek(way) {
      if (way > 0 && seeker.ended()) return;
      const t = seeker.step(way);
      if (t !== undefined) tell(t);
    },
    large: toggleLarge,
    leave() {
      if (versus.on) versus.toggle();
      else if (space.large) setLarge(false);
    },
  });
  watch();
  const newer = async (wanted) => (await kept.seek()) && wanted() && kept.take();
  const stray = (address, opening) => {
    if (kept.seeks(opening)) brings.ask(newer, (taken) => (taken ? kept.load(address) : stack.astray()));
    else stack.astray();
  };
  const arrive = (opening) => {
    const { hash } = location;
    const lost = !known(hash, lessons);
    if (spot.strays(opening)) history.replaceState(null, "", spot.home());
    const show = () => {
      render();
      if (lost) stray(hash, opening);
    };
    const lesson = spot.waits();
    if (lesson) return brings.ask(() => open(lesson), show);
    brings.drop();
    show();
  };
  window.addEventListener("hashchange", () => arrive(false));
  lost = standstill({
    prefs,
    reload: window.reload,
    loading: () => engine.loading,
    brings,
    sleeps: () => sleeper.on() && !stands(),
    hidden: covered,
    plain: () => face.plain,
    middle: space.middle,
    coarse: () => coarse.matches,
    changed(state) {
      if (state) stack.event("lost");
      else engine.world.renew();
      if (state === "over") {
        versus.end();
        if (inLab) labs.contrast();
      }
      if (face.on) meet();
      rest();
    },
  });
  sleeper.start();
  model.watch();
  returns = comeback({ engine, run: own, rests, spot, sheet: () => sheet, space, stack: () => stack, visit, versus: () => versus, prefs, tried: labs.tried, busy: () => Boolean(brings.state()) });
  returns.first();
  arrive(true);
  returns.text();
  $("boot").classList.add("gone");
  turn.check();
  return function enter([{ World }, { Diorama }, { glass }, { double }]) {
    pages.end(false);
    const loop = run.loop();
    const now = loop && run.now();
    const turn = engine.world.turned();
    engine.enter({ World, Diorama, glass }, HUES[current().lesson.id], thing.draw);
    const { world, diorama } = engine;
    const canvas = world.renderer.domElement;
    Object.assign(world, {
      swung() {
        visit.moved();
        taught.did("turn");
      },
      loosened(way) {
        if (way === "fit") visit.moved();
        fitter.show(sheet.dragging ? "" : way);
      },
      slept: () => radial.close(),
      urgent: () => rests.gripped() || sheet.dragging || radial.opened() || versus.held(),
    });
    shapes.aim();
    if (!world.refused) versus.enter(world, () => double(world, diorama, $("stage")));
    canvas.addEventListener("webglcontextlost", lost.lost);
    canvas.addEventListener("webglcontextrestored", lost.back);
    if (turn) world.turnTo(turn);
    coat.theme();
    engine.loading = false;
    if (world.refused) lost.end();
    story.begin(rests.held(), current().front);
    meet();
    renderScene(current(), true, null);
    ring.again();
    world.land();
    if (!story.open() && now) run.seek(now.t, now.opens);
    returns.scene();
    renderControls();
    rest();
    $("stage").classList.remove("early");
    engine.asked?.();
    compares();
  };
}

function settle() {
  const beside = [near(1), near(-1)].flatMap((place) => place?.lesson ?? []);
  for (const lesson of new Set([...beside, ...lessons])) open(lesson).then(warm, console.warn);
  model.load();
  kept.start();
  install.follow(kept.start);
}

function fail(error) {
  console.error(error);
  if ($("boot").classList.contains("gone")) lost.end();
  else $("boot").className = "boot stuck";
}

$("boot").classList.add("loaded");
await Promise.all(['500 16px "Geist"', '600 12px "Geist Mono"'].map((font) => document.fonts.load(font, "aż"))).catch(() => {});
try {
  await open(spot.first());
  const enter = start();
  const next = near(1)?.lesson;
  document.head.append($("engine").content);
  await new Promise((done) => setTimeout(done, APPEAR));
  if (next) open(next).catch(console.warn);
  const parts = await Promise.all([import("./world.js"), import("./diorama.js"), import("./glass.js"), import("./double.js")]);
  await returns.seen();
  enter(parts);
  settle();
} catch (error) {
  fail(error);
}
