import { Vector2 } from "three";
import { ShaderPass } from "three/addons/postprocessing/ShaderPass.js";
import { CopyShader } from "three/addons/shaders/CopyShader.js";

export function tiltShiftPass() {
  return new ShaderPass({
    uniforms: {
      tDiffuse: { value: null },
      delta: { value: new Vector2() },
      focus: { value: 0.52 },
      range: { value: 0.24 },
    },
    vertexShader: CopyShader.vertexShader,
    fragmentShader: `
      uniform sampler2D tDiffuse;
      uniform vec2 delta;
      uniform float focus;
      uniform float range;
      varying vec2 vUv;
      void main() {
        float blur = smoothstep(range * 0.35, range * 1.8, abs(vUv.y - focus));
        vec4 sum = vec4(0.0);
        float total = 0.0;
        for (int i = -4; i <= 4; i++) {
          float weight = 1.0 - abs(float(i)) / 5.0;
          sum += texture2D(tDiffuse, vUv + delta * float(i) * blur) * weight;
          total += weight;
        }
        gl_FragColor = sum / total;
      }`,
  });
}
