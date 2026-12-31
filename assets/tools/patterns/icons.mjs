// icons.mjs — makes the icons of the app: two birds and a cypress by the water, in a star on the pattern of the first book.
//   cd assets && npm ci && npx playwright install chromium && node tools/patterns/icons.mjs     (needs Python 3 as well: the drawings are those of make.py)
import { chromium } from "playwright";
import { execFileSync } from "node:child_process";
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";

const web = new URL("../../../web/", import.meta.url);
const data = (path, type) => `data:${type};base64,${readFileSync(new URL(path, web)).toString("base64")}`;
const star = (r, inner) => Array.from({ length: 16 }, (_, i) => { const a = Math.PI * i / 8, x = i % 2 ? inner : r; return `${256 + x * Math.cos(a)},${256 + x * Math.sin(a)}`; }).join(" ");
const drawing = (code) => execFileSync("python3", ["-B", "-c", `from make import *; print(${code})`], { cwd: fileURLToPath(new URL(".", import.meta.url)), encoding: "utf8" });
const [brown, blue, cypress] = ["bird('#c9a06a','#8a5a34','#f1d9ab')", "bird('#5fa7b5','#2f6d86','#f2d9a5')", "cypress()"].map(drawing);
const at = (x, y, size, what, turned = 1) => `<g transform="translate(${x} ${y}) scale(${turned * size} ${size})">${what}</g>`;
const page = (scale) => `<style>body{margin:0;width:512px;height:512px;background:#152a66 url(${data("img/pattern/makhzan.svg", "image/svg+xml")}) 36px 36px}svg{display:block;transform:scale(${scale})}</style>
<svg width="512" height="512" viewBox="0 0 512 512"><polygon points="${star(250, 191)}" fill="#e9bf52"/><polygon points="${star(238, 182)}" fill="#10204f"/><polygon points="${star(218, 167)}" fill="none" stroke="#e9bf52" stroke-width="4"/>
${at(256, 240, 5.6, cypress)}${at(184, 318, 3.15, brown)}${at(328, 318, 3.15, blue, -1)}<path d="M132 362Q163 348 194 360T256 360 318 360 380 358" fill="none" stroke="#5fb0bd" stroke-width="13" stroke-linecap="round"/></svg>`;
const browser = await chromium.launch();
for (const [name, size, scale] of [["icon-512", 512, 1], ["icon-192", 192, 1], ["mark-96", 96, 1], ["maskable-512", 512, .8]]) {
  const tab = await browser.newPage({ viewport: { width: 512, height: 512 }, deviceScaleFactor: size / 512 });
  await tab.setContent(page(scale));
  await tab.screenshot({ path: fileURLToPath(new URL(`icons/${name}.png`, web)) });
  await tab.close();
}
await browser.close();
