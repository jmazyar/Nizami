// make.mjs — pages for search engines. To them the app is one page, because what stands after the # of an address does not count.
// Here every story, book and section gets a page of its own, with its text in it and a button that opens the same place in the app.
//   node assets/tools/site/make.mjs FOLDER    → writes the pages and sitemap.xml into FOLDER, a copy of web/
// The publish workflow does this with web/ itself. The pages are not kept in the repository.
//
// Addresses:  fa/  fa/khosrow/  fa/story/owls/  fa/read/k57/  and the same in en/, but not en/read/: the poems are only in Persian.
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { pathToFileURL } from "node:url";
import { WORDS, LANGUAGES } from "../../../web/js/words.js";
import { esc, num } from "../../../web/js/html.js";
import { BOOKS, DOMES, connect, numbered } from "../../../web/js/data.js";
import { bookSize, couplet, footer, fromPage, small, steps, verses } from "../../../web/js/views.js";

export const SITE = "https://jmazyar.github.io/Nizami/";
const web = new URL("../../../web/", import.meta.url);
const json = (path) => JSON.parse(readFileSync(new URL(path, web), "utf8"));

const OWN = { // words that only these pages need
  fa: { poet: "نظامی", inApp: "باز کردن در برنامه", listen: "خواندن و شنیدن در برنامه", all: "کتاب‌ها و داستان‌های پنج گنج نظامی", section: "بخش" },
  en: { poet: "Nizami", inApp: "Open in the app", listen: "Read and listen in the app", all: "The books and stories of Nizami’s Khamsa", section: "Section" },
};
/** The beginning of a text, for the lines under a search result. */
const beginning = (text) => (text.length <= 160 ? text : `${text.slice(0, 160).replace(/\s+\S*$/, "")}…`);

/** A whole page. `path` is its address without the language; `both`: it is there in both languages. */
function whole({ lang, path, both = true, title, description, image = "icons/icon-512.png", main }) {
  const t = WORDS[lang], address = `${lang}/${path}`, other = lang === "fa" ? "en" : "fa";
  const nav = [...Object.keys(BOOKS).map((b) => [`${b}/`, t.short[b]]), ["", t.stories]];
  return `<!doctype html>
<html lang="${lang}" dir="${lang === "fa" ? "rtl" : "ltr"}">
<head>
<meta charset="utf-8">
<base href="${"../".repeat(address.split("/").length - 1)}">
<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
<title>${esc(title)}</title>
<meta name="description" content="${esc(description)}">
<link rel="canonical" href="${SITE}${address}">
${both ? ["fa", "en"].map((l) => `<link rel="alternate" hreflang="${l}" href="${SITE}${l}/${path}">\n`).join("") : ""}<meta property="og:type" content="article">
<meta property="og:title" content="${esc(title)}">
<meta property="og:description" content="${esc(description)}">
<meta property="og:url" content="${SITE}${address}">
<meta property="og:image" content="${SITE}${image}">
<meta name="theme-color" content="#10204f">
<link rel="icon" href="icons/mark-96.png" type="image/png">
<link rel="stylesheet" href="css/fonts.css">
<link rel="stylesheet" href="css/style.css">
</head>
<body>
<header id="top"><a class="brand" href="./" data-app><img src="icons/mark-96.png" alt="" width="44" height="44"><strong>${t.name}</strong></a>
<nav aria-label="${t.name}">${nav.map(([to, name]) => `<a href="${lang}/${to}"${to === path ? ' aria-current="page"' : ""}>${name}</a>`).join("")}${both ? `<a href="${other}/${path}" lang="${other}" hreflang="${other}">${LANGUAGES[other]}</a>` : ""}</nav></header>
<main id="main">${main}</main>
<footer id="foot">${footer({ lang })}</footer>
${both ? `<script>addEventListener("click", (e) => { if (e.target.closest("[data-app]")) try { localStorage.setItem("nizami.lang", '"${lang}"'); } catch { /* the app opens in its own language */ } });</script>\n` : ""}</body>
</html>
`;
}
const toApp = (place, text) => `<p class="buttons" style="justify-content: center"><a class="button gold" href="./#/${place}" data-app>${text}</a></p>`;
const cards = (index, list, lang) => `<div class="cards small">${list.map((s) => `<a class="card" data-book="${s.book}" href="${lang}/story/${s.id}/">${small(s, index)}<strong>${esc(s.title)}</strong></a>`).join("")}</div>`;
const domeOf = (id) => (DOMES[id] ? ` data-dome="${DOMES[id]}"` : "");

