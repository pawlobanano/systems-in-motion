import assert from "node:assert/strict";
import { test } from "node:test";
import { safari } from "../web/safari.js";

const KIT = "AppleWebKit/605.1.15 (KHTML, like Gecko)";
const MAC = "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7)";
const IPHONE = "Mozilla/5.0 (iPhone; CPU iPhone OS 18_7 like Mac OS X)";
const on = (userAgent, maxTouchPoints = 0) => safari({ userAgent, maxTouchPoints });

test("Safari on an iPhone, an iPad and a Mac has its own steps", () => {
  assert.equal(on(`${IPHONE} ${KIT} Version/27.0 Mobile/15E148 Safari/604.1`, 5), "iphone");
  assert.equal(on(`Mozilla/5.0 (iPad; CPU OS 18_7 like Mac OS X) ${KIT} Version/27.0 Mobile/15E148 Safari/604.1`, 5), "ipad");
  assert.equal(on(`${MAC} ${KIT} Version/27.3.1 Safari/605.1.15`), "mac");
});

test("an iPad that calls itself a Mac is an iPad, because a Mac has no touch points", () => {
  assert.equal(on(`${MAC} ${KIT} Version/27.0 Safari/605.1.15`, 5), "ipad");
});

test("a Mac with no Dock command in Safari gets no steps", () => {
  assert.equal(on(`${MAC} ${KIT} Version/16.6 Safari/605.1.15`), "");
});

test("another browser gets no steps of Safari", () => {
  const others = [
    `${IPHONE} ${KIT} CriOS/159.0.8154.113 Mobile/15E148 Safari/604.1`,
    `${IPHONE} ${KIT} FxiOS/162.0 Mobile/15E148 Safari/605.1.15`,
    `${IPHONE} ${KIT} Version/27.0 EdgiOS/159.0 Mobile/15E148 Safari/605.1.15`,
    `${IPHONE} ${KIT} Version/27.0 Mobile/15E148 DuckDuckGo/7 Safari/605.1.15`,
    `${IPHONE} ${KIT} Mobile/15E148 [FBAN/FBIOS]`,
    `${MAC} AppleWebKit/537.36 (KHTML, like Gecko) Chrome/159.0.0.0 Safari/537.36`,
    "Mozilla/5.0 (Macintosh; Intel Mac OS X 10.15; rv:162.0) Gecko/20100101 Firefox/162.0",
    "Mozilla/5.0 (Linux; Android 10; K) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/159.0.0.0 Mobile Safari/537.36",
    `Mozilla/5.0 (X11; Linux x86_64) ${KIT} Version/27.0 Safari/605.1.15`,
  ];
  assert.deepEqual(others.map((agent) => on(agent, 5)), others.map(() => ""));
});
