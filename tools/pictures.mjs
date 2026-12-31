import { mkdirSync } from "node:fs";
import { join } from "node:path";
import { setTimeout as sleep } from "node:timers/promises";
import { findChrome, startChrome } from "./chrome.mjs";
import { NARROW, WIDE, card, face, shot as named, slim } from "./pages.mjs";
import { ROOT, close, closers, serve } from "./serve.mjs";
import { BARE, open, save, shot } from "./studio.mjs";
import { tie } from "../web/tie.js";
import { UI } from "../web/words.js";
import { lessons, local, open as load } from "../web/lessons/index.js";

const [only = ""] = process.argv.slice(2);
const BROWSERS = 4;
const REST = 2500;
const LOOK = { theme: "dark", view: "iso", "sim:readout": "none" };
const CLIP = { x: 104, y: 90, width: 4000 / 3, height: 700, scale: 0.45 };
const NAMES = `${BARE} .labels { visibility: visible !important }`;
const STEP = { ...LOOK, size: { ...WIDE, deviceScaleFactor: 1, mobile: false }, css: `${NAMES} .label > * { zoom: 1.8 }` };
const PHONE = { ...LOOK, view: "front", size: { width: 412, height: 915, deviceScaleFactor: 2, mobile: true }, css: NAMES };
const SCENE = { x: 0, y: 170, width: NARROW.width / 2, height: NARROW.height / 2, scale: 1 };
const WORDS = `
  .left { width: 590px !important }
  .card { position: fixed; top: 90px; left: 101px; zoom: 1.1111; z-index: 99; visibility: visible !important; box-sizing: border-box; width: 520px; height: 630px; display: grid; align-content: center; padding-left: 74px; color: #fff; font-family: var(--sans) }
  .card * { visibility: visible !important; margin: 0 }
  .card p { display: flex; align-items: center; gap: 18px; font-size: 25px; font-weight: 500 }
  .card img { width: 34px }
  .card h1 { max-width: 400px; margin: 30px 0 18px; font-size: 52px; line-height: 1.08; font-weight: 650; letter-spacing: -0.03em; text-wrap: balance }
  .card div { max-width: 340px; color: var(--quiet); font-size: 29px; line-height: 38px; text-wrap: balance }`;
const CARD = { ...LOOK, size: { width: 1440, height: 900, deviceScaleFactor: 2, mobile: false }, css: BARE + WORDS };

const large = `document.dispatchEvent(new KeyboardEvent("keydown", { key: "f", bubbles: true }))`;
const place = (lesson, index) => `#/${lesson.id}/${index + 1}`;

const step = (lesson, index, lang) => [named(lesson, index, lang), async (browser, site, name) => {
  const page = await open(browser, site + place(lesson, index), { ...STEP, lang });
  await page.run(large);
  await sleep(REST);
  save(name, await shot(page, { format: "webp", quality: 80 }));
  await page.close();
}];

const narrow = (lesson, index, lang) => [slim(lesson, index, lang), async (browser, site, name) => {
  const page = await open(browser, site + place(lesson, index), { ...PHONE, lang });
  await sleep(REST);
  save(name, await shot(page, { format: "webp", quality: 80, clip: SCENE }));
  await page.close();
}];

const front = (lesson, lang) => [card(lesson, lang), async (browser, site, name) => {
  const { index, line } = face(lesson);
  const page = await open(browser, site + place(lesson, index), { ...CARD, lang });
  const [title, words] = [lesson.title, line].map((value) => tie(local(value, lang), lang));
  await page.run(`document.body.append(Object.assign(document.createElement("div"), { className: "card", innerHTML: ${JSON.stringify(`<p><img src="favicon.svg">Systems in Motion</p><h1>${title}</h1><div>${words}</div>`)} }))`);
  await sleep(REST);
  save(name, await shot(page, { format: "jpeg", quality: 86, clip: CLIP }));
  await page.close();
}];

try {
  await Promise.all(lessons.map(load));
  const all = lessons.flatMap((lesson) => Object.keys(UI).flatMap((lang) => [front(lesson, lang), ...lesson.steps.flatMap((_, index) => [step(lesson, index, lang), narrow(lesson, index, lang)])]));
  const jobs = all.filter(([name]) => name.includes(only));
  if (!jobs.length) throw new Error(`No picture has "${only}" in its name. A name is for example guard-2-en.`);
  findChrome();
  mkdirSync(join(ROOT, "docs/pictures"), { recursive: true });
  const { site, close: stop } = await serve();
  closers.push(stop);
  const work = async () => {
    const browser = await startChrome();
    closers.push(browser.close);
    for (let job = jobs.shift(); job; job = jobs.shift()) await job[1](browser, site, `docs/${job[0]}`);
  };
  await Promise.all(Array.from({ length: BROWSERS }, work));
} catch (error) {
  console.error(error.message);
  process.exitCode = 1;
} finally {
  await close();
}
