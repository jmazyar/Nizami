// player.js — the stories told aloud: one player at the bottom of the window. It goes on while other pages are read, and
// when the app is in the background; the phone shows its buttons on the locked screen. "List" opens the stories and the choices:
// what follows a story, any order, the speed, and a time after which it stops.
import { WORDS } from "./words.js";
import { esc, num } from "./html.js";

const SPEEDS = [0.75, 0.9, 1, 1.15, 1.3, 1.5], SLEEP = [0, 15, 30, 60], AFTER = ["stop", "next", "round", "same"], SKIP = 10; // minutes until it stops; seconds

const SHAPES = {
  play: "M7 4l14 8-14 8z", pause: "M6 4h4v16H6zM14 4h4v16h-4z", back: "M5 4h3v16H5zM20 4v16L9 12z", on: "M16 4h3v16h-3zM4 4v16l11-8z",
  close: "M6 4.6 4.6 6l6 6-6 6L6 19.4l6-6 6 6 1.4-1.4-6-6 6-6L18 4.6l-6 6z", list: "M3 5h18v2H3zM3 11h18v2H3zM3 17h18v2H3z",
  mix: "M16 3h5v5h-2V6.4L6.4 19H3v-2h2.600L17.6 5H16zM3 5h3.400l3.8 3.8-1.4 1.400L5.6 7H3zM14.2 12.800l4.8 4.800V16h2v5h-5v-2h1.600l-4.8-4.800z",
  less: "M12 4V1L7 5l5 4V6a6 6 0 1 1-6 6H4a8 8 0 1 0 8-8z", more: "M12 4V1l5 4-5 4V6a6 6 0 1 0 6 6h2a8 8 0 1 1-8-8z",
};
export const icon = (name) => `<svg viewBox="0 0 24 24" width="24" height="24" aria-hidden="true" fill="currentColor"><path d="${SHAPES[name]}"/></svg>`;
const clock = (s, lang) => { const [m, x] = [Math.floor(s / 60), Math.floor(s % 60)]; return `${num(m, lang)}:${x < 10 ? num(0, lang) : ""}${num(x, lang)}`; };

