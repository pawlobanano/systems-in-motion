import { registerHooks } from "node:module";

const LIBS = new URL("../web/libs/three/", import.meta.url).href;

registerHooks({
  resolve(name, context, next) {
    if (name === "three") return next(`${LIBS}build/three.module.js`, context);
    if (name.startsWith("three/addons/")) return next(`${LIBS}examples/jsm/${name.slice(13)}`, context);
    return next(name, context);
  },
});

function node(tag) {
  const pen = new Proxy({}, { get: (own, key) => own[key] ?? (key === "measureText" ? (words) => ({ width: words.length * 40 }) : () => {}) });
  return { tag, dataset: {}, style: {}, classList: { toggle() {}, add() {}, remove() {} }, setAttribute() {}, append() {}, remove() {}, addEventListener() {}, getContext: () => pen };
}

globalThis.document = { createElement: node };
