// Tests of the pages for search engines (assets/tools/site/make.mjs). Run with:  cd assets && npm test
import { test } from "node:test";
import assert from "node:assert/strict";
import { existsSync, readFileSync } from "node:fs";
import { SITE, pages, sitemap } from "../tools/site/make.mjs";

const web = new URL("../../web/", import.meta.url);
const made = pages();
const read = (path) => JSON.parse(readFileSync(new URL(path, web), "utf8"));

test("every story, book and section has a page, and the sitemap names them all", () => {
  assert.equal(made.size, 2 * (1 + 5 + 47) + 378);
  const named = [...sitemap(made.keys()).matchAll(/<loc>(.*?)<\/loc>/g)].map((m) => m[1]);
  assert.deepEqual(named, [SITE, ...[...made.keys()].map((a) => SITE + a)]);
});

test("each page has a title and a description of its own, and names its own address", () => {
  const titles = new Set(), descriptions = new Map();
  for (const [address, html] of made) {
    const title = /<title>(.*?)<\/title>/.exec(html)[1], description = /<meta name="description" content="(.*?)">/.exec(html)[1];
    assert.ok(!titles.has(title), `${address}: ${title}`);
    titles.add(title);
    assert.ok(description.length > 40, address);
    assert.ok(!descriptions.has(description), `${address} and ${descriptions.get(description)}: ${description}`);
    descriptions.set(description, address);
    assert.ok(html.includes(`<link rel="canonical" href="${SITE}${address}">`), address);
    assert.equal(html.match(/<h1/g).length, 1, address);
    assert.doesNotMatch(html, /undefined|\[object|NaN/, address);
  }
});

test("the text itself stands in the pages", () => {
  for (const lang of ["fa", "en"]) for (const [id, [, text]] of Object.entries(read(`data/stories/${lang}.json`))) assert.equal(made.get(`${lang}/story/${id}/`).split('class="tale">')[1].split("</div>")[0].match(/<p>/g).length, text.length, id);
  for (const [part, list] of Object.entries(read("data/index.json").parts)) list.forEach(([, , size], i) => assert.equal(made.get(`fa/read/${part}${i + 1}/`).split('class="poem persian">')[1].match(/class="couplet"/g).length, size));
});

test("every link and picture leads to something that is there", () => {
  const app = /^\.\/$|^(\.\/)?#\/(|(story|read|pictures)(\/[\w-]+)?(\/p\d+)?|makhzan|khosrow|layli|haft|eskandar)$/;
  for (const [address, html] of made) {
    const base = /<base href="(.*?)">/.exec(html)[1];
    assert.equal(new URL(base, SITE + address).href, SITE, address);
    for (const [, to] of html.matchAll(/(?:href|src)="(.*?)"/g)) {
      if (to === base || app.test(to)) continue;
      const [file, place] = to.replace(SITE, "").split("#");
      if (/^https:/.test(file)) continue;
      assert.ok(made.has(file) || (file && !file.endsWith("/") && existsSync(new URL(file, web))), `${address}: ${to}`);
      if (place) assert.ok(made.get(file).includes(`id="${place}"`), `${address}: ${to}`);
    }
  }
});

test("the two languages of a page name each other", () => {
  for (const [address, html] of made) {
    const named = [...html.matchAll(/rel="alternate" hreflang="(..)" href="(.*?)"/g)].map((m) => m[2].replace(SITE, ""));
    assert.deepEqual(named, address.startsWith("fa/read/") ? [] : ["fa", "en"].map((l) => l + address.slice(2)), address);
  }
});
