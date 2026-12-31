// Browser tests of the app. Run with:  cd assets && npm test
import { test, before, after, afterEach } from "node:test";
import assert from "node:assert/strict";
import { chromium } from "playwright";
import { startServer } from "../serve.mjs";

let server, browser, url, page, errors;
before(async () => {
  server = await startServer(0); // any free port
  url = `http://127.0.0.1:${server.address().port}/`;
  browser = await chromium.launch();
});
after(async () => { await browser?.close(); server?.close(); });
async function open(hash = "", { lang, ...options } = {}) {
  page = await browser.newPage({ viewport: { width: 1280, height: 900 }, ...options });
  page.setDefaultTimeout(10000);
  errors = [];
  page.on("pageerror", (e) => errors.push(e.message));
  if (lang) await page.addInitScript((l) => { if (!localStorage.getItem("nizami.lang")) localStorage.setItem("nizami.lang", JSON.stringify(l)); }, lang);
  await page.goto(url + hash);
  await page.waitForSelector("main h1");
}
/** Goes to an address and waits until its page is there. */
async function go(hash) {
  if (await page.evaluate((h) => location.hash === h, hash)) return;
  await page.evaluate((h) => { document.querySelector("main").dataset.old = "1"; document.querySelector("main").firstElementChild.dataset.old = "1"; location.hash = h; }, hash);
  await page.waitForFunction(() => { const first = document.querySelector("main").firstElementChild; return first && !first.dataset.old && document.querySelector("main h1, main .paper p"); });
}
const heading = (text) => page.waitForFunction((x) => document.querySelector("main h1")?.innerText === x, text);
afterEach(async () => { if (page) { await page.context().close(); page = null; assert.deepEqual(errors, []); } });

test("starts in Persian, right to left; English can be chosen and is remembered", async () => {
  await open("", { locale: "en-US" });
  assert.equal(await page.getAttribute("html", "dir"), "rtl");
  assert.equal(await page.locator(".hero h1").innerText(), "پنج گنج نظامی");
  assert.equal(await page.title(), "پنج گنج نظامی | خمسهٔ نظامی گنجوی"); // as in index.html
  assert.deepEqual(await page.locator("#language option").allInnerTexts(), ["فارسی", "English"]);
  await page.selectOption("#language", "en");
  await page.waitForSelector('html[dir="ltr"]');
  await page.reload();
  assert.equal(await page.locator(".hero h1").innerText(), "The five books of Nizami");
});

test("the first page leads to the five books, each with its own pattern", async () => {
  await open();
  assert.equal(await page.locator(".arch").count(), 5);
  const patterns = await page.locator(".arch").evaluateAll((all) => all.map((e) => getComputedStyle(e).backgroundImage));
  assert.equal(new Set(patterns).size, 5);
  const verse = await page.locator("#daily .couplet").first().innerText();
  await page.click("[data-another]");
  await page.waitForFunction((v) => document.querySelector("#daily .couplet").innerText !== v, verse);
  await page.click('.arch[data-book="haft"]');
  await heading("هفت پیکر");
});

test("a book has pages of 24 sections, with numbers, arrow keys and Back", async () => {
  await open("#/khosrow");
  assert.equal(await page.locator(".sections li").count(), 24);
  assert.equal(await page.locator(".pager .numbers a").count(), 6);
  await page.keyboard.press("ArrowLeft"); // a Persian book goes on to the left
  await page.waitForFunction(() => location.hash === "#/khosrow/2" && document.querySelector(".sections li").value === 25);
  await page.click('.pager .numbers a[href="#/khosrow/6"]');
  await page.waitForFunction(() => document.querySelectorAll(".sections li").length === 1);
  await page.goBack();
  await page.waitForFunction(() => document.querySelector(".sections li").value === 25);
  await go("#/khosrow/7");
  assert.match(await page.locator("main").innerText(), /چیزی نیست/);
});

test("the two parts of the Eskandarnameh follow each other", async () => {
  await open("#/eskandar/3", { lang: "en" });
  assert.deepEqual(await page.locator(".folio h3").allInnerTexts(), ["Sharafnameh", "Kheradnameh"]);
  await go("#/read/s63");
  await page.click('[data-turn="next"]');
  await page.waitForFunction(() => location.hash === "#/read/q1");
});

test("a long section has pages; going on leads through them to the next section, and back to its last page", async () => {
  await open("#/read/k54");
  assert.equal(await page.locator(".poem .couplet").count(), 50);
  await page.click('[data-turn="next"]');
  await page.waitForFunction(() => location.hash === "#/read/k54/2" && document.querySelector("#p51"));
  await page.click('[data-turn="next"]');
  await page.waitForFunction(() => location.hash === "#/read/k55" && document.querySelector("#p1"));
  await page.click('[data-turn="prev"]');
  await page.waitForFunction(() => location.hash === "#/read/k54/2" && document.querySelector("#p51"));
  assert.equal(await page.locator(".turn .numbers a").count(), 121);
  assert.ok(await page.locator(".turn .numbers.many").evaluate((e) => e.scrollWidth > e.clientWidth && e.clientHeight < 80)); // one row
});

