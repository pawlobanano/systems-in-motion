import assert from "node:assert/strict";
import { test } from "node:test";
import { refusal } from "../web/gpu.js";

const canvas = (gl, statusMessage) => {
  let hear;
  return {
    addEventListener: (type, act) => type === "webglcontextcreationerror" && (hear = act),
    getContext(kind) {
      assert.equal(kind, "webgl2");
      if (!gl && statusMessage !== undefined) hear({ statusMessage });
      return gl;
    },
  };
};

test("a page that gets a context has no refusal, so the fault is in the page", () => {
  assert.equal(refusal(canvas({ isContextLost: () => false })), "");
});

test("a refusal after a loss is a block, also when the new context is lost from the start", () => {
  assert.equal(refusal(canvas(null, "Web page caused context loss and was blocked")), "blocked");
  assert.equal(refusal(canvas({ isContextLost: () => true })), "blocked");
});

test("a refusal with another reason or with none means no WebGL", () => {
  assert.equal(refusal(canvas(null, "Could not create a WebGL context, GL_VENDOR = Disabled, blocklisted")), "none");
  assert.equal(refusal(canvas(null)), "none");
});
