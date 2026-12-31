// pages.js — long lists and long sections in pages.

export const PER_PAGE = 24; // titles or pictures on one page: full rows of 2, 3, 4 or 6
export const COUPLETS = 50; // of a long section on one page

export const pagesOf = (length, size) => Math.max(1, Math.ceil(length / size));
export const onPage = (list, at, size) => list.slice((at - 1) * size, at * size);
/** How many pages a section with this many couplets has. A short rest stays with the page before it. */
export const sectionPages = (couplets) => Math.max(1, Math.ceil((couplets - 12) / COUPLETS));
/** The page of a section on which a couplet stands. */
export const pageOfCouplet = (n, couplets) => Math.min(sectionPages(couplets), Math.ceil(n / COUPLETS));
/** The blocks (see data.js) on one page of a section. A heading stands with the couplet after it. */
export function blocksOnPage(blocks, at, couplets) {
  let next = couplets + 1;
  const place = blocks.map((b) => b.number);
  for (let i = place.length - 1; i >= 0; i--) place[i] === undefined ? (place[i] = next) : (next = place[i]);
  return blocks.filter((_, i) => pageOfCouplet(Math.min(place[i], couplets), couplets) === at);
}
