import assert from "node:assert/strict";
import { test } from "node:test";
import { felt } from "./felt.mjs";

test("a finger feels the server that it breaks, a repair is silent, and so is a mouse", async (t) => {
  const { click, go } = await import("./page.mjs");
  let clock = 0;
  t.mock.method(performance, "now", () => (clock += 1000));
  const press = (pointerType) => {
    felt.length = 0;
    click("app-2", pointerType);
    return felt.join();
  };
  go("#/load-balancing/lab");
  assert.deepEqual([press("touch"), press("touch"), press("mouse"), press("mouse")], ["20", "", "", ""]);
});
