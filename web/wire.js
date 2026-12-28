import * as THREE from "three";
import { Elbow } from "./elbow.js";
import { look } from "./kit.js";

const HEIGHT = 0.1;
const THICK = 0.027;
const PULSE = 3.5;
const COPPER = { copper: { value: new THREE.Color() }, solid: { value: 1 }, warmth: { value: 0 } };

const shader = {
  vertexShader: `
    varying float along;
    varying vec3 side;
    varying vec3 eye;
    void main() {
      vec4 spot = modelMatrix * vec4(position, 1.0);
      along = uv.x;
      side = mat3(modelMatrix) * normal;
      eye = cameraPosition - spot.xyz;
      gl_Position = projectionMatrix * viewMatrix * spot;
    }`,
  fragmentShader: `
    uniform float time;
    uniform float repeat;
    uniform float down;
    uniform float rest;
    uniform float fade;
    uniform float solid;
    uniform float warmth;
    uniform vec3 copper;
    uniform vec3 cut;
    varying float along;
    varying vec3 side;
    varying vec3 eye;
    void main() {
      if (down > 0.5) {
        if (fract(along * repeat * 3.2) < 0.5) discard;
        gl_FragColor = vec4(cut * 1.6, fade);
        return;
      }
      vec3 up = normalize(side);
      vec3 sun = normalize(vec3(-12.0, 24.0, 8.0));
      float shade = 0.76 + 0.3 * dot(up, sun);
      float gloss = 0.35 * pow(max(dot(up, normalize(sun + normalize(eye))), 0.0), 20.0);
      float phase = fract(along * repeat - time * 0.3);
      float pulse = smoothstep(0.0, 0.7, phase) * (1.0 - smoothstep(0.7, 1.0, phase)) * (1.0 - rest) * warmth;
      gl_FragColor = vec4(copper * (shade + gloss + pulse), solid * fade);
    }`,
};

export function setCopper(colour, solid, warmth) {
  COPPER.copper.value.setRGB(...colour);
  COPPER.solid.value = solid;
  COPPER.warmth.value = warmth;
}

export function makeWire(...way) {
  const curve = new Elbow();
  const leg = { curve, length: 0 };
  const uniforms = {
    ...COPPER,
    time: { value: 0 },
    repeat: { value: 1 },
    down: { value: 0 },
    rest: { value: 0 },
    fade: { value: 0 },
    cut: { value: new THREE.Color() },
  };
  const material = new THREE.ShaderMaterial({ ...shader, uniforms, transparent: true, toneMapped: false });
  const tube = () => new THREE.TubeGeometry(curve, 80, THICK, 10, false);
  const bend = (start, ...rest) => {
    const end = rest.pop();
    curve.v0.copy(start);
    curve.v2.copy(end);
    if (rest.length) curve.v1.copy(rest[0]);
    else curve.v1.lerpVectors(start, end, 0.5);
    for (const spot of [curve.v0, curve.v1, curve.v2]) spot.y = HEIGHT;
    curve.updateArcLengths();
    leg.length = curve.getLength();
    uniforms.repeat.value = Math.max(1, leg.length / PULSE);
  };
  bend(...way);
  const mesh = new THREE.Mesh(tube(), material);
  mesh.renderOrder = -1;
  return {
    mesh,
    leg,
    set(state) {
      uniforms.down.value = state === "down" ? 1 : 0;
      uniforms.rest.value = state === "rest" ? 1 : 0;
      uniforms.cut.value.set(look.cut);
    },
    span(...next) {
      const [start, end] = [next[0], next.at(-1)];
      if (curve.v0.x === start.x && curve.v0.z === start.z && curve.v2.x === end.x && curve.v2.z === end.z) return false;
      bend(...next);
      const { position, normal } = tube().attributes;
      mesh.geometry.attributes.position.set(position.array).needsUpdate = true;
      mesh.geometry.attributes.normal.set(normal.array).needsUpdate = true;
      mesh.geometry.computeBoundingSphere();
      return true;
    },
    fade(level) {
      uniforms.fade.value = level;
      mesh.visible = level > 0;
    },
    tick: (time) => (uniforms.time.value = time),
  };
}
