import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";

const web = new URL("../web/", import.meta.url);
const file = (name) => readFileSync(new URL(name, web));
const page = file("index.html").toString();
const manifest = JSON.parse(file("manifest.webmanifest"));
const only = (pattern) => {
  const found = [...page.matchAll(pattern)];
  assert.equal(found.length, 1, String(pattern));
  return found[0].slice(1);
};

function png(name) {
  const data = file(name);
  assert.equal(data.toString("latin1", 1, 4), "PNG", name);
  return { sizes: `${data.readUInt32BE(16)}x${data.readUInt32BE(20)}`, opaque: data[25] === 2 };
}

function jpeg(name) {
  const data = file(name);
  assert.equal(data.readUInt16BE(0), 0xffd8, name);
  let at = 2;
  while (![0xc0, 0xc1, 0xc2].includes(data[at + 1])) at += 2 + data.readUInt16BE(at + 2);
  return `${data.readUInt16BE(at + 7)}x${data.readUInt16BE(at + 5)}`;
}

test("the page links the manifest, and the application starts in the folder of the page", () => {
  assert.deepEqual(only(/<link rel="manifest" href="([^"]+)">/g), ["manifest.webmanifest"]);
  assert.deepEqual([manifest.start_url, manifest.scope, manifest.display, manifest.lang], ["./", "./", "standalone", "en"]);
});

test("the id is the whole path of the public address, so two projects of one account stay two applications", () => {
  const [address] = only(/<meta property="og:url" content="([^"]+)">/g);
  assert.equal(manifest.id, new URL(address).pathname);
});

test("the first frame of the application has the ground of the page", () => {
  const [ground] = only(/<meta name="theme-color" content="([^"]+)">/g);
  assert.deepEqual([manifest.theme_color, manifest.background_color], [ground, ground]);
});

test("the application has the full name everywhere, and the description fits the window of the browser", () => {
  assert.deepEqual([manifest.name, manifest.short_name], ["Systems in Motion", undefined]);
  for (const text of [manifest.description, manifest.description_localized.pl]) assert.ok(text.length < 300);
});

test("each icon has the size that the manifest names, and no part of it is transparent", () => {
  assert.deepEqual(manifest.icons.map(({ sizes, purpose }) => `${purpose} ${sizes}`), ["any 192x192", "any 512x512", "maskable 512x512"]);
  const [sizes, src] = only(/<link rel="apple-touch-icon" sizes="(\w+)" href="([^"]+)">/g);
  assert.equal(sizes, "180x180");
  for (const icon of [...manifest.icons, { src, sizes }]) assert.deepEqual(png(icon.src), { sizes: icon.sizes, opaque: true }, icon.src);
});

test("the large window of Chrome has a picture for a computer and three for a phone, in the sizes that it takes", () => {
  assert.deepEqual(manifest.screenshots.map(({ form_factor }) => form_factor), ["wide", "narrow", "narrow", "narrow"]);
  const narrow = manifest.screenshots.filter(({ form_factor }) => form_factor === "narrow");
  assert.equal(new Set(narrow.map(({ sizes }) => sizes)).size, 1);
  for (const { src, sizes, label } of manifest.screenshots) {
    assert.equal(jpeg(src), sizes, src);
    assert.ok(label);
    const sides = sizes.split("x").map(Number).sort((a, b) => a - b);
    assert.ok(sides[0] >= 320 && sides[1] <= 3840 && sides[1] / sides[0] <= 2.3, sizes);
  }
});
