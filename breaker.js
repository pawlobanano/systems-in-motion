import * as THREE from "three";
import { form } from "./breaker-knife.js";
import { SLOPE, TOP, front, hang, plate } from "./desk-kit.js";
import { element } from "./dom.js";
import { wear } from "./faces.js";
import { finish, outline } from "./kit.js";
import { once } from "./once.js";
import { base } from "./outbox-models.js";
import { box, card, join } from "./shape.js";

const CELLS = [-1.44, -0.78, -0.12, 0.54];
const FACE = once(() => card(3.56, 0.94, 0.08, 0.1));
const room = () =>
  join(
    join(box(2.86, 0.26, 0.62, [1.3, 0, 0], 0.05), box(0.3, 0.32, 0.66, [2.66, 0, 0], 0.06)).rotateZ((55 * Math.PI) / 180).translate(-1.6, TOP + 0.46, 0),
    box(3.08, 0.32, 0.92, [-0.27, TOP + 0.16, 0], 0.07),
    box(3.02, 0.42, 0.86, [-0.27, TOP + 0.5, 0], 0.03),
    box(2.26, 0.12, 1.7, [-0.3, TOP + 0.04, -0.25], 0.04),
    FACE().clone().rotateX(-SLOPE).translate(0, ...front(TOP / 2, 0.06)),
  );
const reach = once(() => outline(new THREE.Group().add(new THREE.Mesh(room()))));

export function makeBreaker(entity) {
  const state = element("span", { className: "state" });
  const [y, z] = front(TOP / 2, 0.14);
  const model = base(entity, {
    facts: [state],
    name: [0, 0, 0],
    ports: [[0.9, 0, 0]],
    spots: {
      "left post": [-1.6, TOP + 0.6, 0],
      "right post": [1, TOP + 0.6, 0],
      ...Object.fromEntries(CELLS.map((x, i) => [`cell ${i}`, [x, y, z]])),
    },
  });
  const contact = form(model);
  const face = model.add(FACE(), plate(0.26));
  face.position.set(0, ...front(TOP / 2, 0.06));
  face.rotation.x = -SLOPE;
  let facts = { row: [], shift: 0, flash: 0, clock: null, trial: false, sign: null };
  contact.move(1);
  Object.assign(model, { rung: 1.55, floor: TOP + 0.02 });
  model.read = ({ lift, says, ...next }) => {
    if (state.textContent !== says) state.textContent = says;
    facts = next;
    contact.move(lift);
    model.paint();
  };
  model.paint = () => {
    contact.paint(facts);
    wear(face.material, "results", facts);
  };
  hang(model, { front: [[0, -3.2, 0, 2.1], [0, -2.3, 1.3, -1.75]], side: { alone: [0, 2.2, 0, 1.2], rungs: [[0.75, 0.9, 0, 3.6], [0.35, -1.7, 2.3, -3.2]] } });
  return Object.assign(finish(model, ["plinth", 5, 4]), { outline: reach() });
}
