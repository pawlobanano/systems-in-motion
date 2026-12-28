import { EffectComposer } from "three/addons/postprocessing/EffectComposer.js";

export const samples = (coarse, ratio) => (coarse ? 0 : ratio > 1.5 ? 2 : 4);

export class Smooth extends EffectComposer {
  constructor(renderer, target, coarse) {
    super(renderer, target);
    this.coarse = coarse;
    this.renderTarget2.samples = samples(coarse(), renderer.getPixelRatio());
  }

  setPixelRatio(ratio) {
    this.renderTarget2.samples = samples(this.coarse(), ratio);
    super.setPixelRatio(ratio);
  }

  render(dt) {
    if (this.readBuffer !== this.renderTarget2) this.swapBuffers();
    super.render(dt);
  }
}