function first(index, lang) {
  const t = WORDS[lang], own = OWN[lang];
  return whole({ lang, path: "", title: `${own.all}`, description: beginning(t.sub), main: `<section class="paper full"><h1>${own.all}</h1><p class="intro">${t.sub}</p>${toApp("", own.inApp)}
${Object.keys(BOOKS).map((b) => `<section class="of-book" data-book="${b}"><h2><a href="${lang}/${b}/">${t.books[b][0]}</a></h2><p class="intro">${t.books[b][1]}</p>${cards(index, index.stories.filter((s) => s.book === b), lang)}</section>`).join("\n")}</section>` });
}

function book(index, lang, id) {
  const t = WORDS[lang], own = OWN[lang], [name, about] = t.books[id];
  // in English a section leads to the app, where its titles and buttons are in English
  const item = (s) => `<li value="${s.number}"><a href="${lang === "fa" ? `fa/read/${s.id}/"` : `./#/read/${s.id}" data-app`}${domeOf(s.id)}><span>${esc(s[lang])}</span><small>${t.couplets(num(s.size, lang))}</small></a></li>`;
  return whole({ lang, path: `${id}/`, title: `${name} | ${own.poet}`, description: beginning(`${about} ${t.about[id]}`), main: `<div class="ground" data-book="${id}"><section class="folio"><header><h1>${name}</h1></header>
<p class="intro">${about}</p><p class="intro">${t.about[id]}</p><p class="size">${bookSize(index, id, lang)}</p>${toApp(id, own.inApp)}
<h2>${t.stories}</h2>${cards(index, index.stories.filter((s) => s.book === id), lang)}
<h2>${t.sections}</h2>${BOOKS[id].map((p) => `${t.parts[p] ? `<h3>${t.parts[p]}</h3>` : ""}<ol class="sections">${index.parts[p].map(item).join("\n")}</ol>`).join("")}</section></div>` });
}

