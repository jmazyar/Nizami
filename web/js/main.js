// main.js — starts the app: reads the address, shows the page for it, and answers clicks.
//
// Addresses:  #/  #/khosrow  #/khosrow/2 (page 2 of its sections)  #/read/h26  #/read/h26/3 (its page 3)  #/read/h26/p117 (its couplet 117)
//             #/stories  #/stories/2  #/stories/haft  #/story/owls  #/pictures  #/pictures/2  #/pictures/haft  #/pictures/owls
//             #/search/words  #/install  #/install/en (its window in English)
import { WORDS } from "./words.js";
import { BOOKS, loadIndex, loadNames, loadDictionary, loadMoein, loadPart, loadSection } from "./data.js";
import { matcher, searchPart } from "./search.js";
import { num } from "./html.js";
import * as views from "./views.js";
import { pageOfCouplet } from "./pages.js";
import { playerIn } from "./player.js";
import { turnPagesIn } from "./swipe.js";
import { explainWordsIn, lookUp, lookUpComplete, meanings } from "./dictionary.js";

const $ = (selector) => document.querySelector(selector);
const main = $("#main");

/** Settings kept in this browser. Reading works without them, for example in a private window. */
const saved = {
  get(key) { try { return JSON.parse(localStorage.getItem(`nizami.${key}`)); } catch { return null; } },
  set(key, value) { try { localStorage.setItem(`nizami.${key}`, JSON.stringify(value)); } catch { /* not kept */ } },
};
const state = {
  lang: Object.hasOwn(WORDS, saved.get("lang") ?? "") ? saved.get("lang") : "fa", // Persian is the main language of the app
};
let turn = 0; // counts page changes, so a slow page never replaces a newer one
let shown; // the page on the screen
let daily; // the scene whose verse is on the first page
let installPrompt;
const player = playerIn($("#player"), saved);
const closeMeaning = explainWordsIn(main, $("#meaning"), () => state.lang);

