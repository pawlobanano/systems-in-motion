import { readFileSync } from "node:fs";
import { join } from "node:path";
import { setTimeout as sleep } from "node:timers/promises";
import { findChrome, startChrome } from "./chrome.mjs";
import { ROOT, close, closers, serve } from "./serve.mjs";
import { BARE, open, save, shot, styled } from "./studio.mjs";

const SCREENS = {
  desk: { size: { width: 1440, height: 900, deviceScaleFactor: 1, mobile: false }, view: "iso", clip: { x: 240, y: 118, width: 960, height: 566 }, small: [480, 283] },
  phone: { size: { width: 412, height: 915, deviceScaleFactor: 1, mobile: true }, view: "front", clip: { x: 0, y: 277, width: 412, height: 300 }, small: [206, 150] },
};
const CARD = { size: { width: 1440, height: 900, deviceScaleFactor: 2, mobile: false }, clip: { x: 72, y: 90, width: 4000 / 3, height: 700, scale: 0.45 } };
const FRAMES = {
  "screen-wide.jpg": { hash: "#/circuit-breaker/2", view: "iso", scale: 1 },
  "screen-narrow.jpg": { hash: "#/load-balancing/3", view: "front", scale: 1.5 },
  "screen-narrow-breaker.jpg": { hash: "#/circuit-breaker/2", view: "front", scale: 1.5 },
  "screen-narrow-herd.jpg": { hash: "#/thundering-herd/1", view: "front", scale: 1.5 },
};
const HALO = { light: { near: 2, soft: 4, pool: 0 }, dark: { near: 3, soft: 7, pool: 1.5 } };
const WORDS = `
  .card { position: fixed; top: 90px; left: 72px; zoom: 1.1111; z-index: 99; visibility: visible !important; padding: 196px 0 0 74px; color: #fff; font-family: var(--sans) }
  .card * { visibility: visible !important; margin: 0 }
  .card p { display: flex; align-items: center; gap: 18px; font-size: 27px; font-weight: 500 }
  .card img { width: 34px }
  .card h1 { margin: 34px 0 22px; font-size: 57px; font-weight: 650; letter-spacing: -0.03em }
  .card div { color: var(--quiet); font-size: 36px; line-height: 44px }`;
const TEXT = `<p><img src="favicon.svg">Systems in Motion</p><h1>Watch systems fail.</h1><div>Then see what<br>makes them hold.</div>`;
const REST = 5;
const FREEZE = `(async () => {
  const { Diorama } = await import("./diorama.js");
  const { tick } = Diorama.prototype;
  const diorama = await new Promise((done) => (Diorama.prototype.tick = function (dt) {
    done(this);
    return tick.call(this, dt);
  }));
  diorama.land();
  diorama.seek(0);
  tick.call(diorama, 0);
  diorama.hide(diorama.scene);
  Diorama.prototype.tick = () => false;
  Diorama.prototype.seek = () => {};
  globalThis.held = diorama;
})()`;

async function compose({ shapes, bare, small: [width, height], near, soft, pool }) {
  const LEVELS = 51;
  const canvas = () => Object.assign(document.createElement("canvas"), { width, height }).getContext("2d", { willReadFrequently: true });
  const load = async (data) => {
    const image = new Image();
    image.src = `data:image/png;base64,${data}`;
    await image.decode();
    const g = canvas();
    g.imageSmoothingQuality = "high";
    g.drawImage(image, 0, 0, width, height);
    return g;
  };
  const [front, back] = await Promise.all([shapes, bare].map(load));
  const [one, other] = [front, back].map((g) => g.getImageData(0, 0, width, height).data);
  const spots = canvas();
  const marks = spots.createImageData(width, height);
  const far = (i) => [0.299, 0.587, 0.114].reduce((sum, share, c) => sum + share * Math.abs(one[i + c] - other[i + c]), 0);
  for (let i = 0; i < one.length; i += 4) marks.data[i + 3] = far(i) > 14 ? 255 : 0;
  spots.putImageData(marks, 0, 0);
  const wide = canvas();
  for (let x = -near; x <= near; x++) for (let y = -near; y <= near; y++) wide.drawImage(spots.canvas, x, y);
  const mask = canvas();
  mask.filter = `blur(${soft}px)`;
  mask.drawImage(wide.canvas, 0, 0);
  const picture = canvas();
  picture.filter = "blur(1.6px)";
  picture.drawImage(front.canvas, 0, 0);
  const result = picture.getImageData(0, 0, width, height);
  const { data } = mask.getImageData(0, 0, width, height);
  for (let y = 0; y < height; y++)
    for (let x = 0; x < width; x++) {
      const i = (y * width + x) * 4;
      const glow = pool * (1 - Math.hypot((x / width - 0.5) / 0.5, (y / height - 0.5) / 0.5));
      const edge = Math.min(1, Math.min(x, y, width - 1 - x, height - 1 - y) / 8);
      result.data[i + 3] = Math.round(LEVELS * edge * Math.max(data[i + 3] / 255, Math.min(1, glow))) * (255 / LEVELS);
    }
  const out = canvas();
  out.putImageData(result, 0, 0);
  return out.canvas.toDataURL("image/webp", 0.62).split(",")[1];
}

const bare = (page) => page.run(styled(BARE));

try {
  findChrome();
  const { site, close: stop } = await serve();
  closers.push(stop);
  const browser = await startChrome();
  closers.push(browser.close);
  for (const [screen, { size, view, clip, small }] of Object.entries(SCREENS))
    for (const theme of ["dark", "light"]) {
      const page = await open(browser, `${site}#/start`, { size, theme, view });
      await bare(page);
      await page.run(FREEZE);
      const options = { format: "png", clip: { ...clip, scale: 1 } };
      const shapes = await shot(page, options);
      await page.run("held.root.visible = false; held.world.ask()");
      const ground = await shot(page, options);
      save(`web/still-${screen}-${theme}.webp`, await page.run(`(${compose})(${JSON.stringify({ shapes, bare: ground, small, ...HALO[theme] })})`));
      await page.close();
    }
  const page = await open(browser, `${site}#/load-balancing/3`, { size: CARD.size, theme: "dark", view: "iso" });
  await bare(page);
  await page.run(styled(WORDS));
  await page.run(`document.body.append(Object.assign(document.createElement("div"), { className: "card", innerHTML: ${JSON.stringify(TEXT)} }))`);
  save("web/preview.jpg", await shot(page, { format: "jpeg", quality: 88, clip: CARD.clip }));
  await page.close();
  for (const { src, sizes, form_factor } of JSON.parse(readFileSync(join(ROOT, "web/manifest.webmanifest"))).screenshots) {
    const { hash, view, scale } = FRAMES[src];
    const [width, height] = sizes.split("x").map((side) => side / scale);
    const size = { width, height, deviceScaleFactor: scale, mobile: form_factor === "narrow" };
    const page = await open(browser, site + hash, { size, theme: "dark", view });
    await sleep(REST * 1000);
    save(`web/${src}`, await shot(page, { format: "jpeg", quality: 82 }));
    await page.close();
  }
} catch (error) {
  console.error(error.message);
  process.exitCode = 1;
} finally {
  await close();
}
