// data.js — the five books and their scenes.
//
// data/index.json       { parts: { m: [[fa, en, couplets], …], … },
//                         stories: [[id, section, address of its couplets, [[half, half], …]], …] }
// data/book/PART.json   the sections of one part, each a list of couplets [half, half]; a string is a heading between them
// data/stories/xx.json  the scenes in simple words in one language: { id: [title, [paragraph, …], meaning of the couplets (English only)] }
// data/pictures.json    the manuscript pages that the pictures are from: { id: { title, date, place, licence, url, size } }; `of`: another painting of that scene
// voice/xx.json         how long each scene lasts when it is told aloud, in seconds; its recording is voice/xx/ID.mp3 (see player.js)
// data/dictionary.json  the meaning of the words of the books, in Persian (see dictionary.js)
// data/moein.json       the complete Moein dictionary, for the search page
//
// A section is "k57": the 57th of Khosrow and Shirin. The Eskandarnameh has two parts, s and q.

/** The books by the names of their pages, with their parts. */
export const BOOKS = { makhzan: ["m"], khosrow: ["k"], layli: ["l"], haft: ["h"], eskandar: ["s", "q"] };
export const bookOf = (id) => Object.keys(BOOKS).find((b) => BOOKS[b].includes(id[0]));
/** The seven tales of the Haft Peykar, each in the colour of its dome. */
export const DOMES = { h26: "black", h27: "yellow", h28: "green", h29: "red", h30: "turquoise", h31: "sandal", h32: "white" };

const files = new Map();
/** A file, loaded once. */
function json(path, options) {
  if (!files.has(path)) {
    const loading = fetch(path, options).then((response) => {
      if (!response.ok) throw new Error(`${path}: ${response.status}`);
      return response.json();
    });
    loading.catch(() => files.delete(path)); // so that trying again really tries again
    files.set(path, loading);
  }
  return files.get(path);
}

let index;
export function connect(data) {
  const parts = Object.fromEntries(Object.entries(data.parts).map(([part, list]) => [part, list.map(([fa, en, size], i) => ({ id: `${part}${i + 1}`, number: i + 1, part, book: bookOf(part), fa, en, size }))]));
  const sections = Object.values(parts).flat();
  const sectionAt = new Map(sections.map((s) => [s.id, s]));
  const stories = data.stories.map(([id, place, verseAt, verse]) => ({ id, place, verseAt, verse, book: bookOf(place), section: sectionAt.get(place) }));
  return { parts, sections, sectionAt, stories };
}

/** The index in one language: every section and scene has a `title`; scenes also have `text`, `meaning`, `picture` and `seconds`. */
export async function loadIndex(lang) {
  const [data, texts, pictures, seconds] = await Promise.all([json("data/index.json"), json(`data/stories/${lang}.json`), json("data/pictures.json"), json(`voice/${lang}.json`)]);
  index ??= connect(data);
  index.pictures = pictures;
  // every painting in the order of the scenes: first the one that stands for the scene, then the others of it
  index.paintings = index.stories.flatMap((story) => Object.entries(pictures).filter(([id, p]) => id === story.id || p.of === story.id).map(([id, p]) => ({ id, story, file: `img/${p.of ? "more" : "story"}/${id}`, ...p })));
  for (const s of index.sections) s.title = s[lang];
  for (const s of index.stories) {
    [s.title, s.text, s.meaning] = texts[s.id];
    s.picture = pictures[s.id];
    s.seconds = seconds[s.id];
  }
  return index;
}

/** The titles of the scenes in every language, for the search. */
export async function loadNames(languages) {
  const all = await Promise.all(languages.map((l) => json(`data/stories/${l}.json`)));
  return (id) => all.map((texts) => texts[id][0]).join(" ");
}

export const loadPart = (part) => json(`data/book/${part}.json`);
/** The text of a section: [{ number, verse: [half, half] } or { heading }, …]. Couplets are counted from 1. */
export async function loadSection({ part, number }) {
  return numbered((await loadPart(part))[number - 1]);
}
export function numbered(blocks) {
  let n = 0;
  return blocks.map((b) => (typeof b === "string" ? { heading: b } : { number: ++n, verse: b }));
}

/** The meaning of the words of the five books (see dictionary.js). */
export const loadDictionary = () => json("data/dictionary.json");
/** The complete dictionary: [[headword, vowels, kind, [meaning, …]], …]. */
export const loadMoein = () => json("data/moein.json", { priority: "low" }); // 4 MB: after everything else
