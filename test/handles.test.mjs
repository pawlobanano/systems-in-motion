import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import { handles } from "../web/handles.js";

function node() {
  return {
    children: [],
    append(...more) {
      for (const child of more) child.remove = () => (this.children = this.children.filter((at) => at !== child));
      this.children.push(...more);
    },
    querySelector() {
      return this.children[0] ?? null;
    },
  };
}

test("each shape has one key, and the key follows the name of the shape", () => {
  globalThis.document = { createElement: () => node(), activeElement: null };
  const [app, lb] = [node(), node()];
  const opened = [];
  const draw = (name) => handles([{ id: "app-1", root: app, name }, { id: "lb", root: lb, name: "lb" }], (id, key) => opened.push([id, key]));
  draw("app-1");
  const [key] = app.children;
  draw("server 1");
  assert.deepEqual([app.children, lb.children.length, key.ariaLabel, key.ariaHasPopup], [[key], 1, "server 1", "dialog"]);
  key.onclick();
  assert.deepEqual(opened, [["app-1", key]]);
});

test("the key of a shape is transparent until it has the focus", () => {
  const css = readFileSync(new URL("../web/pin.css", import.meta.url), "utf8");
  const opacity = new Map([...css.matchAll(/^(\S[^{]*) \{([^}]*)\}/gm)].map(([, selector, rules]) => [selector, rules.match(/opacity: (\d)/)?.[1]]));
  assert.deepEqual([opacity.get(".label-key"), opacity.get(".label-key:focus-visible")], ["0", "1"]);
});
