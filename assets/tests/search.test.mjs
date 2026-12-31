// Tests for web/js/search.js and web/js/pages.js. Run with:  cd assets && npm test
import { test } from "node:test";
import assert from "node:assert/strict";
import { plain, matcher, searchPart } from "../../web/js/search.js";
import { onPage, pagesOf, sectionPages, pageOfCouplet, blocksOnPage, COUPLETS } from "../../web/js/pages.js";
import { numbered } from "../../web/js/data.js";
import { stride, storyOfDay } from "../../web/js/views.js";

test("Persian letters, vowel signs and half-spaces are compared in one form", () => {
  assert.equal(plain("كيخسرو"), plain("کیخسرو"));
  assert.equal(plain("می‌رود"), plain("میرود"));
  assert.ok(matcher("ترک شیرین")("تُرکِ شیرین"));
  assert.ok(!matcher("  ")("هر چه"));
});

test("other spellings of the names find the titles", () => {
  assert.ok(matcher("Layla")("Layli and Majnun"));
  assert.ok(matcher("khusraw shireen")("Khosrow and Shirin"));
  assert.ok(matcher("Iskandar")("The mirror of Alexander"));
});

test("a couplet is found by words of both halves; headings are not counted", () => {
  const sections = [[["الف", "ب"]], ["عنوان", ["دلِ من", "جانِ تو"]]];
  assert.deepEqual(searchPart("k", sections, "دل جان"), [{ id: "k2", number: 1, verse: ["دلِ من", "جانِ تو"] }]);
  assert.deepEqual(searchPart("k", sections, "عنوان"), []);
});

test("a list is cut into pages without losing anything", () => {
  const list = Array.from({ length: 50 }, (_, i) => i);
  assert.equal(pagesOf(50, 24), 3);
  assert.deepEqual([1, 2, 3].flatMap((n) => onPage(list, n, 24)), list);
});

test("every couplet of a long section stands on the page that its address leads to", () => {
  for (const size of [1, 49, 50, 62, 63, 112, 113, 520]) {
    const blocks = numbered(Array.from({ length: size }, () => ["", ""]).flatMap((c, i) => (i % 20 === 10 ? ["heading", c] : [c])));
    const pages = Array.from({ length: sectionPages(size) }, (_, i) => blocksOnPage(blocks, i + 1, size));
    assert.deepEqual(pages.flat(), blocks);
    pages.forEach((page, i) => {
      assert.ok(page.length && page.at(-1).number, "a page does not end with a heading");
      for (const b of page) if (b.number) assert.equal(pageOfCouplet(b.number, size), i + 1);
      assert.ok(page.filter((b) => b.number).length <= COUPLETS + 12);
    });
  }
});

test("every scene has its day", () => {
  const list = Array.from({ length: 47 }, (_, i) => i);
  assert.equal(new Set(list.map((d) => storyOfDay(list, new Date(2027, 0, 1 + d)))).size, 47);
  assert.equal(stride(7, 49), 8);
});
