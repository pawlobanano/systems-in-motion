import { HalfFloatType, ShaderMaterial, WebGLRenderTarget } from "three";
import { FullScreenQuad, Pass } from "three/addons/postprocessing/Pass.js";
import { CopyShader } from "three/addons/shaders/CopyShader.js";

const quad = (uniforms, fragmentShader) => new FullScreenQuad(new ShaderMaterial({ uniforms, vertexShader: CopyShader.vertexShader, fragmentShader, depthTest: false, depthWrite: false }));

export class Afterglow extends Pass {
  constructor() {
    super();
    this.needsSwap = false;
    this.enabled = false;
    this.blank = true;
    this.targets = [0, 1].map(() => new WebGLRenderTarget(1, 1, { type: HalfFloatType, depthBuffer: false }));
    this.uniforms = { shown: { value: null }, next: { value: null }, most: { value: 1 } };
    this.blend = quad(
      this.uniforms,
      `
      uniform sampler2D shown;
      uniform sampler2D next;
      uniform float most;
      varying vec2 vUv;
      void main() {
        vec3 from = texture2D(shown, vUv).rgb;
        vec3 gap = sRGBTransferEOTF(texture2D(next, vUv)).rgb - from;
        vec3 far = abs(gap);
        gl_FragColor = vec4(from + gap * min(1.0, most / max(max(far.r, max(far.g, far.b)), 1e-5)), 1.0);
      }`,
    );
    this.show = quad(
      { shown: this.uniforms.shown },
      `
      uniform sampler2D shown;
      varying vec2 vUv;
      void main() {
        gl_FragColor = sRGBTransferOETF(texture2D(shown, vUv));
      }`,
    );
  }

  limit(most) {
    this.blank ||= !this.enabled;
    this.enabled = most < 1;
    this.uniforms.most.value = most;
  }

  setSize(width, height) {
    for (const target of this.targets) target.setSize(width, height);
    this.blank = true;
  }

  render(renderer, write, read) {
    const { uniforms, targets } = this;
    if (this.blank) uniforms.most.value = 1;
    this.blank = false;
    uniforms.shown.value = targets[0].texture;
    uniforms.next.value = read.texture;
    renderer.setRenderTarget(targets[1]);
    this.blend.render(renderer);
    targets.reverse();
    uniforms.shown.value = targets[0].texture;
    renderer.setRenderTarget(null);
    this.show.render(renderer);
  }
}
