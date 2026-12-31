// views.js — makes the HTML of each page. Nothing here changes the page by itself: main.js does.
import { WORDS, LANGUAGES } from "./words.js";
import { esc, num } from "./html.js";
import { BOOKS, DOMES } from "./data.js";
import { icon } from "./player.js";
import { PER_PAGE, pagesOf, onPage, sectionPages, blocksOnPage } from "./pages.js";

const REPO = "https://github.com/jmazyar/Nizami";
const IDS = Object.keys(BOOKS);
/** The scene whose picture stands for each book. */
const FACES = { makhzan: "sages", khosrow: "wedding", layli: "school", haft: "yellow", eskandar: "nushabeh" };
const line = '<div class="line" aria-hidden="true"></div>';

export function header({ lang, page }) {
  const t = WORDS[lang];
  const link = (name, text) => `<a href="#/${name}"${page === name ? ' aria-current="page"' : ""}>${text}</a>`;
  return `<a class="brand" href="#/"><img src="icons/mark-96.png" alt="" width="44" height="44"><strong>${t.name}</strong></a>
<nav aria-label="${t.name}">${IDS.map((b) => link(b, t.short[b])).join("")}${link("stories", t.stories)}${link("pictures", t.gallery)}${link("search", t.search)}</nav>
<select id="language" aria-label="${t.language}">${Object.entries(LANGUAGES).map(([id, name]) => `<option value="${id}" lang="${id}"${id === lang ? " selected" : ""}>${name}</option>`).join("")}</select>`;
}

/** A credit whose details show when it is clicked. */
const credit = (name, details) => `<details class="credit"><summary>${name}</summary><p>${details}</p></details>`;
export function footer({ lang }) {
  const t = WORDS[lang];
  return `<span>${t.by}</span>${credit(t.text, t.textBy)}${credit(t.dictionary, t.dictionaryBy)}${credit(t.simpleText, t.simpleBy)}${credit(t.pictures, t.picturesBy)}${credit(t.voice, t.voiceBy)}<a href="${REPO}">GitHub</a><a href="https://github.com/sponsors/jmazyar">${t.sponsor}</a>`;
}

export const couplet = ([a, b], attributes = "") => `<p class="couplet"${attributes}><span>${esc(a)}</span> <span>${esc(b)}</span></p>`;
export const verses = (list) => `<div class="persian" dir="rtl" lang="fa">${list.map((v) => couplet(v)).join("")}</div>`;

/** The small picture of a scene; where no old page is known, the pattern of its book. */
export function small(story, index, more = ' loading="lazy"') {
  const picture = index.pictures[story.id];
  return picture ? `<img src="img/story/${story.id}-small.webp" alt="" width="420" height="${Math.round(420 * picture.size[1] / picture.size[0])}"${more}>` : '<span class="no-picture"></span>';
}
const storyCard = (story, index, lang) => `<a class="card" data-book="${story.book}" href="#/story/${story.id}">${small(story, index)}<small>${WORDS[lang].short[story.book]}</small><strong>${esc(story.title)}</strong></a>`;

/** The button that tells a scene aloud, or all scenes of a list (see player.js, which also changes it). */
const listen = (id, label, more = "") => `<button type="button" class="button gold listen" data-listen="${id}" data-label="${label}"${more}><span>${icon("play")} ${label}</span></button>`;

const divisor = (a, b) => (b ? divisor(b, a % b) : a);
/** A step of at least `from` that has no common divisor with `length`, so that going on by it every item has its turn. */
export const stride = (from, length) => (divisor(from, length) === 1 ? from : stride(from + 1, length));
/** The verse of a day: the same for everyone, and another one each day. */
export const storyOfDay = (stories, date = new Date()) => stories[(Math.floor(Date.UTC(date.getFullYear(), date.getMonth(), date.getDate()) / 864e5) * stride(7, stories.length)) % stories.length];
export function daily(story, lang) {
  const t = WORDS[lang];
  return `<h2>${t.daily}</h2>${verses(story.verse)}${story.meaning ? `<p class="meaning-of">${esc(story.meaning)}</p>` : ""}
<p class="buttons"><a class="button gold" href="#/story/${story.id}">${esc(story.title)}</a><button type="button" class="button line-button" data-another="${story.id}">${t.another}</button></p>`;
}