function route() {
  const [page = "", id = "", more = ""] = location.hash.replace(/^#\/?/, "").split("/");
  let text = id;
  try { text = decodeURIComponent(id); } catch { /* a broken address: used as it is */ }
  const number = /^[1-9]\d{0,3}$/;
  if (page !== "read" && page !== "search" && number.test(id) && !more) return { page, id: "", more: "", at: Number(id) };
  return number.test(more) ? { page, id: text, more: "", at: Number(more) } : { page, id: text, more, at: 1 };
}

/** Shows the page of the current address. With keepPlace, the page stays scrolled where it is (language changed). */
async function show({ keepPlace = false } = {}) {
  const mine = ++turn;
  closeMeaning();
  const { page, id, more, at } = route();
  const back = keepPlace ? { y: scrollY } : history.state?.place; // reached again with Back or Forward, or loaded again
  const { lang } = state;
  const t = WORDS[lang];
  document.documentElement.lang = lang;
  document.documentElement.dir = lang === "fa" ? "rtl" : "ltr";
  $("#skip").textContent = t.skip;
  const typed = keepPlace && $("#q")?.value;
  const waiting = setTimeout(() => { if (mine === turn && !keepPlace) main.innerHTML = views.message(t.loading); }, 250);
  let html, title = t.name, after, tab = page;
  try {
    const index = await loadIndex(lang);
    if (mine !== turn) return;
    const isBook = (x) => Object.hasOwn(BOOKS, x);
    if (page === "" || page === "install") { daily = daily ? index.stories.find((s) => s.id === daily.id) : views.storyOfDay(index.stories); html = views.home({ index, lang, today: daily }); if (page) { tab = ""; after = () => offerInstall(id); } }
    else if (isBook(page) && !id) { html = views.book({ index, lang, id: page, at }); title = t.books[page][0]; }
    else if (page === "stories" && !more && (!id || isBook(id))) { html = views.stories({ index, lang, only: id, at }); title = t.stories; }
    else if (page === "pictures" && !more && (!id || isBook(id))) { html = views.pictures({ index, lang, only: id, at }); title = t.gallery; }
    else if (page === "pictures" && !more) {
      const painting = index.paintings.find((p) => p.id === id);
      if (painting) { html = views.picture({ index, painting, lang }); title = painting.story.title; }
    }
    else if (page === "search") { html = views.search({ lang, query: id }); title = t.searchTitle; after = () => runSearch(index, id, mine).then(() => { if (back && mine === turn && scrollY < back.y) scrollTo(0, back.y); }); }
    else if (page === "story" && !more) {
      const story = index.stories.find((s) => s.id === id);
      tab = "stories";
      if (story) { html = views.story({ index, story, lang }); title = story.title; }
    } else if (page === "read") {
      const section = index.sectionAt.get(id), n = Number(/^p([1-9]\d*)$/.exec(more)?.[1]);
      if (section && (!more || n <= section.size)) {
        tab = section.book;
        html = views.section({ index, section, blocks: await loadSection(section), lang, at: n ? pageOfCouplet(n, section.size) : at });
        title = section.title;
        after = () => { const now = $("aside [aria-current]"); if (now) now.closest("aside").scrollTop = now.offsetTop - 160; };
      }
    }
    if (!html) { html = views.message(t.missing); title = t.name; after = undefined; }
  } catch (error) {
    console.error(error);
    html = views.message(t.failed, t.retry);
  }
  clearTimeout(waiting);
  if (mine !== turn) return;
  $("#top").innerHTML = views.header({ lang, page: tab });
  $("#foot").innerHTML = views.footer({ lang });
  $("#top [aria-current]")?.scrollIntoView({ block: "nearest", inline: "center" });
  main.innerHTML = html;
  document.title = title === t.name ? t.siteTitle : `${title} · ${t.name}`;
  if (shown !== undefined && !keepPlace) main.focus({ preventScroll: true });
  shown = page;
  after?.();
  player.pageShown(lang);
  if (typed) $("#q").value = typed;
  const target = page === "read" && more && !keepPlace ? document.getElementById(more) : null;
  target?.classList.add("target");
  for (const now of main.querySelectorAll(":is(.filter, .numbers) [aria-current]")) now.scrollIntoView({ block: "nearest", inline: "center" }); // on a phone these rows are wider than the screen
  if (back) scrollTo(0, back.y);
  else if (target) target.scrollIntoView({ block: "center" });
  else scrollTo(0, 0);
}

// The place is kept with the page in the browser's history, for coming back to it.
const rememberPlace = () => { try { history.replaceState({ place: { y: scrollY } }, ""); } catch { /* too often: the one before stays */ } };
let scrolled;
addEventListener("scroll", () => { clearTimeout(scrolled); const mine = turn; scrolled = setTimeout(() => { if (mine === turn) rememberPlace(); }, 200); }, { passive: true });

const MOST = 200; // results shown
async function runSearch(index, query, mine) {
  const t = WORDS[state.lang];
  if (!query.trim()) { $("#q").focus(); return; }
  const status = $("#status");
  status.textContent = t.searching;
  const test = matcher(query), lang = state.lang;
  const explained = explain(query, mine); // beside the search: the complete dictionary is large, the books do not wait for it
  try {
    const [name, ...parts] = await Promise.all([loadNames(Object.keys(WORDS)), ...Object.keys(index.parts).map(async (part) => [part, await loadPart(part)])]);
    if (mine !== turn) return;
    const named = [
      ...Object.keys(BOOKS).filter((b) => test(Object.values(WORDS).map((w) => w.books[b][0]).join(" "))).map((b) => ({ href: `#/${b}`, title: t.books[b][0] })),
      ...index.stories.filter((s) => test(name(s.id))).map((s) => ({ href: `#/story/${s.id}`, title: s.title, book: t.stories })),
      ...index.sections.filter((s) => test(`${s.en} ${s.fa}`)).map((s) => ({ href: `#/read/${s.id}`, title: s.title, book: t.short[s.book] })),
    ];
    const found = parts.flatMap(([part, sections]) => searchPart(part, sections, query));
    const list = found.slice(0, MOST).map((r) => ({ ...r, section: index.sectionAt.get(r.id) }));
    status.textContent = t.found(num(named.length + list.length, lang), found.length > MOST);
    $("#results").innerHTML = (named.length ? views.titleResults(named, lang) : "") + (list.length ? views.verseResults(list, lang) : "");
    if (!list.length && !/[\u0600-\u06ff]/.test(query)) $("#results").insertAdjacentHTML("beforeend", `<p>${t.searchPersian}</p>`);
  } catch (error) {
    console.error(error);
    if (mine === turn) status.textContent = t.failed;
  }
  await explained;
}

/** Shows the meaning of the word that is searched, above the places in the books. */
async function explain(query, mine) {
  const words = query.trim();
  if (!/^[\u0600-\u06ff\u200c\s]+$/.test(words)) return;
  try {
    const [ofBooks, moein] = await Promise.all([loadDictionary(), loadMoein()]);
    if (mine !== turn) return;
    const found = lookUpComplete(moein, words, lookUp(ofBooks, words));
    if (!found.name && !found.words.length && !found.more.length && /\s/.test(words)) return; // several words are no word to explain
    $("#explained").innerHTML = views.meaningCard(meanings(found, state.lang), found.more, state.lang);
  } catch (error) {
    console.error(error);
    if (mine === turn) $("#explained").innerHTML = `<p>${WORDS[state.lang].failed}</p>`;
  }
}

document.addEventListener("click", async (event) => {
  if (event.target.closest("a[href^='#']")) rememberPlace();
  const button = event.target.closest("button, #skip");
  for (const open of document.querySelectorAll(".credit[open]")) if (!open.contains(event.target)) open.open = false;
  if (!button) return;
  if (button.id === "skip") { event.preventDefault(); main.focus(); main.scrollIntoView(); return; }
  const { another } = button.dataset;
  if (another) {
    const { stories } = await loadIndex(state.lang);
    daily = stories[(stories.findIndex((s) => s.id === another) + views.stride(17, stories.length)) % stories.length];
    $("#daily").innerHTML = views.daily(daily, state.lang);
    $("[data-another]").focus({ preventScroll: true });
  } else if ("retry" in button.dataset) show();
  else if ("install" in button.dataset) install();
  else if (button.dataset.listen) {
    const { stories } = await loadIndex(state.lang), { listen: id, only } = button.dataset, all = only !== undefined;
    player.listen(all && only ? stories.filter((s) => s.book === only) : stories, state.lang, { id, all });
  }
});
// The small paintings beside a story: the mouse over one, a touch or the keyboard shows it large.
for (const name of ["mouseover", "focusin", "click"]) main.addEventListener(name, async ({ target }) => {
  const button = target.closest("[data-painting]");
  if (!button || button.getAttribute("aria-pressed") === "true") return;
  const { lang } = state, { paintings } = await loadIndex(lang);
  views.showPainting(button, paintings.find((p) => p.id === button.dataset.painting), lang);
});
document.addEventListener("change", async ({ target }) => {
  if (target.id !== "language") return;
  state.lang = target.value;
  saved.set("lang", state.lang);
  await show({ keepPlace: true });
  $("#language").focus({ preventScroll: true });
});
document.addEventListener("submit", (event) => {
  if (event.target.id !== "search") return;
  event.preventDefault();
  const to = `#/search/${encodeURIComponent($("#q").value.trim())}`;
  if (location.hash === to) show();
  else location.hash = to;
});

async function install() {
  if (installPrompt) {
    const prompt = installPrompt;
    installPrompt = null; // the browser lets it be used once
    $("#install-help").close();
    prompt.prompt();
    return;
  }
  installWindow();
}
function installWindow(lang = state.lang) {
  const dialog = $("#install-help");
  dialog.lang = lang;
  dialog.dir = lang === "fa" ? "rtl" : "ltr";
  dialog.innerHTML = views.installHelp(lang, Boolean(installPrompt));
  if (!dialog.open) dialog.showModal();
}
/** The address #/install, for links from elsewhere: the first page with the window for installing, in the language of the app or the one named. (No page may install itself without a click.) */
function offerInstall(lang) {
  history.replaceState(history.state, "", "#/"); // not again when the page is loaded again
  if (!document.documentElement.classList.contains("installed")) installWindow(Object.hasOwn(WORDS, lang) ? lang : undefined);
}
addEventListener("beforeinstallprompt", (event) => {
  event.preventDefault();
  installPrompt = event;
  document.documentElement.classList.remove("installed"); // the browser offers it only while the app is not installed: it was removed
  saved.set("installed", false);
  if ($("#install-help").open) installWindow($("#install-help").lang); // now with the button
});
// Once the app is installed, neither it nor the page in the browser offers to install it (style.css hides it).
const installed = () => {
  document.documentElement.classList.add("installed");
  saved.set("installed", true); // the browser's own window knows it from this
  navigator.storage?.persist?.().catch(() => {}); // asks the browser not to clear the saved files when space is short
};
const asApp = matchMedia("(display-mode: standalone), (display-mode: minimal-ui), (display-mode: fullscreen), (display-mode: window-controls-overlay)");
if (saved.get("installed") || (asApp.matches && !document.fullscreenElement) || navigator.standalone) installed(); // navigator.standalone: iPhone and iPad
navigator.getInstalledRelatedApps?.().then((apps) => { if (apps.length) installed(); }).catch(() => {}); // Chrome: also when it was installed long ago
addEventListener("appinstalled", installed);
let renewed = false; // a newer version has been saved: it is used from the next page on, but no story is cut off
addEventListener("hashchange", () => { if (renewed && !player.playing) return location.reload(); if (/^#(\/|$)/.test(location.hash) || !location.hash) show(); });

turnPagesIn(main);
history.scrollRestoration = "manual";
show();
// Offline use: the files are kept by a service worker (sw.js).
if ("serviceWorker" in navigator) {
  const worker = navigator.serviceWorker;
  let had = Boolean(worker.controller); // the first one is no newer version
  const register = () => worker.register("sw.js").then((registration) => {
    // An installed app can stay open for days: it looks for a newer version whenever it is taken up again.
    document.addEventListener("visibilitychange", () => { if (document.visibilityState === "visible") registration.update().catch(() => { /* offline */ }); });
  }).catch(() => { /* works without, but only online */ });
  document.readyState === "complete" ? register() : addEventListener("load", register, { once: true }); // what the page itself needs comes first
  worker.addEventListener("controllerchange", () => {
    renewed = had;
    had = true;
  });
}
