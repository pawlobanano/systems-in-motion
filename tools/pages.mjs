import { readFileSync } from "node:fs";
import { AUTHOR } from "../web/colophon.js";
import { EMBLEMS } from "../web/emblem.js";
import { quoteLink } from "../web/proof.js";
import { tie } from "../web/tie.js";

const NAME = "Systems in Motion";
const LANGS = ["en", "pl"];
const REGIONS = { en: "en_US", pl: "pl_PL" };
const FACTS = ["model", "sign", "real", "risk"];
const FACES = { "load-balancing": 3, "circuit-breaker": 2, "thundering-herd": 1, guard: 2, "transactional-outbox": 1 };
const FRAME = { AUTHOR, EMBLEMS, quoteLink, tie };
const PLACE = '<div class="words"></div>';
const STYLE = readFileSync(new URL("page.css", import.meta.url), "utf8");

export const TITLES = {
  "load-balancing": { en: "Load balancing and health checks", pl: "Load balancing i health check krok po kroku" },
  "circuit-breaker": { en: "Circuit breaker pattern, step by step", pl: "Wzorzec circuit breaker krok po kroku" },
  "thundering-herd": { en: "Thundering herd problem: causes and fixes", pl: "Thundering herd: skąd się bierze i co pomaga" },
  guard: { en: "Request coalescing in front of an application", pl: "Request coalescing: strażnik przed aplikacją" },
  "transactional-outbox": { en: "Transactional outbox pattern, step by step", pl: "Wzorzec transactional outbox krok po kroku" },
};

const WORDS = {
  en: {
    about: "This page is the text of an interactive lesson. In 3D the system runs, you can pull time back, and in the lab you change its settings. The model is simplified, and its numbers are only examples.",
    open: "Open the lesson in 3D",
    step: "See this step in 3D",
    lab: "Open the lab in 3D",
    scene: "3D scene",
    all: "All lessons",
    short: (steps) => `${steps}, a lab, sources.`,
  },
  pl: {
    about: "Ta strona to tekst interaktywnej lekcji. W 3D system działa, czas można cofnąć, a w laboratorium zmieniasz ustawienia. Model jest uproszczony, a jego liczby to tylko przykłady.",
    open: "Otwórz lekcję w 3D",
    step: "Zobacz ten krok w 3D",
    lab: "Otwórz laboratorium w 3D",
    scene: "Scena 3D",
    all: "Wszystkie lekcje",
    short: (steps) => `${steps}, laboratorium, źródła.`,
  },
};

const THEME = `{
  const root = document.documentElement;
  let saved = "";
  try {
    saved = localStorage.getItem("sim:theme");
  } catch {}
  const light = matchMedia("(prefers-color-scheme: light)").matches;
  root.dataset.theme = saved === "light" || (saved === "system" && light) ? "light" : "dark";
  document.querySelector('meta[name="theme-color"]').content = getComputedStyle(root).getPropertyValue("--page");
  const keep = ({ target }) => {
    if (!target.closest(".into")) return;
    try {
      localStorage.setItem("sim:lang", root.lang);
    } catch {}
  };
  for (const press of ["click", "auxclick"]) addEventListener(press, keep, true);
}`;