const FAMOUS = ["owls", "bisotun", "horse", "gazelles", "khavarnaq", "fitna", "mirror", "water"];
export function home({ index, lang, today }) {
  const t = WORDS[lang];
  const story = (id) => index.stories.find((s) => s.id === id);
  return `<section class="hero"><div class="hero-text"><h1>${t.title}</h1><p>${t.sub}</p></div>
<div class="arches">${IDS.map((b) => `<a class="arch" data-book="${b}" href="#/${b}"><span class="niche">${small({ id: FACES[b] }, index, "")}</span><strong>${t.books[b][0]}</strong></a>`).join("")}</div>
<div class="buttons"><a class="button gold" href="#/stories">${t.start}</a>${listen(index.stories[0].id, t.listenAll, ' data-only=""')}<button type="button" class="button line-button" data-install>${t.install}</button></div></section>
<section class="daily" id="daily" aria-live="polite">${daily(today, lang)}</section>
<section class="paper"><h2>${t.famous}</h2><div class="cards">${FAMOUS.map((id) => storyCard(story(id), index, lang)).join("")}</div>
<p class="after"><a class="button main" href="#/stories">${t.allStories} (${num(index.stories.length, lang)})</a></p></section>
<section class="paper"><h2>${t.booksTitle}</h2><p class="intro">${t.booksText}</p><ul class="books">${IDS.map((b) => `<li data-book="${b}"><a href="#/${b}"><h3>${t.books[b][0]}</h3><p>${t.books[b][1]}</p><small>${bookSize(index, b, lang)}</small></a></li>`).join("")}</ul></section>
<section class="offline"><div><h2>${t.offTitle}</h2><p>${t.offText}</p></div><div class="buttons"><button type="button" class="button gold" data-install>${t.install}</button></div></section>`;
}
export function bookSize(index, book, lang) {
  const list = BOOKS[book].flatMap((p) => index.parts[p]);
  return WORDS[lang].size(num(list.length, lang), num(list.reduce((n, s) => n + s.size, 0), lang));
}

const filter = (page, now, items) => `<p class="filter">${items.map(([id, text]) => `<a href="#/${page}${id ? `/${id}` : ""}"${id === now ? ' aria-current="true"' : ""}>${text}</a>`).join("")}</p>`;

/** The address of one page of a list; the first one has no number. */
const pageAddress = (base, at) => `#/${base}${at > 1 ? `/${at}` : ""}`;
/** A row of numbers, one for each of `links` = [[address, name], …]. More than MANY stand in one row that moves sideways, as all do on a phone. */
const MANY = 60;
const numbers = (links, now, lang) => `<span class="numbers${links.length > MANY ? " many" : ""}">${links.map(([href, name], i) => `<a href="${href}" title="${esc(name)}" aria-label="${esc(name)}"${i === now ? ' aria-current="page"' : ""}>${num(i + 1, lang)}</a>`).join("")}</span>`;
const pageNumbers = (last, at, base, lang) => numbers(Array.from({ length: last }, (_, i) => [pageAddress(base, i + 1), `${WORDS[lang].page} ${num(i + 1, lang)}`]), at - 1, lang);
/** The links to all pages of a long list. Swiping follows them too (see swipe.js). */
function pager(length, at, base, lang) {
  const t = WORDS[lang], last = pagesOf(length, PER_PAGE);
  if (last === 1) return "";
  const step = (n, name, way) => (n >= 1 && n <= last ? `<a class="step" data-turn="${way}" href="${pageAddress(base, n)}">${name}</a>` : "");
  return `<nav class="pager" aria-label="${t.pages}">${step(at - 1, t.prev, "prev")}${pageNumbers(last, at, base, lang)}${step(at + 1, t.next, "next")}</nav>`;
}
/** The two large links to the page before and the page after: [address, small text, title]. */
export const steps = (before, after) => `${before ? `<a class="button main-line" data-turn="prev" href="${before[0]}"><small>${before[1]}</small>${esc(before[2])}</a>` : "<span></span>"}${after ? `<a class="button main" data-turn="next" href="${after[0]}"><small>${after[1]}</small>${esc(after[2])}</a>` : ""}`;

/** One page of the scenes, of all books or of one; nothing if there is no such page. */
export function stories({ index, lang, only, at }) {
  const t = WORDS[lang];
  const list = index.stories.filter((s) => !only || s.book === only);
  if (at > pagesOf(list.length, PER_PAGE)) return null;
  const here = onPage(list, at, PER_PAGE);
  return `<section class="paper full"${only ? ` data-book="${only}"` : ""}><h1>${t.stories}</h1><p class="intro">${t.storiesText}</p><p class="buttons">${listen(list[0].id, t.listenAll, ` data-only="${only}"`)}</p>${filter("stories", only, [["", t.all], ...IDS.map((b) => [b, t.short[b]])])}
${IDS.filter((b) => here.some((s) => s.book === b)).map((b) => `<section class="of-book" data-book="${b}"><h2><a href="#/${b}">${t.books[b][0]}</a></h2><div class="cards small">${here.filter((s) => s.book === b).map((s) => storyCard(s, index, lang)).join("")}</div></section>`).join("")}${pager(list.length, at, only ? `stories/${only}` : "stories", lang)}</section>`;
}

