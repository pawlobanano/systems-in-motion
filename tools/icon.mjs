import { existsSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { startChrome } from "./chrome.mjs";
import { ROOT, close, closers } from "./serve.mjs";

const SOURCES = { "docs/media/icon.svg": "image/svg+xml", "docs/media/icon.png": "image/png" };
const LEAST = 1024;

const read = (name) => readFileSync(join(ROOT, name));

function source() {
  const found = Object.keys(SOURCES).filter((name) => existsSync(join(ROOT, name)));
  if (found.length !== 1) throw new Error(`One of these files must be there, and not both: ${Object.keys(SOURCES).join(", ")}`);
  const [name] = found;
  return { name, address: `data:${SOURCES[name]};base64,${read(name).toString("base64")}` };
}

function wanted() {
  const { icons } = JSON.parse(read("web/manifest.webmanifest"));
  const [, sizes, src] = read("web/index.html").toString().match(/<link rel="apple-touch-icon" sizes="(\w+)" href="([^"]+)">/);
  return new Map([...icons, { src, sizes }].map(({ src, sizes }) => [src, parseInt(sizes)]));
}

async function place(address, least) {
  const image = Object.assign(new Image(), { src: address });
  await image.decode();
  const { naturalWidth: width, naturalHeight: height } = image;
  if (width !== height) throw new Error("The icon must be a square.");
  if (address.startsWith("data:image/png") && width < least) throw new Error(`The icon has ${width} px. It must have ${least} px or more.`);
  const g = Object.assign(document.createElement("canvas"), { width: least, height: least }).getContext("2d");
  g.drawImage(image, 0, 0, least, least);
  if (g.getImageData(0, 0, least, least).data.some((value, i) => i % 4 === 3 && value < 255)) throw new Error("A part of the icon is transparent. It must fill the whole square.");
  image.style = "display: block; width: 100vw; height: 100vh";
  document.body.style.margin = 0;
  document.body.append(image);
}

try {
  const { name, address } = source();
  const browser = await startChrome();
  closers.push(browser.close);
  const page = await browser.page();
  await page.run(`(${place})(${JSON.stringify(address)}, ${LEAST})`);
  for (const [file, size] of wanted()) {
    await page.call("Emulation.setDeviceMetricsOverride", { width: size, height: size, deviceScaleFactor: 1, mobile: false });
    const { data } = await page.call("Page.captureScreenshot", { format: "png" });
    writeFileSync(join(ROOT, "web", file), Buffer.from(data, "base64"));
    console.log(`${name} -> web/${file}, ${size} px`);
  }
} catch (error) {
  console.error(error.message);
  process.exitCode = 1;
} finally {
  await close();
}
