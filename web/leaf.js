import { $ } from "./dom.js";
import { pager } from "./pager.js";

const PARTS = [["legend", "brief"], ["hud"]];

export function leaf({ box, next, read, write, rests, able, beside, lands, claim, turn, diorama, widest, homes, colours, hud, space, sheet, said }) {
  const root = document.documentElement;
  let leans = [0, 0];
  let opening = 0;
  let after = null;

  function lean(size, height) {
    if (space.frame()) sheet().lean(size, height);
    else for (const node of [box, next]) node.style.height = `${size}px`;
  }

  function stage(here) {
    const { height: stands, size } = sheet();
    const height = lands(here.lab);
    const [from, to] = (leans = [...(space.frame() ? [size, sheet().ahead(next, height)] : [box.offsetHeight, next.offsetHeight]), height]);
    const scene = !space.hidden() && diorama();
    if (!scene) return;
    const before = said();
    scene.open(here.step.scene, {
      paused: rests(here),
      frame() {
        lean(to, height);
        colours.scene(here.lesson);
        hud(here);
        said().forEach((words, i) => PARTS[i].forEach((id) => $(id).classList.toggle("turns", words !== before[i])));
        scene.widest = widest(here);
        scene.focus({ duration: 1, reset: homes(here) });
      },
    });
    lean(from, stands);
    hud(read());
  }

  return pager({
    box,
    next,
    able,
    beside,
    claim,
    turn,
    open(place, nods) {
      const here = write(place, next);
      after = place.lesson;
      next.dataset.lesson = after.id;
      next.style.maxHeight = space.frame() ? "" : `${document.querySelector(".left").clientHeight - $("model").offsetHeight - 10}px`;
      if (nods || !here) return;
      cancelAnimationFrame(opening);
      opening = requestAnimationFrame(() => stage(here));
    },
    share(part) {
      const [from, to, height] = leans;
      if (Math.abs(to - from) >= 1) lean(from + (to - from) * part, part < 0.5 ? sheet().height : height);
      diorama()?.passage?.set(part);
      root.style.setProperty("--part", part);
      colours.page(part < 0.5 ? read().lesson : after);
    },
    shut(done) {
      cancelAnimationFrame(opening);
      if (!done) colours.page(read().lesson);
      const scene = diorama();
      if (scene?.passage) scene.close(done);
      if (!done && leans[0]) sheet().stand(leans[0]);
      if (!space.frame()) for (const node of [box, next]) node.style.height = "";
      leans = [0, 0];
      root.style.removeProperty("--part");
      for (const id of PARTS.flat()) {
        const { classList } = $(id);
        classList.toggle("came", done && classList.contains("turns"));
        classList.remove("turns");
      }
    },
  });
}