/** A book: what it is, its scenes, and one page of its sections. The two parts of the Eskandarnameh follow each other. */
export function book({ index, lang, id, at }) {
  const t = WORDS[lang];
  const list = BOOKS[id].flatMap((p) => index.parts[p]);
  if (at > pagesOf(list.length, PER_PAGE)) return null;
  const here = onPage(list, at, PER_PAGE), mine = index.stories.filter((s) => s.book === id);
  const item = (s) => `<li value="${s.number}"><a href="#/read/${s.id}"${DOMES[s.id] ? ` data-dome="${DOMES[s.id]}"` : ""}><span>${esc(s.title)}</span><small>${t.couplets(num(s.size, lang))}</small></a></li>`;
  return `<div class="ground" data-book="${id}"><section class="folio"><header><h1>${t.books[id][0]}</h1>${lang === "fa" ? "" : `<p class="t-fa" lang="fa" dir="rtl">${WORDS.fa.books[id][0]}</p>`}</header>
${at === 1 ? `<p class="intro">${t.books[id][1]}</p><p class="intro">${t.about[id]}</p><p class="size">${bookSize(index, id, lang)}</p>
<h2>${t.stories}</h2><div class="cards small">${mine.slice(0, 6).map((s) => storyCard(s, index, lang)).join("")}</div>${mine.length > 6 ? `<p class="after"><a class="button main" href="#/stories/${id}">${t.allStories} (${num(mine.length, lang)})</a></p>` : ""}${line}` : ""}
<h2>${t.sections}</h2>
${BOOKS[id].filter((p) => here.some((s) => s.part === p)).map((p) => `${t.parts[p] ? `<h3>${t.parts[p]}</h3>` : ""}<ol class="sections">${here.filter((s) => s.part === p).map(item).join("")}</ol>`).join("")}${pager(list.length, at, id, lang)}</section></div>`;
}

export const fromPage = (c, lang) => `${WORDS[lang].pictureFrom} <span lang="en" dir="ltr"><a href="${esc(c.url)}" rel="noopener">${esc(c.title)}</a>, ${[c.date, c.place, c.licence].filter(Boolean).map(esc).join(", ")}</span>`;
const painting = (p, more = "") => `<img class="painting"${more} src="${p.file}.webp" alt="${esc(p.story.title)}" width="${p.size[0]}" height="${p.size[1]}">`;
const smallPainting = (p, alt = "") => `<img src="${p.file}-small.webp" alt="${esc(alt)}" width="420" height="${Math.round(420 * p.size[1] / p.size[0])}" loading="lazy">`;

/** The paintings of a scene, small: the one that is pointed at or touched is shown large (see showPainting). */
const choice = (list, lang) => `<div class="others" role="group" aria-label="${WORDS[lang].otherPaintings}">${list.map((p, i) => `<button type="button" data-painting="${p.id}" aria-pressed="${!i}" aria-label="${WORDS[lang].showPainting} ${num(i + 1, lang)}">${smallPainting(p)}</button>`).join("")}</div>`;
/** Shows another painting of the scene in the place of the large one, once it is loaded. */
export function showPainting(button, p, lang) {
  const figure = button.closest("figure"), large = figure.querySelector(".painting"), next = new Image();
  for (const b of figure.querySelectorAll("[data-painting]")) b.setAttribute("aria-pressed", b === button);
  const show = () => {
    if (button.getAttribute("aria-pressed") !== "true") return; // another one was chosen meanwhile
    large.src = next.src;
    large.parentElement.href = `#/pictures/${p.id}`;
    figure.querySelector("figcaption").innerHTML = fromPage(p, lang);
  };
  next.src = `${p.file}.webp`;
  next.decode().then(show, () => { /* not loaded: the one before stays */ });
}

