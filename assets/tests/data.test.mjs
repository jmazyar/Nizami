// Tests of the five books, the scenes, the pictures, the recordings and the dictionary. Run with:  cd assets && npm test
import { test } from "node:test";
import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { readFileSync, readdirSync, existsSync, statSync } from "node:fs";
import { WORDS } from "../../web/js/words.js";
import { plain } from "../../web/js/search.js";
import { BOOKS, DOMES, connect } from "../../web/js/data.js";
import { lookUp, lookUpComplete } from "../../web/js/dictionary.js";

const web = new URL("../../web/", import.meta.url);
const json = (path) => JSON.parse(readFileSync(new URL(path, web), "utf8"));
const index = connect(json("data/index.json"));
const text = Object.fromEntries(Object.values(BOOKS).flat().map((p) => [p, json(`data/book/${p}.json`)]));
const told = { fa: json("data/stories/fa.json"), en: json("data/stories/en.json") };
const couplets = (id) => text[id[0]][Number(id.slice(1)) - 1].filter(Array.isArray);

test("every section of the five books is there, with a title in both languages", () => {
  assert.deepEqual(Object.fromEntries(Object.entries(text).map(([p, s]) => [p, s.length])), { m: 60, k: 121, l: 46, h: 38, s: 63, q: 50 });
  assert.equal(index.sections.length, 378);
  for (const s of index.sections) {
    assert.equal(couplets(s.id).length, s.size, s.id);
    assert.match(s.fa, /^[\u0600-\u06ff\u200c\s():«»-]+$/, s.id);
    assert.ok(s.en && !/[\u0600-\u06ff]/.test(s.en), s.id);
  }
});

test("every couplet has two halves", () => {
  for (const [part, sections] of Object.entries(text)) sections.forEach((s, i) => { for (const c of s) if (Array.isArray(c)) assert.ok(c.length === 2 && c.every((h) => /[\u0600-\u06ff]/.test(h) && !/[A-Za-z]/.test(h)), `${part}${i + 1}: ${c}`); });
});

test("the books begin as they should", () => {
  const begins = { m1: "بسم الله الرحمن الرحیم", k1: "خداوندا در توفیق بگشای", l1: "ای نام تو بهترین سرآغاز", h1: "ای جهان دیده بود خویش از تو", s1: "خدایا جهان پادشایی تو راست", q1: "خرد هر کجا گنجی آرد پدید" };
  for (const [id, words] of Object.entries(begins)) assert.equal(plain(couplets(id)[0][0]).replaceAll(" ", ""), plain(words).replaceAll(" ", ""), id);
});

test("every scene is told in both languages, and its couplets stand where its link leads", () => {
  const ids = index.stories.map((s) => s.id);
  assert.equal(new Set(ids).size, ids.length);
  for (const texts of Object.values(told)) assert.deepEqual(Object.keys(texts), ids);
  for (const s of index.stories) {
    const [fa, en] = [told.fa[s.id], told.en[s.id]];
    assert.ok(s.section, s.id);
    assert.equal(fa[1].length, en[1].length, `${s.id}: as many paragraphs`);
    assert.ok(![en[0], ...en[1], en[2]].some((x) => !x || /[\u0600-\u06ff]/.test(x)), s.id);
    assert.ok([fa[0], ...fa[1]].every((x) => x && !/[A-Za-z]/.test(x)), s.id);
    const [section, number] = s.verseAt.split("/p");
    assert.deepEqual(s.verse[0], couplets(section)[number - 1], s.id);
  }
  for (const book of Object.keys(BOOKS)) assert.ok(index.stories.filter((s) => s.book === book).length >= 6, book);
});

test("each of the seven domes has its tale", () => {
  for (const [section, colour] of Object.entries(DOMES)) assert.equal(index.stories.find((s) => s.id === colour).place, section);
});

test("every picture has a source that may be used, and both of its sizes", () => {
  const pictures = json("data/pictures.json");
  for (const [id, p] of Object.entries(pictures)) {
    assert.ok(index.stories.some((s) => s.id === (p.of ?? id)), id);
    assert.equal(id.replace(/-\d+$/, ""), p.of ?? id);
    assert.match(p.url, /^https:\/\/(commons\.wikimedia\.org\/wiki\/File:|art\.thewalters\.org\/|www\.metmuseum\.org\/)/, id);
    assert.match(p.licence, /Public domain|CC0/i, id);
    for (const file of [`${id}.webp`, `${id}-small.webp`]) assert.ok(existsSync(new URL(`img/${p.of ? "more" : "story"}/${file}`, web)), file);
  }
});

const recorded = JSON.parse(readFileSync(new URL("../tools/voice/recorded.json", import.meta.url), "utf8"));
for (const lang of ["fa", "en"]) {
  test(`every scene is told aloud in ${lang}, with the words of today`, () => {
    const seconds = json(`voice/${lang}.json`);
    assert.deepEqual(Object.keys(seconds).sort(), Object.keys(told[lang]).sort());
    for (const [id, [, text]] of Object.entries(told[lang])) {
      const sum = createHash("sha1").update(text.join("\n")).digest("hex").slice(0, 12);
      assert.equal(recorded[lang][id], sum, `${id}: record it again with assets/tools/voice/speak.py ${lang}`);
      const { size } = statSync(new URL(`voice/${lang}/${id}.mp3`, web)); // 40 kbit in a second
      assert.ok(Math.abs(size / 5000 - seconds[id]) < 1.5, `${id}: ${size / 5000} seconds`);
      const speed = text.join(" ").length / seconds[id];
      assert.ok(speed > 7 && speed < 22, `${id}: ${speed} letters in a second`);
    }
    assert.equal(readdirSync(new URL(`voice/${lang}/`, web)).length, Object.keys(seconds).length, "a recording without a scene");
  });
}

test("both languages have every word of the interface", () => {
  const keys = (o, at = "") => Object.entries(o).flatMap(([k, v]) => (v && typeof v === "object" && !Array.isArray(v) ? keys(v, `${at}${k}.`) : [at + k])).sort();
  assert.deepEqual(Object.keys(WORDS), ["fa", "en"]);
  assert.deepEqual(keys(WORDS.fa), keys(WORDS.en));
});

const dictionary = json("data/dictionary.json");
test("the dictionary explains nearly every word of the books", () => {
  const words = Object.values(text).flat(3).join(" ").split(/[^\u0621-\u065f\u0670-\u06d3\u200c]+/).filter((w) => plain(w).length > 1);
  const unknown = words.filter((w) => { const f = lookUp(dictionary, w); return !f.name && !f.words.length; });
  assert.ok(unknown.length / words.length < 0.01, `${unknown.length} of ${words.length}: ${unknown.slice(0, 20).join(" ")}`);
});

test("names are known as names, and the complete Moein dictionary is there", () => {
  for (const name of ["شیرین", "فرهاد", "مجنون", "بهرام", "سکندر", "شاپور"]) assert.ok(lookUp(dictionary, name).name, name);
  const moein = json("data/moein.json");
  assert.ok(moein.length > 35000);
  assert.ok(lookUpComplete(moein, "گنبد", lookUp(dictionary, "گنبد")).words.length);
});