test("the address of a couplet opens its page and marks it", async () => {
  await open("#/read/h26/p484");
  await page.waitForSelector("#p484.target");
  assert.ok(await page.locator("#p484").evaluate((e) => { const { top, bottom } = e.getBoundingClientRect(); return top > 0 && bottom < innerHeight; }));
  await go("#/read/h26/p9999");
  assert.match(await page.locator("main").innerText(), /چیزی نیست/);
});

test("the seven tales have the colours of their domes", async () => {
  await open("#/read/h26");
  const grounds = new Set();
  for (let n = 26; n <= 32; n++) { await go(`#/read/h${n}`); grounds.add(await page.locator(".reader").evaluate((e) => getComputedStyle(e).backgroundColor)); }
  assert.equal(grounds.size, 7);
});

test("a swipe turns the page in the direction of the language, but not where a row itself moves", async () => {
  await open("#/story/bisotun", { lang: "fa", viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true });
  const touch = await page.context().newCDPSession(page);
  const swipe = async (from, to, y = 500) => {
    // Own times, 20 ms apart: a slow computer must not turn it into a slow finger
    const began = Date.now() / 1000;
    const send = (type, step, x) => touch.send("Input.dispatchTouchEvent", { type, touchPoints: x === undefined ? [] : [{ x, y }], timestamp: began + step * .02 });
    await send("touchStart", 0, from);
    for (let i = 1; i <= 8; i++) await send("touchMove", i, from + (to - from) * i / 8);
    await send("touchEnd", 9);
  };
  const at = (id) => page.waitForFunction((h) => location.hash === `#/story/${h}` && document.querySelector(`.turn [aria-current][href="#/story/${h}"]`), id);
  const order = await page.evaluate(async () => (await (await fetch("data/index.json")).json()).stories.map((s) => s[0]));
  const next = order[order.indexOf("bisotun") + 1];
  await swipe(100, 300);
  await at(next);
  await page.selectOption("#language", "en");
  await page.waitForSelector('html[dir="ltr"]');
  await swipe(100, 300);
  await at("bisotun");
  await page.locator(".turn .numbers").scrollIntoViewIfNeeded();
  const box = await page.locator(".turn .numbers").boundingBox();
  await swipe(300, 100, box.y + 20);
  await page.waitForTimeout(300);
  assert.match(page.url(), /bisotun$/);
});

test("the scenes: pages, one book alone, a scene with its verse in the poem", async () => {
  await open("#/stories", { lang: "en" });
  assert.equal(await page.locator(".card").count(), 24);
  await page.click('.pager [data-turn="next"]');
  await page.waitForFunction(() => document.querySelectorAll(".card").length === 23);
  await go("#/stories/haft");
  assert.equal(await page.locator(".card").count(), 13);
  await page.click('.card[href="#/story/fitna"]');
  await heading("Fitna and the ox");
  assert.match(await page.locator("figcaption a").getAttribute("href"), /^https:\/\/commons\.wikimedia\.org/);
  const verse = await page.locator(".quote .couplet").first().innerText();
  await page.click(".quote .button");
  await page.waitForSelector(".couplet.target");
  assert.equal((await page.locator(".couplet.target").innerText()).replace(/\s+/g, " "), verse.replace(/\s+/g, " "));
});

test("a scene without an old picture has none", async () => {
  await open("#/story/brickmaker");
  assert.equal(await page.locator(".reader img").count(), 0);
  assert.ok((await page.locator(".tale").innerText()).length > 100);
});

const player = {
  title: () => page.locator(".player-title a").innerText(),
  playing: () => page.waitForFunction(() => document.querySelector('[data-player="play"]')?.title === "Pause" && Number(document.querySelector('[data-player="time"]').value) >= 1),
  stopped: () => page.waitForFunction(() => document.querySelector('[data-player="play"]')?.title === "Play"),
  to: (second) => page.locator('[data-player="time"]').evaluate((bar, x) => { bar.value = x; bar.dispatchEvent(new Event("input", { bubbles: true })); bar.dispatchEvent(new Event("change", { bubbles: true })); }, second),
  end: async () => player.to(await page.locator('[data-player="time"]').evaluate((bar) => bar.max - 1)),
};
test("a story told aloud goes on while other pages are read, and can be stopped and moved", async () => {
  await open("#/story/horse", { lang: "en" });
  assert.ok(await page.locator("#player").isHidden());
  await page.click("[data-listen]");
  await player.playing();
  assert.match(await page.locator("[data-listen]").innerText(), /Pause/);
  assert.equal(await page.evaluate(() => navigator.mediaSession.metadata.title), await player.title()); // for the locked screen
  await go("#/khosrow");
  await player.to(20);
  await page.waitForFunction(() => Number(document.querySelector('[data-player="time"]').value) >= 21);
  await page.click('[data-player="play"]');
  await player.stopped();
  await page.selectOption("#language", "fa");
  await page.waitForFunction(() => /[\u0600-\u06ff]/.test(document.querySelector(".player-title").innerText));
  assert.ok(await page.locator('[data-player="time"]').evaluate((bar) => bar.value > 10)); // about the same place in the other language
  await page.click('[data-player="close"]');
  assert.ok(await page.locator("#player").isHidden());
});

