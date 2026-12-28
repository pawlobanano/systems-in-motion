import * as THREE from "three";
import { TOP, paint, repaint } from "./desk-kit.js";
import { keep, theme } from "./kit.js";
import { once } from "./once.js";
import { box, join } from "./shape.js";

const RAISED = (55 * Math.PI) / 180;
const [HINGE, JAW] = [-1.4, 0.9];
const BED = TOP + 0.14;
const AXIS = 1.04;

function cut(points, deep, soft = 0.02) {
  const shape = new THREE.Shape(points.map((point) => new THREE.Vector2(...point)));
  return new THREE.ExtrudeGeometry(shape, { depth: deep - 2 * soft, bevelSize: soft, bevelThickness: soft, bevelOffset: -soft, bevelSegments: 2 }).translate(0, 0, soft - deep / 2);
}

const rod = (r, long, [x, y]) => new THREE.CylinderGeometry(r, r, long, 28).rotateX(Math.PI / 2).translate(x, y, 0);
const stud = (r, h, [x, y, z]) => new THREE.CylinderGeometry(r * 0.86, r, h, 24).translate(x, y + h / 2, z);
const turned = (points) => new THREE.LatheGeometry(points.map(([x, r]) => new THREE.Vector2(r, x)), 36).rotateZ(-Math.PI / 2);

function clip(x, out, open) {
  const leaf = [[0.1, 0], [0.17, 0], [0.17, 0.25], [0.17 + open, 0.38], [0.11 + open, 0.38], [0.1, 0.26]];
  return [
    box(0.42, 0.06, 0.5, [x, BED + 0.03, 0], 0.02),
    box(0.4, 0.05, 0.3, [x + out * 0.26, BED + 0.025, 0], 0.02),
    ...[-1, 1].map((side) => cut(leaf.map(([z, y]) => [z * side, y]), 0.36).rotateY(-Math.PI / 2).translate(x, BED + 0.02, 0)),
  ];
}

const PARTS = once(() => ({
  bed: box(3.3, 0.14, 1.2, [-0.2, TOP + 0.07, 0], 0.05),
  clips: join(...clip(HINGE, -1, 0), ...clip(JAW, 1, 0.09)),
  lead: join(box(0.1, 0.03, 0.34, [JAW, BED + 0.015, -0.4], 0.01), box(0.1, 0.03, 1.04, [JAW, TOP + 0.02, -1.1], 0.01)),
  slot: box(0.32, 0.26, 0.015, [JAW, BED + 0.17, -0.095]),
  studs: join(...[-1.7, 1.3].flatMap((x) => [-0.44, 0.44].map((z) => stud(0.075, 0.04, [x, BED, z]))), stud(0.1, 0.07, [-1.73, BED + 0.05, 0]), stud(0.1, 0.07, [1.23, BED + 0.05, 0])),
  blade: join(rod(0.19, 0.17, [0, 0]), cut([[0, -0.19], [2.12, -0.17], [2.12, 0.19], [0, 0.19]], 0.17, 0.035)),
  tip: cut([[2.09, -0.17], [2.4, -0.17], [2.5, -0.1], [2.5, 0.19], [2.09, 0.19]], 0.18, 0.035),
  pin: rod(0.085, 0.44, [0, 0]),
  ferrule: turned([[2.48, 0], [2.48, 0.13], [2.5, 0.145], [2.56, 0.145], [2.58, 0.13], [2.58, 0]]),
  grip: turned([[2.57, 0], [2.57, 0.105], [2.66, 0.125], [2.8, 0.158], [2.92, 0.165], [3.02, 0.15], [3.08, 0.105], [3.105, 0.045], [3.108, 0]]),
  touch: box(2.9, 0.84, 0.6, [1.65, 0, 0]),
}));
const bed = paint("slot", { roughness: 0.55 });
const copper = paint("copper", { roughness: 0.42, metalness: 0.3 });
const [edge, grip] = ["edge", "grip"].map((key) => paint(key, { roughness: 0.4 }));

const unseen = keep(new THREE.MeshBasicMaterial({ visible: false }));

export function form(model) {
  const steel = new THREE.MeshStandardMaterial({ roughness: 0.68, metalness: 0.15 });
  model.add(PARTS().bed, bed);
  model.add(PARTS().clips, copper);
  model.add(PARTS().lead, copper);
  model.add(PARTS().slot, bed);
  model.add(PARTS().studs, edge);
  const hinge = new THREE.Group();
  hinge.position.set(HINGE, AXIS, 0);
  model.shell.add(hinge);
  model.add(PARTS().blade, steel, hinge);
  model.add(PARTS().tip, copper, hinge);
  model.add(PARTS().pin, edge, hinge);
  model.add(PARTS().ferrule, edge, hinge);
  model.add(PARTS().grip, grip, hinge);
  model.add(PARTS().touch, unseen, hinge);
  return {
    move: (lift) => (hinge.rotation.z = RAISED * lift),
    paint({ trial }) {
      steel.key = trial ? "trial" : "steel";
      bed.key = theme === "light" ? "grip" : "slot";
      repaint(bed, copper, steel, edge, grip);
      if (theme === "dark") steel.color.multiplyScalar(0.86);
    },
  };
}
