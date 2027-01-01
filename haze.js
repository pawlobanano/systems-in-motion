export function hazed(material, uniforms) {
  material.onBeforeCompile = (shader) => {
    Object.assign(shader.uniforms, uniforms);
    shader.fragmentShader = shader.fragmentShader
      .replace("#include <common>", "#include <common>\nuniform vec3 hazeColour;\nuniform vec3 hazeRange;")
      .replace("#include <fog_fragment>", "#include <fog_fragment>\ngl_FragColor.rgb = mix(gl_FragColor.rgb, hazeColour, hazeRange.z * smoothstep(hazeRange.x, hazeRange.y, gl_FragCoord.y));");
  };
  return material;
}

export const fogRange = (fog, far) => fog ?? [far, far + 1];

export class Haze {
  constructor(range) {
    this.range = range;
    this.span = null;
    this.edge = null;
    this.move = null;
    this.share = null;
  }

  aim(span, { duration, curve, now = false }) {
    if (!this.span || now) {
      this.span = span;
      this.move = null;
      this.place();
    } else if (this.move || span[0] !== this.span[0] || span[1] !== this.span[1]) this.move = { from: [...this.span], to: span, t: 0, duration, curve };
  }

  fit(edge) {
    this.edge = edge;
    this.place();
  }

  step(dt) {
    const move = this.move;
    if (!move) return;
    if (this.share === null) move.t = Math.min(move.t + dt / move.duration, 1);
    const k = this.share ?? move.curve(move.t);
    this.span[0] = move.from[0] + (move.to[0] - move.from[0]) * k;
    this.span[1] = move.from[1] + (move.to[1] - move.from[1]) * k;
    this.place();
    if (move.t === 1 && this.share === null) this.move = null;
  }

  lend() {
    const { move } = this;
    const span = this.span && [...this.span];
    return () => {
      Object.assign(this, { span, move, share: null });
      this.place();
    };
  }

  steer(share) {
    this.share = share;
    if (share === null) this.finish();
  }

  finish() {
    if (this.move) this.step(Infinity);
  }

  place() {
    if (!this.span || !this.edge) return;
    const { top, height, ratio } = this.edge;
    this.range.x = (top + height - this.span[0]) * ratio;
    this.range.y = (top + height - this.span[1]) * ratio;
  }
}