test("the other paintings of a story are shown in the place of the large one", async () => {
  await open("#/story/portrait", { lang: "en" });
  const large = page.locator("figure .painting"), small = page.locator("[data-painting]");
  assert.ok(await small.count() > 1);
  assert.equal(await small.first().getAttribute("aria-pressed"), "true");
  const credit = await page.locator("figcaption").innerText();
  await large.evaluate((i) => i.decode());
  const top = await small.nth(1).evaluate((b) => b.getBoundingClientRect().top);
  await small.nth(1).hover();
  await page.waitForFunction(() => /img\/more\/portrait-2\.webp$/.test(document.querySelector("figure .painting").src));
  assert.notEqual(await page.locator("figcaption").innerText(), credit);
  assert.ok(Math.abs(await small.nth(1).evaluate((b) => b.getBoundingClientRect().top) - top) < 2, "the small ones stay under the mouse");
  assert.equal(await page.locator("figure > a").getAttribute("href"), "#/pictures/portrait-2");
  await small.first().focus();
  await page.waitForFunction(() => /img\/story\/portrait\.webp$/.test(document.querySelector("figure .painting").src));
  assert.ok(await large.evaluate((i) => i.naturalWidth > 300));
});

test("a single story stops at its end, also after listening to all", async () => {
  await open("#/stories/layli", { lang: "en" });
  await page.click("[data-listen]");
  await player.playing();
  await go("#/story/horse");
  await page.click("[data-listen]");
  await player.playing();
  const title = await player.title();
  await player.end();
  await player.stopped();
  assert.equal(await player.title(), title);
  await page.click('[data-player="list"]');
  assert.equal(await page.locator('[data-player="after"]').inputValue(), "stop");
});

test("after \"Listen to all\" the next story follows by itself, unless that is turned off", async () => {
  await open("#/stories/layli", { lang: "en" });
  await page.click("[data-listen]");
  await player.playing();
  const first = await player.title();
  assert.ok(await page.locator('[data-player="back"]').isDisabled());
  await player.end();
  await page.waitForFunction((x) => document.querySelector(".player-title a").innerText !== x, first);
  await player.playing();
  const second = await player.title();
  await page.click('[data-player="list"]');
  assert.equal(await page.locator("#player li").count(), await page.locator(".card").count());
  assert.equal(await page.locator('#player [aria-current] span').innerText(), second);
  await page.selectOption('[data-player="speed"]', "1.5");
  await page.selectOption('[data-player="after"]', "stop");
  await player.end();
  await player.stopped();
  assert.equal(await player.title(), second);
  await page.locator("#player li button").first().click();
  await player.playing();
  assert.equal(await player.title(), first);
  await page.click('[data-player="mix"]');
  assert.ok(await page.locator('[data-player="back"]').isDisabled()); // any order begins with this one
});

test("once it is installed, the app is not offered again, also not in the browser", async () => {
  await open("#/");
  assert.ok(await page.locator(".offline").isVisible());
  await page.evaluate(() => dispatchEvent(new Event("appinstalled")));
  assert.ok(await page.locator(".offline").isHidden());
  await page.reload();
  await page.waitForSelector(".offline", { state: "attached" });
  assert.equal(await page.locator("[data-install]:visible, .offline:visible").count(), 0);
});

test("the pictures: pages, one of them large, and on to the next", async () => {
  await open("#/pictures");
  assert.equal(await page.locator(".gallery a").count(), 24);
  await page.click(".gallery a >> nth=0");
  await page.waitForSelector(".viewer .painting");
  const first = page.url();
  await page.keyboard.press("ArrowLeft");
  await page.waitForFunction((u) => location.href !== u, first);
  assert.ok(await page.locator(".viewer .painting").evaluate((i) => i.decode().then(() => i.naturalWidth > 300)));
});

