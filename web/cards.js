import { buzz } from "./buzz.js";
import { $ } from "./dom.js";
import { entity } from "./facts.js";
import { handles } from "./handles.js";
import { hover } from "./hover.js";
import { GLYPHS } from "./icons.js";
import { about } from "./live.js";
import { pin } from "./pin.js";
import { MODEL } from "./traffic.js";
import { say } from "./voice.js";
import { NUMBERS } from "./words.js";

export function cards({ engine, prefs, versus, ring, space, face, sheet, stack, taught, choose, touched }) {
  let facing = engine.diorama;
  let seat = facing;
  let stood = false;
  const touching = (event) => event.pointerType !== "mouse" && Boolean(space.frame());
  const shape = (id, from = facing) => versus.signed(entity(from.inspect(id), prefs.ui, { model: MODEL, glyphs: GLYPHS, number: NUMBERS[prefs.lang], tie: prefs.tie }), from);

  function pick(event) {
    facing = versus.front(event.clientX);
    return engine.world.pick(event, facing.pickables);
  }

  function use(id, i, event) {
    const moves = shape(id)?.moves ?? [];
    const move = moves[i] ?? moves[0];
    if (!move) return false;
    if (move.act) {
      const done = engine.diorama[move.act](id);
      const { name, rows } = shape(id);
      if (done) say(`${name}: ${rows[0][1]}`);
      if (done) touched();
      if (done && move.tool === "break") buzz("break", event);
      return done;
    }
    choose(move.set);
    return false;
  }

  function detail(id) {
    const facts = shape(id, seat);
    if (!facts) return null;
    const actions = facts.moves.map(({ label, icon }, i) => ({ label, icon, run: (event) => use(id, i, event) }));
    return { ...facts, actions, close: prefs.ui.card.close };
  }

  function open(id, at, key, from = facing) {
    if (!stack().open("card")) return;
    seat = from;
    taught.did("look");
    pinned.open(id, space.under(), at, key);
    if (!pinned.fits()) sheet().set("peek");
  }

  const hovered = hover(
    $("stage"),
    (event) => (touching(event) || face.on || stack().refused("hover") ? null : pick(event)),
    (id) => {
      taught.did("look");
      return about(shape(id));
    },
  );
  const pinned = pin(
    detail,
    (id) => ring("pin", id),
    (id) => seat.reach(id),
  );

  return {
    hovered,
    open,
    pinned,
    touching,
    aim: () => (facing = seat = engine.diorama),
    at: (event) => (face.on ? null : (pick(event) ?? facing.labelAt(event.clientX, event.clientY))),
    clear() {
      hovered.clear();
      pinned.clear();
    },
    press(event) {
      const id = pick(event);
      if (!shape(id)?.moves.length) return;
      use(id, event.shiftKey ? 1 : 0, event);
      hovered.hush(id);
    },
    reach() {
      for (const each of versus.sides()) handles(each.shapes(), (id, key) => open(id, null, key, each));
    },
    refresh() {
      const still = engine.world.still();
      if (!still || !stood) hovered.aim();
      stood = still;
      hovered.refresh();
      pinned.refresh();
      pinned.settle(still && space.under());
    },
  };
}
