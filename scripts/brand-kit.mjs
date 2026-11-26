#!/usr/bin/env node
// Orvyn brand kit (design direction D): the mark, lockups, avatars, social images and app icons, in
// black, white and light blue. Flat colours only: no gradients.
// The wordmark is Schibsted Grotesk ExtraBold converted to outlines, so it renders identically anywhere.
// PNGs are rendered with a local Chrome or Edge (headless screenshots).
//
//   npm install --prefix <dir> opentype.js@1.3.4 @fontsource/schibsted-grotesk@5.2.5
//   BRAND_DEPS=<dir> node scripts/brand-kit.mjs      (from orvyn-infra, with the other repositories next to it)
//
// Writes: orvyn-web/public/brand/*, orvyn-web/src/app/{icon.svg,apple-icon.png},
// orvyn-docs/src/app/icon.svg and orvyn-mobile/assets/{icon,adaptive-icon,adaptive-background}.png.
// Vyn's face is drawn separately: vyn-desktop/scripts/export-vyn.mjs.
import { execFileSync } from "node:child_process";
import { existsSync, mkdirSync, rmSync, writeFileSync } from "node:fs";
import { createRequire } from "node:module";
import { tmpdir } from "node:os";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), "..", ".."); // the folder holding the Orvyn repositories
const DEPS = resolve(process.env.BRAND_DEPS || join(ROOT, "orvyn-infra", "scripts"));
const req = createRequire(join(DEPS, "package.json"));
const opentype = req("opentype.js");
const font = opentype.loadSync(join(dirname(req.resolve("@fontsource/schibsted-grotesk/package.json")), "files", "schibsted-grotesk-latin-800-normal.woff"));

const SKY = "#8bc8ff", DEEP = "#0a6fc2", INK = "#000000", WHITE = "#ffffff", ON_SKY = "#04121f";
const mark = (ring, node) =>
  `<path d="M50.5 21.5A21 21 0 1 1 38.4 12.0" stroke="${ring}" stroke-width="7" stroke-linecap="round" fill="none"/><circle cx="32" cy="32" r="6.5" fill="${ring}"/><circle cx="47" cy="14.5" r="5.2" fill="${node}"/>`;

// The wordmark "orvyn", tracked −0.035em like the UI.
function wordPath(x, baseline, size = 150) {
  let cx = x;
  const parts = [];
  const glyphs = font.stringToGlyphs("orvyn");
  glyphs.forEach((g, i) => {
    parts.push(g.getPath(cx, baseline, size).toPathData(2));
    const kern = i < glyphs.length - 1 ? font.getKerningValue(g, glyphs[i + 1]) : 0;
    cx += ((g.advanceWidth + kern) / font.unitsPerEm) * size - 0.035 * size;
  });
  return { d: parts.join(""), end: cx };
}
const { d: WORD, end } = wordPath(198, 138);
const LW = Math.ceil(end + 12), LH = 180;
const lockupBody = (word, ring, node) => `<g transform="translate(4 4) scale(2.6875)">${mark(ring, node)}</g><path fill="${word}" d="${WORD}"/>`;

const out = (rel, text) => {
  const file = join(ROOT, rel);
  mkdirSync(dirname(file), { recursive: true });
  writeFileSync(file, text);
  console.log(rel);
};

// ---- SVGs ----
const markSvg = (ring, node) => `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64">${mark(ring, node)}</svg>\n`;
const lockupSvg = (word, ring, node) => `<svg xmlns="http://www.w3.org/2000/svg" width="${LW}" height="${LH}" viewBox="0 0 ${LW} ${LH}">${lockupBody(word, ring, node)}</svg>\n`;
const B = "orvyn-web/public/brand";
out(`${B}/orvyn-mark.svg`, markSvg(INK, DEEP));
out(`${B}/orvyn-mark-ink.svg`, markSvg(INK, INK));
out(`${B}/orvyn-mark-white.svg`, markSvg(WHITE, WHITE));
out(`${B}/orvyn-lockup.svg`, lockupSvg(INK, INK, DEEP));
out(`${B}/orvyn-lockup-white.svg`, lockupSvg(WHITE, WHITE, SKY));
out(`${B}/orvyn-lockup-mono.svg`, lockupSvg(INK, INK, INK));
const favicon = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64"><rect width="64" height="64" rx="14" fill="${INK}"/><g transform="translate(9.6 9.6) scale(.7)">${mark(WHITE, SKY)}</g></svg>\n`;
out("orvyn-web/src/app/icon.svg", favicon);
out("orvyn-docs/src/app/icon.svg", favicon);