function story(index, lang, s) {
  const t = WORDS[lang], name = t.books[s.book][0], i = index.stories.indexOf(s), p = s.picture;
  const link = (x, text) => x && [`${lang}/story/${x.id}/`, text, x.title];
  return whole({ lang, path: `story/${s.id}/`, title: `${s.title} | ${name}${t.comma} ${OWN[lang].poet}`, description: beginning(s.text.join(" ")), image: p && `img/story/${s.id}.webp`,
    main: `<div class="reader${p ? "" : " alone"}" data-book="${s.book}"${DOMES[s.place] === s.id ? ` data-dome="${s.id}"` : ""}>
${p ? `<figure><img class="painting" src="img/story/${s.id}.webp" alt="${esc(s.title)}" width="${p.size[0]}" height="${p.size[1]}"><figcaption>${fromPage(p, lang)}</figcaption></figure>` : ""}
<article class="folio"><p class="where"><a href="${lang}/${s.book}/">${name}</a></p><h1>${esc(s.title)}</h1>${toApp(`story/${s.id}`, OWN[lang].listen)}
<div class="tale">${s.text.map((x) => `<p>${esc(x)}</p>`).join("\n")}</div>
<section class="quote"><h2>${t.verse}</h2>${verses(s.verse)}${s.meaning ? `<p class="meaning-of">${esc(s.meaning)}</p>` : ""}<p class="buttons"><a class="button main" href="${lang === "fa" ? `fa/read/${s.place}/#p${s.verseAt.split("/p")[1]}"` : `./#/read/${s.verseAt}" data-app`}>${t.versePlace}</a></p></section>
<p class="source">${t.simpleNote}</p>
<nav class="turn">${steps(link(index.stories[i - 1], t.prevStory), link(index.stories[i + 1], t.nextStory))}</nav></article></div>` });
}

/** A whole section of a poem, however long. */
function section(index, s, blocks) {
  const lang = "fa", t = WORDS.fa, part = t.parts[s.part], name = `${t.books[s.book][0]}${part ? `${t.comma} ${part}` : ""}`;
  const all = BOOKS[s.book].flatMap((p) => index.parts[p]), i = all.indexOf(s), number = `${OWN.fa.section} ${num(s.number, lang)}`;
  const link = (x, text) => x && [`fa/read/${x.id}/`, text, x.fa];
  const start = blocks.filter((b) => b.verse).slice(0, 3).map((b) => b.verse.join(" / ")).join(" * ");
  return whole({ lang, path: `read/${s.id}/`, both: false, title: `${s.fa} | ${name}${t.comma} ${number} | ${OWN.fa.poet}`, description: beginning(start),
    main: `<div class="reader alone" data-book="${s.book}"${domeOf(s.id)}><article class="folio"><p class="where"><a href="fa/${s.book}/">${name}</a> <span>${number}</span></p>
<header><h1>${esc(s.fa)}</h1><p lang="en" dir="ltr">${esc(s.en)}</p></header>${toApp(`read/${s.id}`, OWN.fa.inApp)}
${index.stories.filter((x) => x.section === s).map((x) => `<a class="belongs" href="fa/story/${x.id}/">${small(x, index)}<span>${t.told}<strong>${esc(x.title)}</strong></span></a>`).join("")}
<div class="poem persian">${blocks.map((b) => (b.heading ? `<h2>${esc(b.heading)}</h2>` : couplet(b.verse, ` id="p${b.number}"`))).join("\n")}</div>
<nav class="turn">${steps(link(all[i - 1], t.prev), link(all[i + 1], t.next))}</nav></article></div>` });
}

/** Every page: its address → its HTML. */
export function pages() {
  const made = new Map(), data = json("data/index.json"), pictures = json("data/pictures.json");
  for (const lang of Object.keys(WORDS)) {
    const index = { ...connect(data), pictures }, told = json(`data/stories/${lang}.json`);
    for (const s of index.stories) { [s.title, s.text, s.meaning] = told[s.id]; s.picture = pictures[s.id]; }
    made.set(`${lang}/`, first(index, lang));
    for (const id of Object.keys(BOOKS)) made.set(`${lang}/${id}/`, book(index, lang, id));
    for (const s of index.stories) made.set(`${lang}/story/${s.id}/`, story(index, lang, s));
    if (lang === "fa") for (const [part, list] of Object.entries(index.parts)) {
      const text = json(`data/book/${part}.json`);
      list.forEach((s, i) => made.set(`fa/read/${s.id}/`, section(index, s, numbered(text[i]))));
    }
  }
  return made;
}
export const sitemap = (addresses) => `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${["", ...addresses].map((a) => `  <url><loc>${SITE}${a}</loc></url>`).join("\n")}
</urlset>
`;

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const folder = process.argv[2];
  if (!folder) { console.error("Name the folder: node assets/tools/site/make.mjs FOLDER"); process.exit(1); }
  const made = pages();
  for (const [address, html] of made) {
    const file = join(folder, address, "index.html");
    mkdirSync(dirname(file), { recursive: true });
    writeFileSync(file, html);
  }
  writeFileSync(join(folder, "sitemap.xml"), sitemap(made.keys()));
  console.log(`${made.size} pages and sitemap.xml`);
}
