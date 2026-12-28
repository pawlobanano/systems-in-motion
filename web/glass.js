import * as THREE from "three";
import { backdrop } from "./backdrop.js";
import { element } from "./dom.js";
import { OUTER, SEAM, angleOf, extent } from "./aim.js";
import { crop } from "./crop.js";
import { COUNT, plates } from "./plates.js";
import { fragment, vertex } from "./optics.js";

const MARGIN = 32;
const NECK = OUTER + SEAM / 2;
const LOOKS = {
  dark: { cap: 0.13, bright: 0, sky: [0.62, 0.65, 0.71], line: [0.95, 0.55, 0.06], shade: [0, 0, 0.02, 0.42], caustic: [0.6, 0.63, 0.7, 0.4], outline: [0.52, 0.55, 0.62, 0.1], milk: [0.05, 0.053, 0.062] },
  light: { cap: 2.4, bright: 1, sky: [0.56, 0.57, 0.6], line: [1, 0.9, 0.35], shade: [0.09, 0.1, 0.12, 0.24], caustic: [1, 1, 1, 0.72], outline: [0.27, 0.29, 0.33, 0.42], milk: [0.95, 0.955, 0.965] },
};
const FROST = matchMedia("(prefers-reduced-transparency: reduce)");
const CONTRAST = matchMedia("(prefers-contrast: more)");

function sampled(texture) {
  return Object.assign(texture, { minFilter: THREE.LinearMipmapLinearFilter, magFilter: THREE.LinearFilter });
}

