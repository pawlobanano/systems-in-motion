import * as THREE from "three";
import { FullScreenQuad } from "three/addons/postprocessing/Pass.js";
import { UnrealBloomPass } from "three/addons/postprocessing/UnrealBloomPass.js";

export class Bloom extends UnrealBloomPass {
  constructor(size, strength, radius) {
    super(size, strength, radius);
    this.shielded = [];
    this.quad = new FullScreenQuad(this.blendMaterial);
    this.blendMaterial.stencilWrite = true;
    this.blendMaterial.stencilFunc = THREE.EqualStencilFunc;
  }

  shield(mesh) {
    this.shielded.push(mesh);
    mesh.material.stencilWrite = true;
    mesh.material.stencilRef = this.shielded.length;
    mesh.material.stencilZPass = THREE.ReplaceStencilOp;
  }

  render(renderer, write, read, delta, mask) {
    super.render(renderer, write, read, delta, mask);
    const { autoClear } = renderer;
    renderer.autoClear = false;
    renderer.setRenderTarget(read);
    for (let i = 0; i < this.shielded.length; i++) {
      const { material, parent } = this.shielded[i];
      if (!parent || material.opacity === 1) continue;
      this.blendMaterial.stencilRef = material.stencilRef;
      this.copyUniforms.opacity.value = 1 - material.opacity;
      this.quad.render(renderer);
    }
    this.blendMaterial.stencilRef = 0;
    this.copyUniforms.opacity.value = 1;
    renderer.autoClear = autoClear;
  }
}
