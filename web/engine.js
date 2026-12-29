import { $ } from "./dom.js";
import { shade } from "./understudy.js";

export function build({ world, diorama, prefs, space }) {
  const ticks = [];
  let framed = false;
  let mirror = null;

  const seen = (areas) => {
    framed = areas.length > 0;
    return areas;
  };

  const own = {
    world,
    diorama,
    loading: true,
    asked: null,
    lens: shade(() => mirror),
    framed: () => framed,
    moved: () => (framed = false),
    staged: (act) => () => (own.loading ? (own.asked = act) : act()),
    settle() {
      const { world, diorama } = own;
      diorama.land();
      world.land();
      world.scene.updateMatrixWorld();
      world.camera.updateMatrixWorld();
    },
    tick(act) {
      ticks.push(act);
      own.world.tickers.add(act);
    },
    enter({ World, Diorama, glass }, hue, draw) {
      const { slow, speed } = own.diorama;
      own.world.leave();
      const world = new World($("stage"), hue, prefs.simple);
      own.world = world;
      world.areas = () => seen(space.areas());
      world.brim = () => space.brim();
      world.scrolls(space.low());
      world.after.add(draw);
      for (const act of ticks) world.tickers.add(act);
      const diorama = new Diorama(world);
      own.diorama = diorama;
      world.time = () => (diorama.traffic.seek ? diorama.now().t : 0);
      const trial = (steady) => {
        const whole = Boolean(space.frame());
        return { areas: seen(whole && steady ? space.tight() : space.areas()), whole };
      };
      Object.assign(diorama, { view: prefs.view, names: prefs.named(), slow, speed, trial, paused: $("caption").classList.contains("still") });
      mirror = glass(world);
    },
  };
  return own;
}
