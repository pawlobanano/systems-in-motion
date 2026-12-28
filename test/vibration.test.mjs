import assert from "node:assert/strict";
import { test } from "node:test";
import { felt } from "./felt.mjs";

test("the row of the menu says and turns the vibration, one pulse proves that it is on, and a page with no finger hides it", async () => {
  const { box } = await import("./page.mjs");
  const row = box("buzz");
  const said = () => [row.ariaLabel, row.children.at(-1).textContent, row.ariaChecked, felt.splice(0).join()];
  const tap = () => row.send("click", { pointerType: "touch" });
  assert.equal(row.hidden, true);
  assert.deepEqual(said(), ["Wibracja", "wł.", "true", ""]);
  tap();
  assert.deepEqual(said(), ["Wibracja", "wył.", "false", ""]);
  tap();
  assert.deepEqual(said(), ["Wibracja", "wł.", "true", "12"]);
});