const safe = (text) => String(text).replace(/[&<>"]/g, (sign) => `&#${sign.charCodeAt()};`);
const bold = (text) => text.split("**").map((part, i) => (i % 2 ? `<strong>${part}</strong>` : part)).join("");
const lines = (...parts) => parts.flat().filter(Boolean).join("\n");
const shown = ({ kind, real }) => kind !== "sign" || real;
const credit = (by, { home, name }) => `${by} <a href="${safe(home)}">${safe(name)}</a>`;
const tile = (id, drawings) => `<span class="emblem" data-lesson="${id}" aria-hidden="true"><svg viewBox="0 0 24 24">${drawings[id]}</svg></span>`;

export const folder = ({ id }, lang) => (lang === "en" ? `${id}/` : `${id}/${lang}/`);
export const shot = ({ id }, index, lang) => `pictures/${id}-${index + 1}-${lang}.webp`;
export const slim = ({ id }, index, lang) => `pictures/${id}-${index + 1}-${lang}-narrow.webp`;
export const card = ({ id }, lang) => `pictures/${id}-${lang}.jpg`;

export const WIDE = { width: 1200, height: 675 };
export const NARROW = { width: 824, height: 860 };

export function face({ id, steps, trouble }) {
  const index = FACES[id] - 1;
  const { chapter, title } = steps[index];
  return { index, line: chapter === "problem" ? trouble : title };
}

export function pages({ lessons, notes, ui, dates, home, fonts, pictures, frame = {} }) {
  const { AUTHOR, EMBLEMS, quoteLink, tie } = { ...FRAME, ...frame };
  const emblem = (id) => tile(id, EMBLEMS);
  const made = lessons.flatMap((lesson) => LANGS.map((lang) => [`${folder(lesson, lang)}index.html`, page(lesson, lang)]));
  return new Map([...made, ["sitemap.xml", sitemap()]]);

  function page(lesson, lang) {
    const up = "../".repeat(folder(lesson, lang).split("/").length - 1);
    const said = ui[lang];
    const words = WORDS[lang];
    const other = LANGS.find((each) => each !== lang);
    const local = (value) => (typeof value === "string" ? value : value[lang]);
    const text = (value) => safe(tie(local(value), lang));
    const rich = (value) => bold(text(value));
    const into = (place, name, look = "") => `<a class="${`into ${look}`.trim()}" href="${up}#/${lesson.id}/${place}">${name}</a>`;

    function head() {
      if (!TITLES[lesson.id]) throw new Error(`tools/pages.mjs has no title for the lesson "${lesson.id}".`);
      const title = safe(`${TITLES[lesson.id][lang]} · ${NAME}`);
      const about = safe(`${local(lesson.summary)} ${words.short(said.outline.steps(lesson.steps.length))}`);
      const address = home + folder(lesson, lang);
      const own = pictures.has(card(lesson, lang));
      const alt = [`${words.scene}: ${local(lesson.title)}`, own && local(face(lesson).line)].filter(Boolean).join(". ");
      const fields = { type: "article", site_name: NAME, title, description: about, url: address, locale: REGIONS[lang], "locale:alternate": REGIONS[other], image: home + (own ? card(lesson, lang) : "preview.jpg"), "image:width": 1200, "image:height": 630, "image:alt": safe(alt) };
      return lines(
        '<meta charset="utf-8">',
        '<meta name="viewport" content="width=device-width, initial-scale=1">',
        `<title>${title}</title>`,
        `<meta name="description" content="${about}">`,
        `<meta name="author" content="${safe(AUTHOR.name)}">`,
        '<meta name="theme-color" content="#080602">',
        `<link rel="canonical" href="${address}">`,
        [...LANGS.map((each) => [each, each]), ["x-default", "en"]].map(([tag, each]) => `<link rel="alternate" hreflang="${tag}" href="${home}${folder(lesson, each)}">`),
        Object.entries(fields).map(([name, value]) => `<meta property="og:${name}" content="${value}">`),
        '<meta name="twitter:card" content="summary_large_image">',
        `<link rel="icon" href="${up}favicon.svg" type="image/svg+xml">`,
        `<link rel="stylesheet" href="${up}hues.css">`,
        `<style>\n${fonts.replaceAll("url(fonts/", `url(${up}fonts/`)}\n${STYLE}</style>`,
        `<script>\n${THEME}\n</script>`,
      );
    }

    function picture(step, index) {
      const src = shot(lesson, index, lang);
      if (!pictures.has(src)) return "";
      const size = ({ width, height }) => `width="${width}" height="${height}"`;
      const thin = slim(lesson, index, lang);
      const source = pictures.has(thin) ? `<source media="(max-width: 560px)" srcset="${up}${thin}" ${size(NARROW)}>` : "";
      const image = `<picture>${source}<img src="${up}${src}" ${size(WIDE)} alt="${words.scene}: ${text(step.title)}"${index ? ' loading="lazy"' : ""}></picture>`;
      return `<figure>${into(index + 1, image)}<figcaption>${text(step.alt)}</figcaption></figure>`;
    }

    function facts(step) {
      const { items = [], links = [] } = notes[lesson.id][step.note] ?? {};
      const row = ({ label, value }) => `<div><dt>${text(label)}</dt><dd>${rich(value)}</dd></div>`;
      const fact = (item) => lines(`<h4>${text(item.head)}</h4>`, item.text && `<p>${rich(item.text)}</p>`, item.real && `<p><b>${said.kinds.real}:</b> ${rich(item.real)}</p>`, item.rows && `<dl>${item.rows.map(row).join("")}</dl>`);
      const further = ({ title, source, url }) => `<li><a href="${safe(url)}">${text(title)}</a> <small>${safe(source)}</small></li>`;
      const group = (name, list) => list.length > 0 && lines(`<section class="facts">`, `<h3>${name}</h3>`, list, "</section>");
      return [...FACTS.map((kind) => group(said.kinds[kind], items.filter((item) => item.kind === kind && shown(item)).map(fact))), group(said.further, links.length ? [`<ul>${links.map(further).join("")}</ul>`] : [])];
    }

    function proof({ proof = [] }) {
      const quote = ({ claim, quote, source, lead }) => {
        const { title, url } = lesson.sources[source];
        return `<p>${text(claim)}</p>\n<blockquote lang="en">${safe(quote)}</blockquote>\n<p class="cite" lang="en"><cite><a href="${safe(quoteLink(url, quote, lead))}">${safe(title)}</a></cite></p>`;
      };
      return proof.length > 0 && lines("<details>", `<summary>${said.proof.title} (${proof.length})</summary>`, proof.map(quote), "</details>");
    }

    const section = (step, index) =>
      lines(
        "<section>",
        `<p class="place">${said.step(index + 1, lesson.steps.length)} · ${said.chapter[step.chapter]}</p>`,
        `<h2>${text(step.title)}</h2>`,
        picture(step, index),
        `<p class="point">${text(step.takeaway)}</p>`,
        local(step.body).map((row) => `<p>${text(row)}</p>`),
        `<p>${into(index + 1, `${words.step} →`)}</p>`,
        facts(step),
        proof(step),
        "</section>",
      );

    function trial() {
      if (!lesson.lab) return "";
      const { title, body, touch } = lesson.lab.step(Object.fromEntries(lesson.lab.controls.map(({ id, start }) => [id, start])));
      return lines("<section>", `<p class="place">${said.lab}</p>`, `<h2>${text(title)}</h2>`, `<p>${text(local(body)[touch ? 1 : 0])}</p>`, `<p>${into("lab", words.lab, "open")}</p>`, "</section>");
    }

    const row = (each) => `<li><a href="${up}${folder(each, lang)}"${each === lesson ? ' aria-current="page"' : ""} data-lesson="${each.id}">${emblem(each.id)}<span><b>${text(each.title)}</b><small>${text(each.summary)}</small></span></a></li>`;
    const meta = [said.outline.steps(lesson.steps.length), said.lab.toLowerCase(), `${lesson.minutes} min`].join(" · ");

    return `${lines(
      "<!doctype html>",
      `<html lang="${lang}" data-theme="dark" data-lesson="${lesson.id}">`,
      "<head>",
      head(),
      "</head>",
      "<body>",
      `<header><a class="into brand" href="${up}"><img src="${up}favicon.svg" alt="" width="22" height="22">${NAME}</a><a href="${up}${folder(lesson, other)}" lang="${other}" hreflang="${other}">${ui[other].native}</a></header>`,
      "<main>",
      emblem(lesson.id),
      `<h1>${text(lesson.title)}</h1>`,
      `<p class="lead">${text(lesson.summary)}</p>`,
      `<p class="start">${into(1, words.open, "open")}<span>${meta}</span></p>`,
      `<p class="quiet">${text(words.about)}</p>`,
      lesson.steps.map(section),
      trial(),
      "<section>",
      `<h2>${said.sources}</h2>`,
      `<ol lang="en">${lesson.sources.map(({ title, url }) => `<li><a href="${safe(url)}">${safe(title)}</a></li>`).join("")}</ol>`,
      `<p class="quiet">${said.proof.foot(dates[lang].format(new Date(lesson.checked)))[0]}</p>`,
      "</section>",
      "</main>",
      "<footer>",
      `<nav aria-labelledby="all"><h2 id="all">${words.all}</h2><ul>${lessons.map(row).join("")}</ul></nav>`,
      `<p class="quiet">${credit(said.outline.by, AUTHOR)}</p>`,
      "</footer>",
      "</body>",
      "</html>",
    )}\n`;
  }

  function sitemap() {
    const all = ["", ...lessons.flatMap((lesson) => LANGS.map((lang) => folder(lesson, lang)))];
    return `${lines('<?xml version="1.0" encoding="UTF-8"?>', '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">', all.map((path) => `<url><loc>${home}${path}</loc></url>`), "</urlset>")}\n`;
  }
}

export function linked(html, lessons, ui, frame = {}) {
  const { AUTHOR, EMBLEMS } = { ...FRAME, ...frame };
  return html.replace(PLACE, () => `<div class="words">\n${lines(LANGS.map(words))}\n</div>`);

  function words(lang) {
    const { fronts, outline, trouble } = ui[lang];
    const { title, phases } = fronts.start;
    const { text: help, button } = trouble.unloaded;
    const text = (words) => safe(tie(words[lang] ?? words));
    const row = (lesson) => `<li><a class="catalog-row" href="${folder(lesson, lang)}" data-lesson="${lesson.id}">${tile(lesson.id, EMBLEMS)}<span><b>${text(lesson.title)}</b><small>${text(lesson.summary)}</small></span><i>${lesson.minutes} min</i></a></li>`;
    return lines(`<div lang="${lang}">`, `<h1>${text(title)}</h1>`, `<p>${text(phases.plain.line)}</p>`, `<ol class="catalog-list">`, lessons.map(row), "</ol>", `<div class="catalog-note" data-nosnippet><p>${text(`${phases.plain.note} ${help}`)}</p><button type="button" onclick="reload()">${text(button)}</button></div>`, `<p class="byline">${credit(outline.by, AUTHOR)}</p>`, "</div>");
  }
}
