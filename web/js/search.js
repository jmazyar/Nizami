// search.js — finds words in the five books, in Persian, and in the titles, in Persian or English.

/** Text in the form it is compared in: no accents or vowel marks, one form of each Persian letter, no half-spaces. */
export function plain(text) {
  return text
    .normalize("NFD")
    .replace(/[\u0300-\u036f\u064b-\u065f\u0670\u0640]/g, "")
    .replace(/[آأإٱ]/g, "ا")
    .replace(/[يىئ]/g, "ی")
    .replace(/ك/g, "ک")
    .replace(/[ؤ]/g, "و")
    .replace(/[ۀة\u06d5]/g, "ه")
    .replace(/[\u200b-\u200f]/g, "")
    .replace(/[’‘'ʼ]/g, "")
    .toLowerCase()
    .replace(/[^\p{L}\p{N}]+/gu, " ")
    .trim();
}

/** Other spellings of names, and the one that the titles have. */
const SPELLINGS = {
  layla: "layli", laila: "layli", leila: "layli", leyli: "layli", leili: "layli", majnoon: "majnun", khusraw: "khosrow", khusrau: "khosrow", khosro: "khosrow", khosrau: "khosrow", chosroes: "khosrow",
  shireen: "shirin", ferhad: "farhad", eskandar: "alexander", iskandar: "alexander", sikandar: "alexander", dara: "darius", nushirvan: "anushirvan", bistun: "bisotun", behistun: "bisotun", fitnah: "fitna", simnar: "sennimar", nushaba: "nushabeh", gonbad: "dome", pavilion: "dome",
};

/** A test for one query: whether every word of it begins a word of a text (or its other spelling does, or its parts at a half-space, written apart). */
export function matcher(query) {
  const wanted = query.split(/\s+/).flatMap((typed) => plain(typed).split(" ").filter(Boolean)
    .map((w) => [w, SPELLINGS[w], typed.includes("\u200c") && plain(typed.replaceAll("\u200c", " "))].filter(Boolean).map((form) => ` ${form}`)));
  return (text) => {
    if (!wanted.length) return false;
    const padded = ` ${plain(text)}`;
    return wanted.every((forms) => forms.some((form) => padded.includes(form)));
  };
}

/** The couplets of one part that hold every word: [{ id, number, verse }], such as id "k57", number 3. */
export function searchPart(part, sections, query) {
  const test = matcher(query), found = [];
  sections.forEach((blocks, i) => {
    let number = 0;
    for (const block of blocks) if (typeof block !== "string") { number++; if (test(block.join(" "))) found.push({ id: `${part}${i + 1}`, number, verse: block }); }
  });
  return found;
}