/** A scene in simple words, with Nizami's couplets. */
export function story({ index, story: s, lang }) {
  const t = WORDS[lang], i = index.stories.indexOf(s), same = index.stories.filter((x) => x.book === s.book);
  const link = (x, name) => x && [`#/story/${x.id}`, name, x.title];
  const paintings = index.paintings.filter((p) => p.story === s), [first] = paintings;
  const dome = DOMES[s.place] === s.id ? ` data-dome="${s.id}"` : "";
  return `<div class="reader${first ? "" : " alone"}" data-book="${s.book}"${dome}>
${first ? `<figure${paintings.length > 1 ? ' class="several"' : ""}><a href="#/pictures/${first.id}">${painting(first, paintings.length > 1 ? ` style="aspect-ratio: ${first.size.join(" / ")}"` : "")}</a>${paintings.length > 1 ? choice(paintings, lang) : ""}<figcaption>${fromPage(first, lang)}</figcaption></figure>` : ""}
<article class="folio"><p class="where"><a href="#/${s.book}">${t.books[s.book][0]}</a></p><h1>${esc(s.title)}</h1>
<p class="buttons told">${listen(s.id, `${t.listen} (${t.minutes(num(Math.max(1, Math.round(s.seconds / 60)), lang))})`)}</p>
<div class="tale">${s.text.map((p) => `<p>${esc(p)}</p>`).join("")}</div>
<section class="quote"><h2>${t.verse}</h2>${verses(s.verse)}${s.meaning ? `<p class="meaning-of">${esc(s.meaning)}</p>` : ""}<p class="buttons"><a class="button main" href="#/read/${s.verseAt}">${t.versePlace}</a></p></section>
<p class="source">${t.simpleNote}</p>
<nav class="turn"><p>${t.books[s.book][0]}</p>${numbers(same.map((x) => [`#/story/${x.id}`, x.title]), same.indexOf(s), lang)}${steps(link(index.stories[i - 1], t.prevStory), link(index.stories[i + 1], t.nextStory))}</nav><p class="swipe-hint">${t.swipe}</p></article></div>`;
}

/** One page of a section of a book, or nothing if there is no such page. */
export function section({ index, section: s, blocks, lang, at }) {
  const t = WORDS[lang], list = index.parts[s.part], last = sectionPages(s.size);
  if (at > last) return null;
  const all = BOOKS[s.book].flatMap((p) => index.parts[p]), i = all.indexOf(s);
  const base = `read/${s.id}`, before = all[i - 1], after = all[i + 1];
  const prev = at > 1 ? [pageAddress(base, at - 1), t.prevPage, s.title] : before && [pageAddress(`read/${before.id}`, sectionPages(before.size)), t.prev, before.title];
  const next = at < last ? [pageAddress(base, at + 1), t.nextPage, s.title] : after && [`#/read/${after.id}`, t.next, after.title];
  const here = blocksOnPage(blocks, at, s.size), told = index.stories.filter((x) => x.section === s);
  const pages = last > 1 ? `<nav class="pages" aria-label="${t.pages}">${pageNumbers(last, at, base, lang)}</nav>` : "";
  const name = `${t.books[s.book][0]}${t.parts[s.part] ? `${t.comma} ${t.parts[s.part]}` : ""}`;
  return `<div class="reader in-book" data-book="${s.book}"${DOMES[s.id] ? ` data-dome="${DOMES[s.id]}"` : ""}>
<aside><h2><a href="#/${s.book}">${name}</a></h2><ol>${list.map((x) => `<li value="${x.number}"><a href="#/read/${x.id}"${x === s ? ' aria-current="page"' : ""}>${num(x.number, lang)}. ${esc(x.title)}</a></li>`).join("")}</ol></aside>
<article class="folio"><p class="where"><a href="#/${s.book}${i >= PER_PAGE ? `/${Math.floor(i / PER_PAGE) + 1}` : ""}">${name}</a> <span>${num(s.number, lang)} ${t.of} ${num(list.length, lang)}</span></p>
<header><h1>${esc(s.title)}</h1>${lang === "fa" ? "" : `<p class="t-fa" lang="fa" dir="rtl">${esc(s.fa)}</p>`}</header>${pages}
${at === 1 ? told.map((x) => `<a class="belongs" href="#/story/${x.id}">${small(x, index)}<span>${t.told}<strong>${esc(x.title)}</strong></span></a>`).join("") : ""}
<p class="word-hint">${lang === "fa" ? "" : `${t.onlyPersian} `}${t.wordHint}</p>
<div class="poem persian" dir="rtl" lang="fa">${here.map((b) => (b.heading ? `<h2>${esc(b.heading)}</h2>` : couplet(b.verse, ` id="p${b.number}"`))).join("")}</div>${pages}${line}
<nav class="turn"><p>${name}</p>${numbers(list.map((x) => [`#/read/${x.id}`, x.title]), s.number - 1, lang)}${steps(prev, next)}</nav><p class="swipe-hint">${t.swipe}</p></article></div>`;
}

