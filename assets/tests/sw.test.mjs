// Tests for web/sw.js — the files kept for offline use. Run with:  cd assets && npm test
// A file the app needs but sw.js does not list is silently missing offline.
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync, readdirSync, existsSync } from "node:fs";
import vm from "node:vm";
import { createHash } from "node:crypto";

const web = new URL("../../web/", import.meta.url);
const source = readFileSync(new URL("sw.js", web), "utf8");

/** The FILES list, as sw.js itself makes it. */
const files = new Set(vm.runInNewContext(`${source}\nFILES`, { self: { addEventListener() {} } }));
const filesIn = (dir, ext) => readdirSync(new URL(dir, web)).filter((f) => ext.test(f)).map((f) => `${dir}${f}`);

test("every file sw.js lists exists", () => {
  for (const file of files) if (file !== "./") assert.ok(existsSync(new URL(file, web)), `sw.js lists ${file}, which is not in web/`);
});

test("every file the app loads is kept for offline use", () => {
  const needed = [
    "index.html", "manifest.webmanifest",
    ...filesIn("js/", /\.js$/), ...filesIn("js/words/", /\.js$/), ...filesIn("data/", /\.json$/), ...filesIn("data/book/", /\.json$/), ...filesIn("data/stories/", /\.json$/), ...filesIn("voice/", /\.json$/), ...filesIn("css/", /\.css$/), ...filesIn("fonts/", /\.woff2$/),
    ...filesIn("icons/", /\.(svg|png)$/), ...filesIn("img/pattern/", /\.svg$/), ...filesIn("img/story/", /\.webp$/),
  ];
  assert.deepEqual(needed.filter((f) => !files.has(f)), [], "add these to FILES in web/sw.js");
});

test("the page asks early for the files that every page needs, and only for files that exist", () => {
  const early = [...readFileSync(new URL("index.html", web), "utf8").matchAll(/rel="(?:modulepreload|preload)"[^>]* href="([^"]+)"/g)].map((m) => m[1]);
  assert.deepEqual(early.filter((f) => !files.has(f)), []);
  assert.deepEqual([...files].filter((f) => f.endsWith(".js") && f !== "js/main.js" && !early.includes(f)), [], "add these to index.html");
});

test("the published app answers from its saved files, without the network", async () => {
  const listeners = {}, asked = [];
  const saved = { match: async (request) => (request.url.endsWith("/js/main.js") ? "saved" : undefined), put: async () => {} };
  vm.runInNewContext(source.replace('VERSION = "dev"', 'VERSION = "123"'), {
    self: { addEventListener: (name, f) => { listeners[name] = f; } }, location: { origin: "https://x" }, URL, Response, setTimeout: (f, ms) => setTimeout(f, ms).unref(),
    caches: { open: async () => saved }, fetch: async (request) => { asked.push(request.url); return new Response("new"); },
  });
  const ask = (path) => new Promise((resolve) => listeners.fetch({ request: { method: "GET", url: `https://x/${path}` }, waitUntil() {}, respondWith: resolve }));
  assert.equal(await ask("js/main.js"), "saved");
  assert.deepEqual(asked, []);
  assert.equal(await (await ask("js/other.js")).text(), "new");
  assert.deepEqual(asked, ["https://x/js/other.js"]);
});

test("a recording is kept whole, and players get the part they ask for", async () => {
  const listeners = {}, kept = new Map();
  const cache = { match: async (request) => kept.get(request.url)?.clone(), put: async (request, copy) => { kept.set(request.url, copy); } };
  let asked = 0;
  vm.runInNewContext(source.replace('VERSION = "dev"', 'VERSION = "123"'), {
    self: { addEventListener: (name, f) => { listeners[name] = f; } }, location: { origin: "https://x" }, URL, Request, Response, setTimeout: (f, ms) => setTimeout(f, ms).unref(),
    caches: { open: async () => cache }, fetch: async (request) => { asked++; assert.equal(request.headers.get("range"), null); return new Response("0123456789"); },
  });
  const ask = (range) => new Promise((resolve) => listeners.fetch({ request: new Request("https://x/voice/fa/owls.mp3?kept", { headers: range ? { range } : {} }), waitUntil() {}, respondWith: resolve }));
  const part = await ask("bytes=2-4");
  assert.equal(part.status, 206);
  assert.equal(part.headers.get("content-range"), "bytes 2-4/10");
  assert.equal(await part.text(), "234");
  assert.equal(await (await ask("bytes=7-")).text(), "789");
  assert.equal((await ask("bytes=10-")).status, 416);
  assert.equal(await (await ask()).text(), "0123456789");
  assert.equal(asked, 1);
  assert.deepEqual([...kept.keys()], ["https://x/voice/fa/owls.mp3"]);
});

test("a new version takes along what was heard and seen, if it is still the same", async () => {
  const listeners = {}, stores = new Map(), sum = (text) => createHash("sha1").update(text).digest("hex");
  const name = (request) => (typeof request === "string" ? request : request.url).replace("https://x/", "");
  const open = async (id) => {
    if (!stores.has(id)) stores.set(id, new Map());
    const store = stores.get(id);
    return { match: async (r) => store.get(name(r))?.clone(), put: async (r, copy) => { store.set(name(r), copy); }, add: async (r) => { store.set(name(r), new Response("new")); }, keys: async () => [...store.keys()].map((k) => ({ url: `https://x/${k}` })) };
  };
  const old = await open("nizami-1"), kept = ["voice/fa/owls.mp3", "img/more/owls-2.webp"], gone = ["img/more/changed-2.webp", "fa/story/owls/"];
  for (const file of [...kept, ...gone]) await old.put(file, new Response(file));
  const sums = { ...Object.fromEntries(kept.map((file) => [file, sum(file)])), [gone[0]]: "another" };
  class Asked { constructor(file) { this.url = `https://x/${file}`; } }
  vm.runInNewContext(source.replace('VERSION = "dev"', 'VERSION = "2"'), {
    self: { addEventListener: (event, f) => { listeners[event] = f; }, skipWaiting() {} }, location: { origin: "https://x", href: "https://x/sw.js" }, URL, Request: Asked, Response, crypto, Uint8Array,
    caches: { open, keys: async () => [...stores.keys()] }, fetch: async () => Response.json(sums),
  });
  await new Promise((resolve, reject) => listeners.install({ waitUntil: (saving) => saving.then(resolve, reject) }));
  const now = stores.get("nizami-2");
  assert.deepEqual([...kept, ...gone].filter((file) => now.has(file)), kept);
});

test("the publish workflow can write its number into sw.js", () => {
  assert.match(source, /^const VERSION = "dev";/m);
});
