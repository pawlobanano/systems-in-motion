import * as THREE from "three";

const LENS = 23;
const EDGE = 4;
const MARGIN = 14;
const WIDE = 2 * (LENS + MARGIN);
const PLAIN = matchMedia("(prefers-reduced-transparency: reduce), (forced-colors: active)");
const LOOKS = {
  dark: { shade: [0, 0, 0.02, 0.5], rim: [1, 1, 1, 0.85], milk: [0.75, 0.77, 0.81, 0.1] },
  light: { shade: [0.09, 0.1, 0.12, 0.3], rim: [1, 1, 1, 1], milk: [1, 1, 1, 0.34] },
};

const INKS = { left: "--word", right: "--rival", solid: "--page", ink: "--text" };

const vertex = `
  varying vec2 at;
  void main() {
    at = uv;
    gl_Position = vec4(position.xy, 0.0, 1.0);
  }`;

const fragment = `
  uniform sampler2D scene;
  uniform vec2 size;
  uniform vec2 lens;
  uniform float press;
  uniform bool hangs;
  uniform float foot;
  uniform float life;
  uniform vec3 left;
  uniform vec3 right;
  uniform vec4 shade;
  uniform vec4 rim;
  uniform vec4 milk;
  uniform bool plain;
  uniform vec3 solid;
  uniform vec3 ink;
  varying vec2 at;

  float far(vec2 p) {
    vec2 reach = p - vec2(lens.x, hangs ? max(p.y, lens.y) : clamp(p.y, foot, lens.y));
    float bar = length(reach) - ${EDGE.toFixed(1)};
    float disc = length(p - lens) - ${LENS.toFixed(1)} * (1.0 + 0.09 * press);
    float k = 12.0;
    float h = clamp(0.5 + 0.5 * (bar - disc) / k, 0.0, 1.0);
    return mix(bar, disc, h) - k * h * (1.0 - h);
  }

  void main() {
    vec2 p = at * size;
    float d = far(p);
    vec2 normal = normalize(vec2(far(p + vec2(0.5, 0.0)) - far(p - vec2(0.5, 0.0)), far(p + vec2(0.0, 0.5)) - far(p - vec2(0.0, 0.5))) + 1e-5);
    float inside = smoothstep(0.6, -0.6, d);
    float round = 1.0 - smoothstep(-9.0, 0.0, d);
    float deep = smoothstep(10.0, -4.0, length(p - lens) - ${LENS.toFixed(1)});
    float bend = (1.0 - round) * (1.0 - round) * mix(3.0, 8.0, deep);
    vec2 seen = p - normal * bend + (lens - p) * 0.16 * round * deep;
    vec3 around = texture2D(scene, at).rgb;
    vec3 glass = vec3(texture2D(scene, (seen - normal * 0.7) / size).r, texture2D(scene, seen / size).g, texture2D(scene, (seen + normal * 0.7) / size).b);
    float side = smoothstep(-5.0, 5.0, p.x - lens.x);
    vec3 tint = mix(left, right, side);
    glass = mix(glass, milk.rgb, milk.a);
    glass = mix(glass, tint, 0.1 + 0.42 * (1.0 - round) * (1.0 - round));
    float light = 0.35 + 0.65 * max(0.0, dot(normal, normalize(vec2(-0.6, 0.8))));
    float back = 0.5 * max(0.0, dot(normal, normalize(vec2(0.6, -0.8))));
    float line = smoothstep(1.3, 0.2, abs(d + 0.9));
    glass = mix(glass, mix(rim.rgb, tint, 0.35), line * rim.a * (light + back));
    if (plain) glass = mix(solid, ink, smoothstep(-2.6, -1.8, d));
    float drop = shade.a * exp(-max(0.0, far(p + vec2(0.0, 2.5))) / 4.5);
    vec3 outside = mix(around, shade.rgb, drop * 0.75);
    gl_FragColor = vec4(mix(around, mix(outside, glass, inside), life), 1.0);
  }`;

export function pane(world) {
  const { renderer } = world;
  const uniforms = {
    scene: { value: null },
    size: { value: new THREE.Vector2() },
    lens: { value: new THREE.Vector2() },
    press: { value: 0 },
    hangs: { value: true },
    foot: { value: 0 },
    life: { value: 0 },
    plain: { value: false },
    ...Object.fromEntries(Object.keys(INKS).map((name) => [name, { value: new THREE.Color() }])),
    ...Object.fromEntries(Object.keys(LOOKS.dark).map((name) => [name, { value: null }])),
  };
  const quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), new THREE.ShaderMaterial({ uniforms, vertexShader: vertex, fragmentShader: fragment, blending: THREE.NoBlending, depthTest: false, depthWrite: false }));
  quad.frustumCulled = false;
  const camera = new THREE.Camera();
  const viewport = new THREE.Vector4();
  let behind = null;
  let tone = null;
  let spot = null;

  function dress() {
    if (tone === world.ground.tone) return;
    tone = world.ground.tone;
    const style = getComputedStyle(document.documentElement);
    for (const [name, value] of Object.entries(LOOKS[world.theme])) uniforms[name].value = value;
    for (const [name, key] of Object.entries(INKS)) uniforms[name].value.setStyle(style.getPropertyValue(key).trim(), THREE.LinearSRGBColorSpace);
  }

  function fit(wide, tall) {
    if (behind?.image.width === wide && behind.image.height === tall) return;
    behind?.dispose();
    behind = Object.assign(new THREE.FramebufferTexture(wide, tall), { magFilter: THREE.LinearFilter, minFilter: THREE.LinearFilter });
    uniforms.scene.value = behind;
  }

  function draw() {
    const ratio = renderer.getPixelRatio();
    const { width, height } = renderer.domElement;
    const { scale } = spot;
    const wide = Math.round(WIDE * scale * ratio);
    const left = Math.min(width - wide, Math.max(0, Math.round((spot.x - (WIDE * scale) / 2) * ratio)));
    dress();
    fit(wide, height);
    uniforms.size.value.set(wide / ratio, height / ratio).divideScalar(scale);
    uniforms.lens.value.set(spot.x - left / ratio, height / ratio - spot.y).divideScalar(scale);
    uniforms.hangs.value = spot.hangs;
    uniforms.foot.value = spot.foot && spot.foot / scale + EDGE;
    uniforms.press.value = spot.press;
    uniforms.plain.value = PLAIN.matches;
    uniforms.life.value = spot.life;
    renderer.copyFramebufferToTexture(behind, { x: left, y: 0 });
    const { autoClear } = renderer;
    renderer.autoClear = false;
    renderer.getViewport(viewport);
    renderer.setViewport(left / ratio, 0, wide / ratio, height / ratio);
    renderer.render(quad, camera);
    renderer.setViewport(viewport);
    renderer.autoClear = autoClear;
  }

  return {
    warm: () => renderer.compileAsync(quad, camera),
    show(next) {
      spot = next;
      world.after.add(draw);
    },
    hide: () => world.after.delete(draw),
  };
}
