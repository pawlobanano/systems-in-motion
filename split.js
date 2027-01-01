import { RenderPass } from "three/addons/postprocessing/RenderPass.js";
import { shares } from "./pair.js";

export class Split extends RenderPass {
  constructor(scene, camera) {
    super(scene, camera);
    this.roots = null;
    this.cut = 1;
  }

  render(renderer, write, read, delta, mask) {
    if (!this.roots) return super.render(renderer, write, read, delta, mask);
    read.scissorTest = true;
    shares(this.cut, read.width).forEach(([left, wide], i) => {
      if (!wide) return;
      this.roots.forEach((root, j) => (root.visible = i === j));
      read.scissor.set(left, 0, wide, read.height);
      super.render(renderer, write, read, delta, mask);
    });
    read.scissorTest = false;
    for (const root of this.roots) root.visible = true;
  }
}
