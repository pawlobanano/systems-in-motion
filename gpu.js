export function gpu(gl) {
  const info = gl.getExtension("WEBGL_debug_renderer_info");
  return String(gl.getParameter(info ? info.UNMASKED_RENDERER_WEBGL : gl.RENDERER) ?? "");
}

export function shadows(name) {
  return !/powervr/i.test(name);
}

export function refusal(canvas = document.createElement("canvas")) {
  let reason = "";
  canvas.addEventListener("webglcontextcreationerror", (event) => (reason = event.statusMessage));
  const gl = canvas.getContext("webgl2");
  if (gl) return gl.isContextLost() ? "blocked" : "";
  return /blocked/i.test(reason) ? "blocked" : "none";
}

export function blank() {
  const nothing = () => {};
  return {
    domElement: document.createElement("canvas"),
    shadowMap: {},
    getContext: () => ({ isContextLost: () => true }),
    getPixelRatio: () => 1,
    setPixelRatio: nothing,
    setSize: nothing,
    setAnimationLoop: nothing,
    compile: nothing,
    compileAsync: nothing,
    setRenderTarget: nothing,
  };
}
