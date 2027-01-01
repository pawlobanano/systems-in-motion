import { Vector3 } from "three";
import { CSS2DRenderer } from "three/addons/renderers/CSS2DRenderer.js";
import { pane } from "./pane.js";
import { Twin } from "./twin.js";

export function double(world, lead, box) {
  const glass = pane(world);
  const layer = new CSS2DRenderer();
  const twin = new Twin(world, lead);
  layer.domElement.className = "labels rival";
  world.labels.domElement.after(layer.domElement);
  const spot = new Vector3();
  close();

  function place({ tag, group }, both) {
    const { left, width } = tag.root.getBoundingClientRect();
    if (both && width) return left + width / 2 - box.getBoundingClientRect().left;
    return ((spot.copy(group.position).project(world.camera).x + 1) / 2) * box.clientWidth;
  }

  function close() {
    twin.close();
    world.split.roots = null;
    world.layers = new Map([[world.labels, world.scene]]);
    for (const node of world.labels.domElement.children) node.classList.remove("away");
    layer.domElement.hidden = true;
    glass.hide();
  }

  return {
    twin,
    close,
    warm: glass.warm,
    show: glass.show,
    fit: () => layer.setSize(box.clientWidth, box.clientHeight),
    open(scene, lang) {
      twin.root.visible = true;
      twin.open(scene, lang);
      this.fit();
      layer.domElement.hidden = false;
      world.split.roots = [lead.root, twin.root];
      world.layers = new Map([[world.labels, lead.root], [layer, twin.root]]);
    },
    cut(x) {
      world.split.cut = x / box.clientWidth;
      const tags = [[lead, twin], [twin, lead]].flatMap(([own, other]) => [...own.models].map(([id, { model }]) => ({ root: model.tag.root, right: own === twin, at: place(model, other.models.has(id)) })));
      for (const { root, right, at } of tags) root.classList.toggle("away", right !== at > x);
    },
  };
}