// ---- PNGs (via a headless browser) ----
const lockEl = (word, ring, node, width) => `<svg width="${width}" viewBox="0 0 ${LW} ${LH}">${lockupBody(word, ring, node)}</svg>`;
const markEl = (ring, node, size) => `<svg width="${size}" height="${size}" viewBox="0 0 64 64">${mark(ring, node)}</svg>`;
const social = (fg, node, bg) => `<div style="width:100%;height:100%;box-sizing:border-box;padding:64px;display:flex;flex-direction:column;justify-content:space-between;background:${bg}">
  ${lockEl(fg, fg, node, 300)}
  <div style="display:flex;align-items:flex-end;justify-content:space-between;gap:40px">
    <div style="font:800 84px/0.92 'Schibsted Grotesk',sans-serif;letter-spacing:-0.055em;color:${fg};max-width:760px">Agents that earn their keep.</div>
    <div style="flex:none;width:200px;height:200px;border-radius:40px;background:${SKY};display:grid;place-items:center">${markEl(ON_SKY, ON_SKY, 120)}</div>
  </div></div>`;
const square = (size, bg, scale, pad) => `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64" width="${size}" height="${size}">${bg ? `<rect width="64" height="64" fill="${bg}"/>` : ""}<g transform="translate(${pad} ${pad}) scale(${scale})">${mark(WHITE, SKY)}</g></svg>`;

const PNGS = {
  [`${B}/orvyn-lockup-sky.png`]: [1600, 800, SKY, lockEl(ON_SKY, ON_SKY, ON_SKY, 900)],
  [`${B}/orvyn-lockup-ink.png`]: [1600, 800, INK, lockEl(WHITE, WHITE, SKY, 900)],
  [`${B}/orvyn-lockup-paper.png`]: [1600, 800, WHITE, lockEl(INK, INK, DEEP, 900)],
  [`${B}/orvyn-avatar.png`]: [1024, 1024, INK, markEl(WHITE, SKY, 600)],
  [`${B}/orvyn-avatar-dawn.png`]: [1024, 1024, SKY, markEl(ON_SKY, ON_SKY, 600)],
  [`${B}/og.png`]: [1200, 630, WHITE, social(INK, DEEP, WHITE)],
  [`${B}/og-night.png`]: [1200, 630, INK, social(WHITE, SKY, INK)],
  [`${B}/x-header.png`]: [1500, 500, SKY, lockEl(ON_SKY, ON_SKY, ON_SKY, 760)],
  [`${B}/github-social.png`]: [1280, 640, WHITE, social(INK, DEEP, WHITE)],
  [`${B}/linkedin-banner.png`]: [1584, 396, INK, lockEl(WHITE, WHITE, SKY, 620)],
  "orvyn-web/src/app/apple-icon.png": [180, 180, INK, square(180, INK, 0.6, 12.8)],
  "orvyn-mobile/assets/icon.png": [1024, 1024, INK, square(1024, INK, 0.55, 14.4)],
  "orvyn-mobile/assets/adaptive-icon.png": [1024, 1024, "transparent", square(1024, null, 0.4, 19.2)],
  "orvyn-mobile/assets/adaptive-background.png": [1024, 1024, INK, ""],
};

const browser = [
  "C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe",
  "C:/Program Files/Google/Chrome/Application/chrome.exe",
  "C:/Program Files/Microsoft/Edge/Application/msedge.exe",
  "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome",
  "/usr/bin/google-chrome",
  "/usr/bin/chromium",
].find((b) => existsSync(b));
if (!browser) {
  console.log("No Chrome or Edge found: wrote the SVGs, skipped the PNGs.");
  process.exit(0);
}
const tmp = join(tmpdir(), `orvyn-brand-${process.pid}`);
mkdirSync(tmp, { recursive: true });
const fontCss = `<style>@font-face{font-family:"Schibsted Grotesk";font-weight:800;src:url("${pathToFileURL(join(dirname(req.resolve("@fontsource/schibsted-grotesk/package.json")), "files", "schibsted-grotesk-latin-800-normal.woff")).href}") format("woff")}</style>`;
for (const [rel, [w, h, bg, inner]] of Object.entries(PNGS)) {
  const page = join(tmp, "page.html");
  writeFileSync(page, `<!doctype html><html><head><meta charset="utf-8">${fontCss}<style>html,body{margin:0;width:${w}px;height:${h}px;overflow:hidden;background:${bg}}body{display:grid;place-items:center}</style></head><body>${inner}</body></html>`);
  const file = join(ROOT, rel);
  mkdirSync(dirname(file), { recursive: true });
  execFileSync(browser, ["--headless=new", "--disable-gpu", "--hide-scrollbars", "--default-background-color=00000000", "--virtual-time-budget=2000", `--window-size=${w},${h}`, `--screenshot=${file}`, pathToFileURL(page).href], { stdio: "ignore" });
  console.log(rel);
}
rmSync(tmp, { recursive: true, force: true });
