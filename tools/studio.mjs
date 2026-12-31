import { writeFileSync } from "node:fs";
import { join } from "node:path";
import { setTimeout as sleep } from "node:timers/promises";
import { ROOT, TIPS } from "./serve.mjs";

const LOAD = 60;
const REST = 1500;
const READY = `document.getElementById("boot")?.classList.contains("gone") && !document.getElementById("stage").classList.contains("early")`;

export const BARE = "body > :not(.stage), body > * > *, .labels { visibility: hidden !important } .stage canvas { visibility: visible !important }";

export const styled = (css) => `document.head.append(Object.assign(document.createElement("style"), { textContent: ${JSON.stringify(css)} }))`;

export async function open(browser, url, { size, theme, view, lang = "en", css = "", ...kept }) {
  const page = await browser.page();
  const saved = { "sim:theme": theme, "sim:view": view, "sim:lang": lang, "sim:tips": TIPS, ...kept };
  await page.call("Emulation.setDeviceMetricsOverride", size);
  await page.call("Emulation.setTouchEmulationEnabled", { enabled: size.mobile });
  await page.call("Emulation.setEmulatedMedia", { features: [{ name: "prefers-reduced-motion", value: "reduce" }] });
  await page.call("Page.addScriptToEvaluateOnNewDocument", { source: `Object.assign(localStorage, ${JSON.stringify(saved)}); addEventListener("DOMContentLoaded", () => ${styled(css)})` });
  await page.call("Page.navigate", { url });
  for (const end = Date.now() + LOAD * 1000; !(await page.run(`Boolean(${READY})`)); await sleep(100)) if (Date.now() > end) throw new Error(`The page did not start: ${url}`);
  await sleep(REST);
  return page;
}

export async function shot(page, options) {
  await sleep(500);
  return (await page.call("Page.captureScreenshot", options)).data;
}

export function save(name, data) {
  writeFileSync(join(ROOT, name), Buffer.from(data, "base64"));
  console.log(name);
}
