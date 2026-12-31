import { mkdirSync, writeFileSync } from "node:fs";
import { join, resolve } from "node:path";
import { setTimeout as sleep } from "node:timers/promises";
import { parseArgs } from "node:util";
import { findChrome, startChrome } from "./chrome.mjs";
import { ROOT, TIPS, close, closers, serve } from "./serve.mjs";
import { moments, shot, spread } from "./shots.mjs";

const HELP = `Pictures of the course. It needs Node 22.15 or later, Go, and Chrome or Chromium.

node tools/look.mjs [place ...] [options]

place                    default: all
  all                    each step and each lab of the course
  guard                  each step and the lab of one lesson
  guard/2                one step; with a story it stands at its still picture
  guard/2@4.5            the same step at a second of its story
  "guard/lab?guard=twice@6"  a lab with its settings, or any address of the page
  start, end             the opening and the last page

options
  --phone                412 x 915 with touch (default: 1440 x 900 with a mouse)
  --light                the light theme (default: dark)
  --simple               simpler graphics (default: full graphics)
  --flat                 a browser with no WebGL, so with no scene
  --pl                   Polish (default: English)
  --45                   the camera at 45 degrees (default on a desktop)
  --front                the camera along the traffic (default on a phone)
  --out <folder>         default: bin/look
  --moments              print the events of each place with their seconds, no picture

More than one place also gives sheet.png with all pictures.
The exit code is 1 when a page reports an error. CHROME can name the browser.`;

const DESK = { width: 1440, height: 900, deviceScaleFactor: 1, mobile: false };
const PHONE = { width: 412, height: 915, deviceScaleFactor: 2, mobile: true };
const READY = `document.getElementById("boot")?.classList.contains("gone") && !document.getElementById("stage").classList.contains("early")`;
const FAILED = `document.getElementById("boot")?.classList.contains("stuck")`;
const LOAD = 60;
const SETTLE = 12;
const REFUSED = /^THREE\.WebGLRenderer: .*WebGL context/;

const flag = { type: "boolean" };
const { values: options, positionals } = parseArgs({ allowPositionals: true, options: { phone: flag, light: flag, simple: flag, flat: flag, pl: flag, 45: flag, front: flag, moments: flag, help: flag, out: { type: "string", default: join(ROOT, "bin/look") } } });

const told = {
  "Runtime.exceptionThrown": ({ exceptionDetails: { text, exception } }) => exception?.description ?? text,
  "Runtime.consoleAPICalled": ({ type, args }) => type === "error" && args.map(({ value, description }) => value ?? description).join(" "),
  "Log.entryAdded": ({ entry: { level, text, url = "" } }) => level === "error" && `${text} ${url}`,
};

const kept = (view) => ({ "sim:lang": options.pl ? "pl" : "en", "sim:theme": options.light ? "light" : "dark", "sim:graphics": options.simple ? "simple" : "full", "sim:view": view, "sim:tips": TIPS });

async function until(page, test, errors) {
  for (const end = Date.now() + LOAD * 1000; Date.now() < end && !errors.length; await sleep(100)) if (await page.run(`Boolean(${test})`)) return true;
  return false;
}

async function picture(page) {
  const { data } = await page.call("Page.captureScreenshot", { format: "png" });
  return data;
}

async function rested(page) {
  let before = "";
  for (const end = Date.now() + SETTLE * 1000; Date.now() < end; await sleep(300)) {
    const now = await picture(page);
    if (now === before) return now;
    before = now;
  }
  return before;
}

async function take(browser, site, { name, hash, wait }, view) {
  const errors = [];
  const page = await browser.page((method, params) => {
    const error = told[method]?.(params);
    if (error && !(options.flat && REFUSED.test(error))) errors.push(error);
  });
  const { phone } = options;
  await page.call("Emulation.setDeviceMetricsOverride", phone ? PHONE : DESK);
  await page.call("Emulation.setTouchEmulationEnabled", { enabled: Boolean(phone) });
  await page.call("Emulation.setEmulatedMedia", { features: [{ name: "prefers-reduced-motion", value: wait === undefined ? "reduce" : "no-preference" }] });
  await page.call("Page.addScriptToEvaluateOnNewDocument", { source: `Object.entries(${JSON.stringify(kept(view))}).forEach((pair) => localStorage.setItem(...pair))` });
  await page.call("Page.navigate", { url: site + hash });
  if (!(await until(page, `${READY} || ${FAILED}`, errors)) || (await page.run(FAILED))) errors.push("The page did not start.");
  await sleep(1000 * (wait ?? 1));
  if (wait !== undefined) await page.run(`document.getElementById("pause").click()`);
  const data = await rested(page);
  await page.close();
  return { name, data, errors };
}

async function sheet(browser, shots) {
  const page = await browser.page();
  const [columns, width] = options.phone ? [8, 230] : [4, 460];
  const style = `body{margin:12px;background:#888;display:grid;grid-template-columns:repeat(${columns},${width}px);gap:12px;font:14px sans-serif}figure{margin:0}img{width:100%;display:block}`;
  const html = `<style>${style}</style>${shots.map(({ name, data }) => `<figure>${name}<img src="data:image/png;base64,${data}"></figure>`).join("")}`;
  const size = { width: columns * (width + 12) + 12, deviceScaleFactor: 1, mobile: false };
  await page.call("Emulation.setDeviceMetricsOverride", { ...size, height: 100 });
  const { frameTree } = await page.call("Page.getFrameTree");
  await page.call("Page.setDocumentContent", { frameId: frameTree.frame.id, html });
  await page.run(`Promise.all([...document.images].map((image) => image.decode()))`);
  const height = await page.run("document.body.offsetHeight + 24");
  await page.call("Emulation.setDeviceMetricsOverride", { ...size, height });
  return picture(page);
}

async function main() {
  const words = (positionals.length ? positionals : ["all"]).flatMap(spread);
  if (options.help) return console.log(HELP);
  if (options.moments) return console.log(words.map(moments).join("\n\n"));
  const view = options.front || (options.phone && !options[45]) ? "front" : "iso";
  const shots = words.map((word) => shot(word, view));
  findChrome();
  const out = resolve(options.out);
  mkdirSync(out, { recursive: true });
  const save = (name, data) => {
    const file = join(out, `${name}.png`);
    writeFileSync(file, Buffer.from(data, "base64"));
    console.log(file);
  };
  const { site, close: stop } = await serve();
  closers.push(stop);
  const browser = await startChrome(...(options.flat ? ["--disable-3d-apis"] : []));
  closers.push(browser.close);
  const taken = [];
  for (const each of shots) {
    const done = await take(browser, site, each, view);
    taken.push(done);
    save(done.name, done.data);
    for (const error of done.errors) console.error(`${done.name}: ${error}`);
    if (done.errors.length) process.exitCode = 1;
  }
  if (taken.length > 1) save("sheet", await sheet(browser, taken));
}

try {
  await main();
} catch (error) {
  console.error(error.message);
  process.exitCode = 1;
} finally {
  await close();
}