for (const width of [390, 800, 1280]) {
  test(`no verse is broken or cut, and nothing hangs over the side: ${width} pixels`, async () => {
    await open("#/read/m21", { viewport: { width, height: 900 } });
    for (const id of ["m21", "k54", "k50", "l3", "h26", "s25", "q36"]) {
      await go(`#/read/${id}`);
      await page.evaluate(() => document.fonts.ready);
      const broken = await page.evaluate(() => [...document.querySelectorAll(".poem .couplet > span")].filter((e) => {
        const r = document.createRange(); r.selectNodeContents(e);
        const tops = [...r.getClientRects()].map((x) => x.top);
        return Math.max(...tops) - Math.min(...tops) > parseFloat(getComputedStyle(e).fontSize) || e.scrollWidth > e.clientWidth + 1;
      }).map((e) => e.textContent));
      assert.deepEqual(broken, [], id);
      assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), id);
    }
  });
}

for (const lang of ["fa", "en"]) {
  test(`every kind of page in ${lang}: its own words, nothing over the side of a phone`, async () => {
    await open("#/pictures", { lang, viewport: { width: 390, height: 844 } });
    for (const hash of ["#/", "#/makhzan", "#/khosrow/3", "#/layli", "#/haft/2", "#/eskandar/5", "#/stories", "#/stories/layli", "#/story/white", "#/story/city", "#/pictures/2", "#/pictures/eskandar", "#/pictures/dragon", "#/read/q30", "#/search", `#/search/${encodeURIComponent("دل")}`]) {
      await go(hash);
      assert.deepEqual(await page.evaluate(() => [document.documentElement.lang, document.documentElement.dir]), [lang, lang === "fa" ? "rtl" : "ltr"]);
      assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), hash);
      assert.ok(!/undefined|\bNaN\b/.test(await page.locator("body").innerText()), hash);
    }
  });
}

test("a click on a word shows its meaning; Escape or a click outside closes it", async () => {
  await open("#/read/l1");
  await page.evaluate(() => document.fonts.ready);
  const at = await page.locator("#p1 span").first().evaluate((e) => { // ای نام تو بهترین سرآغاز
    const i = e.textContent.indexOf("نام"), r = document.createRange();
    r.setStart(e.firstChild, i); r.setEnd(e.firstChild, i + 3);
    const b = r.getBoundingClientRect(); return [b.x + b.width / 2, b.y + b.height / 2];
  });
  for (const close of [() => page.keyboard.press("Escape"), () => page.mouse.click(640, 20)]) {
    await page.mouse.click(...at);
    await page.waitForSelector("#meaning[open] .entry");
    assert.match(await page.locator("#meaning").innerText(), /نام/);
    await close();
    await page.waitForSelector("#meaning", { state: "hidden" });
  }
});

test("the search finds couplets, titles in both languages, and meanings", async () => {
  await open("#/search");
  await page.fill("#q", "نام تو بهترین سرآغاز");
  await page.keyboard.press("Enter");
  await page.click('#results a[href="#/read/l1/p1"]');
  await page.waitForSelector("#p1.target");
  await go("#/search/Bisotun");
  await page.waitForSelector('#results a[href="#/read/k59"]');
  await go(`#/search/${encodeURIComponent("گنبد")}`);
  await page.waitForSelector(".meaning .entry");
  await page.waitForSelector('#results a[href="#/story/black"]');
});

test("the install link opens the way to install, and a button when the browser can do it", async () => {
  await open("#/install/en");
  const dialog = page.locator("#install-help[open]");
  assert.match(await dialog.innerText(), /Install the app/);
  assert.equal(await page.getAttribute("html", "lang"), "fa"); // the app itself stays in Persian
  assert.equal(await page.evaluate(() => location.hash), "#/");
  await page.evaluate(() => {
    globalThis.asked = 0;
    dispatchEvent(Object.assign(new Event("beforeinstallprompt", { cancelable: true }), { prompt: () => { globalThis.asked++; } }));
  });
  await dialog.locator("[data-install]").click();
  assert.equal(await page.evaluate(() => globalThis.asked), 1);
  await page.click(".hero [data-install]"); // inside the app it is in the language of the app
  assert.match(await dialog.innerText(), /نصب برنامه/);
});

test("it opens without internet after the first visit", async () => {
  await open();
  await page.evaluate(() => navigator.serviceWorker.ready.then(() => {}));
  await page.context().setOffline(true);
  await go("#/read/q50");
  await page.reload();
  await page.waitForSelector(".poem .couplet");
  await page.selectOption("#language", "en");
  await page.waitForSelector('html[lang="en"]');
  await go("#/story/hermit");
  assert.ok(await page.locator(".painting").evaluate((i) => i.decode().then(() => i.naturalWidth > 300)));
  await go(`#/search/${encodeURIComponent("آینه")}`);
  await page.waitForSelector("#explained .entry");
  await page.waitForSelector("#results li");
});
