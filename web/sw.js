// sw.js — the service worker: lets the app open without internet (offline mode).
//
// While developing ("dev"): network first, so you always get the newest files; offline,
// the last saved copy. Published: its saved copy first, so it opens at once.
// The publish workflow replaces "dev" with the number of its run, which is new each time.
const VERSION = "dev";
const CACHE = `nizami-${VERSION}`;
/** Whether a cache is an older version of this app. Other apps on the same address (such as jmazyar.github.io) keep theirs in the same place. */
const isOlder = (name) => name.startsWith("nizami-") && name !== CACHE;

const FILES = [
  "./",
  "index.html",
  "manifest.webmanifest",
  "css/style.css",
  "css/fonts.css",
  "js/main.js",
  "js/views.js",
  "js/pages.js",
  "js/player.js",
  "js/words.js",
  "js/words/en.js",
  "js/words/fa.js",
  "js/html.js",
  "js/data.js",
  "js/swipe.js",
  "js/search.js",
  "js/dictionary.js",
  "icons/mark-96.png",
  "icons/icon-192.png",
  "icons/icon-512.png",
  "icons/maskable-512.png",
  "img/pattern/dome.svg",
  "img/pattern/eskandar.svg",
  "img/pattern/haft.svg",
  "img/pattern/khosrow.svg",
  "img/pattern/layli.svg",
  "img/pattern/line.svg",
  "img/pattern/makhzan.svg",
  "fonts/alegreya-400-latin.woff2",
  "fonts/alegreya-400i-latin.woff2",
  "fonts/alegreyasans-400-latin.woff2",
  "fonts/alegreyasans-700-latin.woff2",
  "fonts/notonastaliqurdu-400-arabic.woff2",
  "fonts/vazirmatn-400-arabic.woff2",
  "data/index.json",
  "data/pictures.json",
  "voice/fa.json",
  "voice/en.json",
  "data/dictionary.json",
  "data/moein.json",
  "data/stories/en.json",
  "data/stories/fa.json",
  "data/book/m.json",
  "data/book/k.json",
  "data/book/l.json",
  "data/book/h.json",
  "data/book/s.json",
  "data/book/q.json",
];
// The scenes that have a picture, in two sizes. The other paintings (img/more/) and the recordings (voice/) are large: each is kept once it was seen or heard.
const PICTURES = [
  "animals", "battle", "bisotun", "black", "castle", "contest", "crown", "dara", "dragon", "fitna", "gazelles", "grave",
  "green", "hermit", "horse", "jesus", "kaaba", "khavarnaq", "layli-death", "mirror", "mother", "nushabeh", "owls",
  "painters", "palms", "philosophers", "portrait", "red", "sages", "sandal", "sanjar", "school", "shepherd", "songs",
  "spring", "tent", "tomb", "turquoise", "water", "wedding", "white", "yellow",
];
FILES.push(...PICTURES.flatMap((n) => [`img/story/${n}.webp`, `img/story/${n}-small.webp`]));

// On a very slow connection, the saved copy is used after this long instead of waiting on.
const NETWORK_WAIT_MS = 3000;

self.addEventListener("install", (event) => {
  // Straight from the server, not from the browser's own (possibly older) copies.
  event.waitUntil(saveAll());
  self.skipWaiting();
});

/** Saves all files of this version. What is there already, from an attempt that failed or unchanged from an older version, is not loaded again. */
async function saveAll() {
  const cache = await caches.open(CACHE);
  const older = await Promise.all((await caches.keys()).filter(isOlder).map((k) => caches.open(k)));
  // The SHA-1 sum of every file, written by the publish workflow. Without it everything is loaded.
  const sums = await fetch("files.json", { cache: "reload" }).then((r) => (r.ok ? r.json() : {})).catch(() => ({}));
  const done = await Promise.allSettled(FILES.map(async (file) => {
    if (await cache.match(file)) return;
    if (sums[file]) {
      for (const old of older) {
        const copy = await old.match(file);
        if (copy && (await sha1(copy.clone())) === sums[file]) return cache.put(file, copy);
      }
    }
    await cache.add(new Request(file, { cache: "reload" }));
  }));
  // The recordings that were heard and the other paintings that were seen are taken along, if they have not changed.
  for (const old of older) for (const request of await old.keys()) {
    const file = request.url.slice(new URL("./", location.href).href.length);
    if (!sums[file] || await cache.match(file)) continue;
    const copy = await old.match(request);
    if ((await sha1(copy.clone())) === sums[file]) await cache.put(file, copy).catch(() => {});
  }
  const failed = done.find((x) => x.status === "rejected");
  if (failed) throw failed.reason; // the browser tries again later, and goes on from here
}
const isRecording = (address) => /\.mp3(\?|$)/.test(address);
const sha1 = async (response) => [...new Uint8Array(await crypto.subtle.digest("SHA-1", await response.arrayBuffer()))].map((b) => b.toString(16).padStart(2, "0")).join("");

self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches.keys().then((keys) => Promise.all(keys.filter(isOlder).map((k) => caches.delete(k))))
  );
  self.clients.claim();
});

self.addEventListener("fetch", (event) => {
  const { origin } = new URL(event.request.url);
  if (event.request.method !== "GET" || origin !== location.origin) return;
  event.respondWith(isRecording(event.request.url) ? recording(event) : answer(event));
});

const answer = (event) => (VERSION === "dev" ? networkFirst(event) : savedFirst(event));

/** A recording. Players ask for a part of it: the whole is loaded and kept, and that part is cut from it (some browsers play nothing otherwise). */
async function recording(event) {
  const whole = await answer({ request: new Request(event.request.url.replace(/\?.*/, "")), waitUntil: (promise) => event.waitUntil(promise) });
  const range = /^bytes=(\d+)-(\d*)$/.exec(event.request.headers.get("range") ?? "");
  if (!range || whole.status !== 200) return whole;
  const sound = await whole.blob(), from = Number(range[1]), to = Math.min(range[2] ? Number(range[2]) : Infinity, sound.size - 1);
  if (from > to) return new Response(null, { status: 416, headers: { "Content-Range": `bytes */${sound.size}` } });
  return new Response(sound.slice(from, to + 1), { status: 206, headers: { "Content-Type": "audio/mpeg", "Content-Length": to - from + 1, "Content-Range": `bytes ${from}-${to}/${sound.size}`, "Accept-Ranges": "bytes" } });
}

/** The copy saved by this version. */
const saved = async (request) => (await caches.open(CACHE)).match(request, { ignoreSearch: true });

/** The saved copy of this version; the network for anything not saved. */
async function savedFirst(event) {
  return (await saved(event.request)) ?? networkFirst(event);
}

/** Loads a file and keeps a copy; no room for the copy is no error. */
async function load(event) {
  const response = await fetch(event.request);
  if (response.ok) {
    const copy = response.clone();
    event.waitUntil(caches.open(CACHE).then((cache) => cache.put(event.request, copy)).catch(() => {}));
  }
  return response;
}

/** The newest file from the network; the saved copy when offline, or when the network is very slow. */
async function networkFirst(event) {
  const { request } = event;
  const network = load(event);
  event.waitUntil(network.catch(() => {})); // also when the saved copy is used meanwhile
  network.catch(() => {}); // a failure after the saved copy was used is no error
  try {
    const slow = new Promise((resolve) => setTimeout(resolve, NETWORK_WAIT_MS));
    const first = await Promise.race([network, slow]); // undefined when the network is slow
    if (first) return first;
    return (await saved(request)) ?? (await network); // nothing saved: keep waiting for the network
  } catch {
    return (await saved(request)) ?? Response.error(); // offline
  }
}
