import assert from "node:assert/strict";
import { test } from "node:test";

const LINK = "#/circuit-breaker/lab?test=places&places=long&compare=long-breaker&at=service-late.4+0.2";
const seen = {};
const at = (id) => document.getElementById(id);
const words = (node) => [node.textContent, ...node.children.map((child) => child.textContent ?? child)].join("").replace(/[\u00a0\u2060]/g, (sign) => (sign === "\u2060" ? "" : " "));
const look = () => ({
  lead: words(at("caption").all().find(({ classes }) => classes.has("lead"))),
  waited: at("hud").all().filter(({ id }) => /^(stat|rival)-waited$/.test(id)).map(({ textContent }) => textContent).filter(Boolean).join(" | "),
  pressed: at("lab").all().find(({ classes }) => classes.has("versus")).ariaPressed,
  paused: at("pause").ariaLabel === "Wznów",
  hash: location.hash,
});

globalThis.early = () => {
  location.hash = LINK;
  Object.assign(seen, look());
};

const { lessons, open } = await import("../web/lessons/index.js");
await open(lessons.find(({ id }) => id === "circuit-breaker"));
const { run } = await import("./page.mjs");

test("before the scene the page shows the first setting of the address, and nothing of the second one", () => {
  assert.deepEqual(seen, { lead: "Timeout 5 s, serwis bez breakera", waited: "4", pressed: "false", paused: true, hash: LINK });
});

test("the comparison of the address opens with the scene, at the same moment", () => {
  run(1);
  assert.deepEqual(look(), { lead: "Po lewej: Timeout 5 s. Po prawej: 5 s i breaker.", waited: "4 | 2", pressed: "true", paused: true, hash: LINK });
});