const pictured = (index, only) => index.paintings.filter((p) => !only || p.story.book === only);
/** One page of the gallery, or nothing if there is no such page. */
export function pictures({ index, lang, only, at }) {
  const t = WORDS[lang], list = pictured(index, only);
  if (at > pagesOf(list.length, PER_PAGE)) return null;
  return `<section class="gallery-page"><h1>${t.gallery}</h1><p class="intro">${t.galleryText}</p>${filter("pictures", only, [["", t.all], ...IDS.map((b) => [b, t.short[b]])])}
<div class="gallery">${onPage(list, at, PER_PAGE).map((p) => `<a href="#/pictures/${p.id}">${smallPainting(p)}<span>${esc(p.story.title)}</span></a>`).join("")}</div>${pager(list.length, at, only ? `pictures/${only}` : "pictures", lang)}</section>`;
}
/** One picture, as large as the screen allows. */
export function picture({ index, painting: p, lang }) {
  const t = WORDS[lang], list = pictured(index), at = list.indexOf(p), s = p.story;
  const link = (x, name) => x && [`#/pictures/${x.id}`, name, x.story.title];
  return `<section class="viewer"><p class="where"><a href="${pageAddress("pictures", Math.floor(at / PER_PAGE) + 1)}">${t.gallery}</a> <span>${num(at + 1, lang)} ${t.of} ${num(list.length, lang)}</span></p>
<figure>${painting(p)}<figcaption><h1>${esc(s.title)}</h1><p>${fromPage(p, lang)}</p><p class="buttons"><a class="button gold" href="#/story/${s.id}">${t.readStory}</a></p></figcaption></figure>
<nav class="turn">${numbers(list.map((x) => [`#/pictures/${x.id}`, x.story.title]), at, lang)}${steps(link(list[at - 1], t.prev), link(list[at + 1], t.next))}</nav></section>`;
}

const EXAMPLES = ["عشق", "پیکر", "شبدیز", "مخزن", "صورتگر"]; // words of Nizami for the dictionary
export function search({ lang, query }) {
  const t = WORDS[lang];
  return `<section class="paper full"><h1>${t.searchTitle}</h1><form id="search" role="search"><label for="q">${t.searchLabel}</label><div class="search-row"><input id="q" type="search" dir="auto" autocomplete="off" value="${esc(query)}"><button class="button main">${t.searchGo}</button></div></form><div id="explained"></div><p id="status" role="status"></p><div id="results"></div>
<details class="moein"${query ? "" : " open"}><summary><h2>${t.moeinTitle}</h2></summary>${t.moeinText.map((p) => `<p>${p}</p>`).join("")}
<p>${t.moeinTry} ${EXAMPLES.map((w) => `<a lang="fa" href="#/search/${encodeURIComponent(w)}">${w}</a>`).join(" ")}</p></details></section>`;
}
export const titleResults = (items, lang) => `<h2>${WORDS[lang].titles}</h2><ul class="found">${items.map((i) => `<li><a href="${i.href}">${i.book ? `<small>${i.book}</small>` : ""}${esc(i.title)}</a></li>`).join("")}</ul>`;
export const verseResults = (items, lang) => `<h2>${WORDS[lang].inBooks}</h2><ul class="found">${items.map((r) => `<li><a href="#/read/${r.id}/p${r.number}"><small>${WORDS[lang].short[r.section.book]}${WORDS[lang].comma} ${esc(r.section.title)}</small><span class="hit" lang="fa" dir="rtl">${r.verse.map((h) => `<span>${esc(h)}</span>`).join(" ")}</span></a></li>`).join("")}</ul>`;

/** The meaning of the word that is searched, with other words that begin like it. */
export function meaningCard(html, more, lang) {
  const t = WORDS[lang];
  const links = more.slice(0, 60).map((w) => `<a lang="fa" href="#/search/${encodeURIComponent(w)}">${esc(w)}</a>`).join(" ");
  return `<section class="meaning"><h2>${t.meaning}</h2>${html}${more.length ? `<details class="more-words"><summary>${t.moreWords(num(more.length, lang))}</summary><p dir="rtl">${links}</p></details>` : ""}</section>`;
}

export const message = (text, retry) => `<section class="paper full"><p>${text}</p>${retry ? `<p><button type="button" class="button main" data-retry>${retry}</button></p>` : ""}</section>`;

/** The window for installing: a button where the browser can do it (`ready`), otherwise how it is done by hand. */
export function installHelp(lang, ready) {
  const t = WORDS[lang];
  return `<h2>${t.helpTitle}</h2>${ready ? `<p>${t.offText}</p><p><button type="button" class="button gold" data-install>${t.install}</button></p>` : `<ul>${t.help.map((x) => `<li>${x}</li>`).join("")}</ul>`}<form method="dialog"><button class="button main">${t.close}</button></form>`;
}