/** The player in this box. `saved` keeps the choices: what follows a story, any order, the speed. */
export function playerIn(box, saved) {
  const sound = new Audio(), media = navigator.mediaSession;
  sound.preload = "none";
  const wish = { after: "stop", mix: false, speed: 1, ...saved.get("listening") }; // what the reader has chosen
  const choose = (change) => { Object.assign(wish, change); saved.set("listening", wish); };
  let after = wish.after; // what follows this story: "Listen to all" goes on, whatever is chosen for single stories
  let list = [], order = [], story, lang, dragged = false, jump = 0, stopAt = 0, sleep = 0, open = false;
  const $ = (name) => box.querySelector(`[data-player="${name}"]`);
  const length = () => (Number.isFinite(sound.duration) ? sound.duration : story.seconds);
  /** The story before (-1) or after (1) this one, in the order of playing; "round" begins again after the last. */
  const beside = (step) => {
    const at = order.indexOf(story) + step;
    return order[at] ?? (after === "round" ? order.at(at < 0 ? -1 : 0) : undefined);
  };
  /** The order of playing: as in the list, or any order that begins with this story. */
  function sort() {
    order = [...list];
    if (!wish.mix) return;
    for (let i = order.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [order[i], order[j]] = [order[j], order[i]]; }
    order.splice(order.indexOf(story), 1);
    order.unshift(story);
  }

  /** The bar for this story, in the language of the app. */
  function build() {
    const t = WORDS[lang], button = (name, label, shape = name, more = "") => `<button type="button" data-player="${name}" aria-label="${label}" title="${label}"${more}>${icon(shape)}</button>`;
    box.setAttribute("aria-label", t.player);
    const select = (name, label, all, now) => `<label>${label} <select data-player="${name}">${all.map(([value, text]) => `<option value="${value}"${value === now ? " selected" : ""}>${text}</option>`).join("")}</select></label>`;
    const focused = box.contains(document.activeElement) && document.activeElement.dataset.player, scrolled = $("stories")?.scrollTop;
    box.innerHTML = `<div class="player-panel" id="player-panel"${open ? "" : " hidden"}><div class="player-choices">
${select("after", t.afterStory, AFTER.map((x) => [x, t.after[x]]), after)}${select("speed", t.speed, SPEEDS.map((x) => [x, `${num(x, lang)}×`]), wish.speed)}${select("sleep", t.sleep, SLEEP.map((x) => [x, x ? t.minutes(num(x, lang)) : t.never]), sleep)}
<button type="button" data-player="mix" aria-pressed="${wish.mix}">${icon("mix")} ${t.mix}</button></div>
<ol data-player="stories">${list.map((s) => `<li><button type="button" data-story="${s.id}"${s === story ? ' aria-current="true"' : ""}><span>${esc(s.title)}</span><small>${clock(s.seconds, lang)}</small></button></li>`).join("")}</ol></div>
${story.picture ? `<img class="player-cover" src="img/story/${story.id}-small.webp" alt="">` : '<img class="player-cover" src="icons/icon-192.png" alt="">'}
<p class="player-title"><a href="#/story/${story.id}">${esc(story.title)}</a><small data-player="note" role="status"></small></p>
<div class="player-buttons" dir="ltr">${button("back", t.storyBefore)}${button("less", t.skipBack)}${button("play", t.play)}${button("more", t.skipOn)}${button("on", t.storyAfter)}</div>
<div class="player-time" dir="ltr"><input type="range" data-player="time" min="0" step="1" value="0" aria-label="${t.playTime}"><span data-player="clock"></span></div>
<div class="player-more">${button("list", t.playList, "list", ` aria-expanded="${open}" aria-controls="player-panel"`)}${button("close", t.close)}</div>`;
    $("back").disabled = !beside(-1);
    $("on").disabled = !beside(1);
    box.hidden = false;
    if (scrolled) $("stories").scrollTop = scrolled;
    if (focused) $(focused)?.focus({ preventScroll: true });
    if (media && globalThis.MediaMetadata) {
      const art = story.picture ? { src: `img/story/${story.id}-small.webp`, type: "image/webp" } : { src: "icons/icon-512.png", sizes: "512x512", type: "image/png" };
      media.metadata = new MediaMetadata({ title: story.title, artist: t.books[story.book][0], album: t.name, artwork: [art] });
    }
    tick();
    mark();
  }
  function tick() {
    if (!story || dragged) return;
    const bar = $("time"), now = jump || sound.currentTime;
    bar.max = Math.round(length());
    bar.value = now;
    bar.setAttribute("aria-valuetext", clock(now, lang));
    $("clock").textContent = `${clock(now, lang)} / ${clock(length(), lang)}`;
  }
  /** Shows on every button whether its story is playing. */
  function mark() {
    if (!story) return;
    const t = WORDS[lang], playing = !sound.paused && !sound.error, play = $("play");
    play.innerHTML = icon(playing ? "pause" : "play");
    play.ariaLabel = play.title = playing ? t.pause : t.play;
    for (const b of document.querySelectorAll("[data-listen]")) {
      const its = b.dataset.listen === story.id && playing;
      b.innerHTML = `<span>${icon(its ? "pause" : "play")} ${its ? t.pause : b.dataset.label}</span>`;
    }
    if (media) media.playbackState = playing ? "playing" : "paused";
  }
  function note(text = "") { if (story) $("note").textContent = text; }
  function go() {
    note();
    if (sound.error) sound.load();
    sound.play().catch((error) => { if (error.name !== "AbortError") mark(); }); // stopped by the browser, or no connection (see "error")
  }
  function start(next, from = 0) {
    story = next;
    if (!order.includes(story)) sort();
    jump = from;
    // Kept by the service worker, a recording has an address of its own: Chrome does not go on with a copy from there when the beginning came from the network.
    sound.src = `voice/${lang}/${story.id}.mp3${navigator.serviceWorker?.controller ? "?kept" : ""}`;
    sound.defaultPlaybackRate = sound.playbackRate = wish.speed;
    build();
  }
  function step(by) {
    const next = beside(by);
    if (next) { start(next); go(); }
  }
  function close() {
    sound.pause();
    sound.removeAttribute("src");
    sound.load();
    mark();
    story = undefined;
    order = [];
    sleep = stopAt = 0;
    open = false;
    box.hidden = true;
    box.innerHTML = "";
    if (media) { media.metadata = null; media.playbackState = "none"; }
  }
  const toggle = () => (sound.paused || sound.error ? go() : sound.pause());
  const seek = (to) => { jump = 0; sound.currentTime = Math.max(0, Math.min(to, length())); tick(); };

  sound.addEventListener("loadedmetadata", () => { if (jump) seek(jump); });
  sound.addEventListener("timeupdate", () => {
    if (!stopAt || Date.now() < stopAt) return;
    sleep = stopAt = 0;
    sound.pause();
    $("sleep").value = 0;
  });
  for (const name of ["timeupdate", "durationchange"]) sound.addEventListener(name, tick);
  for (const name of ["play", "pause"]) sound.addEventListener(name, mark);
  sound.addEventListener("ended", () => {
    if (after === "same") { sound.currentTime = 0; go(); }
    else if (after !== "stop" && beside(1)) step(1);
    else { sound.currentTime = 0; mark(); }
  });
  sound.addEventListener("error", () => { if (story && sound.getAttribute("src")) { mark(); note(WORDS[lang].noSound); } });
  box.addEventListener("click", (event) => {
    const button = event.target.closest("button"), what = button?.dataset.player;
    if (button?.dataset.story) { if (button.dataset.story === story.id) toggle(); else { start(list.find((s) => s.id === button.dataset.story)); go(); } }
    else if (what === "play") toggle();
    else if (what === "back") step(-1);
    else if (what === "on") step(1);
    else if (what === "less") seek(sound.currentTime - SKIP);
    else if (what === "more") seek(sound.currentTime + SKIP);
    else if (what === "close") close();
    else if (what === "mix") { choose({ mix: !wish.mix }); sort(); build(); }
    else if (what === "list") {
      open = !open;
      build();
      if (open) { const all = $("stories"), now = all.querySelector("[aria-current]"); all.scrollTop = now.offsetTop - all.offsetTop - all.clientHeight / 2; }
    }
  });
  box.addEventListener("keydown", (event) => { if (event.key === "Escape" && open) { open = false; build(); $("list").focus(); } });
  box.addEventListener("input", ({ target }) => { if (target !== $("time")) return; dragged = true; $("clock").textContent = `${clock($("time").value, lang)} / ${clock(length(), lang)}`; });
  box.addEventListener("change", ({ target }) => {
    const { player: what } = target.dataset;
    if (what === "after") { after = target.value; choose({ after }); build(); }
    else if (what === "speed") { choose({ speed: Number(target.value) }); sound.defaultPlaybackRate = sound.playbackRate = wish.speed; }
    else if (what === "sleep") { sleep = Number(target.value); stopAt = sleep && Date.now() + sleep * 60000; }
    if (what !== "time") return;
    dragged = false; if (sound.readyState) seek(Number($("time").value)); else { jump = Number($("time").value); tick(); }
  });
  const actions = { play: go, pause: () => sound.pause(), stop: close, previoustrack: () => step(-1), nexttrack: () => step(1), seekbackward: () => seek(sound.currentTime - SKIP), seekforward: () => seek(sound.currentTime + SKIP), seekto: (e) => seek(e.seekTime) };
  for (const [name, action] of Object.entries(actions)) try { media?.setActionHandler(name, (e) => { if (story) action(e); }); } catch { /* a button this browser does not have */ }

  return {
    /** Tells a story of this list, or all of them from the first one. The same one again stops it, and goes on. */
    listen(stories, language, { id = stories[0].id, all } = {}) {
      const same = story?.id === id && lang === language;
      if (all || !same) after = all && ["same", "stop"].includes(wish.after) ? "next" : wish.after;
      list = stories;
      lang = language;
      if (same) { sort(); build(); return toggle(); }
      story = list.find((s) => s.id === (all && wish.mix ? list[Math.floor(Math.random() * list.length)].id : id));
      sort();
      start(story);
      go();
    },
    /** A new page is shown, perhaps in another language: then the story goes on in that language, from about the same place. */
    pageShown(language) {
      if (!story) return;
      if (lang === language) return mark();
      const part = (jump || sound.currentTime) / length(), playing = !sound.paused;
      lang = language;
      start(story, part * story.seconds); // the stories have the titles and lengths of this language now
      if (playing) go();
    },
    get playing() { return !sound.paused && !sound.error; },
  };
}