export function glass(world) {
  const { renderer } = world;
  const gl = renderer.getContext();
  const vectors = (make) => ({ value: Array.from({ length: COUNT }, make) });
  const uniforms = {
    scene: { value: null },
    panels: { value: null },
    restore: { value: false },
    covered: { value: false },
    frame: { value: new THREE.Vector4() },
    view: { value: new THREE.Vector4() },
    unit: { value: 1 },
    wedge: { value: new THREE.Vector2() },
    ray: vectors(() => new THREE.Vector3()),
    band: vectors(() => new THREE.Vector4()),
    mood: vectors(() => new THREE.Vector4()),
    whole: { value: new THREE.Vector4() },
    neck: { value: new THREE.Vector3() },
    pointer: { value: new THREE.Vector3() },
    press: { value: new THREE.Vector4() },
    glow: { value: 0 },
    melt: { value: 0 },
    frost: { value: new THREE.Vector2() },
    fill: { value: new THREE.Color() },
    text: { value: new THREE.Color() },
    ...Object.fromEntries(Object.keys(LOOKS.dark).map((name) => [name, { value: 0 }])),
  };
  const material = new THREE.ShaderMaterial({ uniforms, vertexShader: vertex, fragmentShader: fragment, defines: { COUNT }, blending: THREE.NoBlending, depthTest: false, depthWrite: false });
  const quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), material);
  quad.frustumCulled = false;
  const camera = new THREE.Camera();
  const viewport = new THREE.Vector4();
  let tone = null;
  const warm = () => renderer.compileAsync(quad, camera);
  warm();
  renderer.domElement.addEventListener("webglcontextrestored", warm);

  function dress() {
    if (tone === world.ground.tone) return;
    tone = world.ground.move ? null : world.ground.tone;
    const style = getComputedStyle(document.documentElement);
    for (const [name, value] of Object.entries(LOOKS[world.theme])) uniforms[name].value = value;
    for (const name of ["fill", "text"]) uniforms[name].value.set(style.getPropertyValue(`--${name}`).trim());
  }

  function pass(restore, [left, bottom], [width, height]) {
    const ratio = renderer.getPixelRatio();
    uniforms.restore.value = restore;
    renderer.setViewport(left / ratio, bottom / ratio, width / ratio, height / ratio);
    renderer.render(quad, camera);
  }

  function pane() {
    const canvas = element("canvas", { className: "wheel-glass" });
    const ctx = canvas.getContext("2d");
    const sheet = document.createElement("canvas");
    let behind = null;
    let panels = null;
    let spot = null;
    let place = null;
    let state = null;
    let tick = null;

    function draw() {
      if (renderer.domElement.width !== spot.wide || renderer.domElement.height !== spot.tall || world.theme !== spot.theme) settle();
      const { corner, seen, size } = spot;
      const { n, deep, scale } = place;
      const { pieces, pointer, press, shift } = state;
      const ray = angleOf(deep, n);
      dress();
      plates(state, n, deep).forEach(({ angle, inner, outer, gap, round }, i) => {
        uniforms.ray.value[i].set(Math.cos(angle), Math.sin(angle), pieces[i].life);
        uniforms.band.value[i].set(inner, outer, gap, round);
        uniforms.mood.value[i].set(pieces[i].size, pieces[i].lift, pieces[i].light, pieces[i].tint);
      });
      if (deep >= 0) uniforms.mood.value[n].lerp(uniforms.mood.value[deep], 1 - state.reach ** 2);
      for (let i = n + (deep < 0 ? 1 : 2); i < COUNT; i++) uniforms.band.value[i].set(-1, -1e3, 0, 0);
      for (const name of ["frame", "view"]) {
        const [left, top, width, height] = spot[name];
        uniforms[name].value.set(left - shift.x, top - shift.y, width, height);
      }
      uniforms.unit.value = spot.density * scale;
      uniforms.wedge.value.set(Math.cos(Math.PI / n), Math.sin(Math.PI / n));
      uniforms.whole.value.set(state.lens, state.blur, state.edge, state.milk);
      uniforms.neck.value.set(NECK * Math.cos(ray), NECK * Math.sin(ray), state.neck);
      uniforms.pointer.value.set(pointer.x - shift.x, pointer.y - shift.y, pointer.shine);
      uniforms.press.value.set(pointer.x - shift.x, pointer.y - shift.y, press.radius, press.melt);
      uniforms.glow.value = press.glow;
      uniforms.melt.value = state.melt;
      uniforms.frost.value.set(CONTRAST.matches ? 1 : FROST.matches ? 0.9 : 0, Number(CONTRAST.matches));
      uniforms.scene.value = behind;
      uniforms.panels.value = panels;
      uniforms.covered.value = spot.covered;
      renderer.copyFramebufferToTexture(behind, { x: corner[0], y: corner[1] });
      renderer.state.bindTexture(gl.TEXTURE_2D, renderer.properties.get(behind).__webglTexture);
      gl.generateMipmap(gl.TEXTURE_2D);
      renderer.state.unbindTexture();
      const { autoClear } = renderer;
      renderer.autoClear = false;
      renderer.getViewport(viewport);
      pass(false, corner, size);
      ctx.globalCompositeOperation = "copy";
      ctx.drawImage(renderer.domElement, corner[0], spot.tall - corner[1] - size[1], ...size, 0, 0, ...size);
      pass(true, corner, seen);
      renderer.setViewport(viewport);
      renderer.autoClear = autoClear;
    }

    function free() {
      behind?.dispose();
      panels?.dispose();
    }

    function settle() {
      const { x, y, scale, n, deep } = place;
      const { domElement } = renderer;
      const reach = extent(n, deep);
      const [left, top] = [-reach.left - MARGIN, -reach.top - MARGIN];
      const [width, height] = [reach.right + MARGIN - left, reach.bottom + MARGIN - top];
      const area = { left: x + left * scale, top: y + top * scale, right: x + (left + width) * scale, bottom: y + (top + height) * scale };
      const box = domElement.getBoundingClientRect();
      spot = { ...crop(area, box, [domElement.width, domElement.height]), wide: domElement.width, tall: domElement.height, theme: world.theme };
      const { size, view, seen } = spot;
      spot.view = [(view.left - x) / scale, (view.top - y) / scale, view.width / scale, view.height / scale];
      spot.frame = [left, top, width, height];
      [canvas.width, canvas.height] = size;
      canvas.style.cssText = `left: calc(50% + ${left * scale}px); top: calc(50% + ${top * scale}px); width: ${width * scale}px; height: ${height * scale}px`;
      free();
      spot.covered = backdrop(sheet, area, box, domElement.width / box.width);
      behind = sampled(new THREE.FramebufferTexture(...seen));
      panels = Object.assign(sampled(new THREE.CanvasTexture(sheet)), { premultiplyAlpha: true });
    }

    return {
      canvas,
      show(next, at, step) {
        world.tickers.delete(tick);
        state = next;
        place = at;
        tick = step;
        settle();
        world.tickers.add(tick);
        world.after.add(draw);
        world.ask();
      },
      hide() {
        world.tickers.delete(tick);
        world.after.delete(draw);
        free();
      },
    };
  }

  return { pane, ask: () => world.ask(), awake: () => world.awake, lost: () => gl.isContextLost() };
}
