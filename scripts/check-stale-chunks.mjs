// Reproduces "a release replaced the page files while the app was open" end to end:
// version A is open (service worker installed), version B is deployed, the new service
// worker takes over (autoUpdate), then the user opens a page that wasn't loaded yet.
// The server behaves like vercel.json: missing /assets/* → 404, anything else → index.html.
// Usage: node scripts/check-stale-chunks.mjs   (builds into .dev/skew-a and .dev/skew-b with the
// local env; needs Edge or BROWSER=chrome). Must print PASS. See docs/DEPLOY.md, "Stale page files".
import { chromium } from "playwright-core";
import { execSync } from "node:child_process";
import { createServer } from "node:http";
import { existsSync, readFileSync, statSync } from "node:fs";
import { extname, join } from "node:path";

const build = (out, config = "") =>
  execSync(`npx vite build --mode development --outDir ${out} --emptyOutDir ${config}`, { stdio: "pipe" });
build(".dev/skew-a");
build(".dev/skew-b", "--config scripts/vite.stale-chunks.config.ts");

let dir = ".dev/skew-a";
const types = { ".js": "application/javascript", ".css": "text/css", ".html": "text/html", ".png": "image/png", ".webmanifest": "application/manifest+json", ".woff2": "font/woff2", ".svg": "image/svg+xml" };
const server = createServer((req, res) => {
  const path = decodeURIComponent(new URL(req.url, "http://x").pathname);
  const file = join(dir, path);
  if (existsSync(file) && statSync(file).isFile()) {
    res.writeHead(200, { "content-type": types[extname(file)] ?? "application/octet-stream", "cache-control": "no-cache" });
    return res.end(readFileSync(file));
  }
  if (path.startsWith("/assets/")) {
    res.writeHead(404);
    return res.end("not found");
  }
  res.writeHead(200, { "content-type": "text/html", "cache-control": "no-cache" });
  res.end(readFileSync(join(dir, "index.html")));
}).listen(4400);

const browser = await chromium.launch({ channel: process.env.BROWSER ?? "msedge", headless: true });
const ctx = await browser.newContext({ viewport: { width: 390, height: 780 }, isMobile: true, hasTouch: true });
// Remember if the error screen ever shows, even for a moment before a reload (sessionStorage
// survives the reload). A flash of "Unexpected Application Error" is what users report.
await ctx.addInitScript(() => {
  const ERR = /Unexpected Application Error|Failed to fetch dynamically|Importing a module script failed|MIME type/;
  new MutationObserver(() => {
    if (ERR.test(document.body?.innerText ?? "")) sessionStorage.setItem("skew-check:flash", document.body.innerText.slice(0, 300));
  }).observe(document, { subtree: true, childList: true, characterData: true });
});
const page = await ctx.newPage();
const requests = [];
page.on("response", (r) => r.url().includes("/assets/JoinPage") && requests.push(`${r.status()} ${r.url().split("/").pop()}`));
let loads = 0;
page.on("load", () => loads++);

await page.goto("http://localhost:4400/login");
await page.evaluate(() => navigator.serviceWorker.ready);
await page.reload(); // now controlled by service worker A
await page.waitForFunction(() => !!navigator.serviceWorker.controller);
const entryA = await page.evaluate(() => document.querySelector('script[type=module]')?.getAttribute("src"));

dir = ".dev/skew-b"; // release B
await page.evaluate(async () => {
  const reg = await navigator.serviceWorker.getRegistration();
  await reg.update();
  await new Promise((done) => navigator.serviceWorker.addEventListener("controllerchange", done, { once: true }));
});
console.log("service worker B took over the open page (still running", entryA + ")");

loads = 0;
// Open a page that wasn't loaded yet, like tapping a tab.
await page.evaluate(() => {
  history.pushState(null, "", "/join/00000000-0000-0000-0000-000000000000");
  dispatchEvent(new PopStateEvent("popstate"));
});
await page.waitForTimeout(4000);
const entryNow = await page.evaluate(() => document.querySelector('script[type=module]')?.getAttribute("src"));
const body = await page.locator("body").innerText();
const flash = await page.evaluate(() => sessionStorage.getItem("skew-check:flash"));
const broken = /Unexpected Application Error|Failed to fetch dynamically|Importing a module script failed|MIME type/.test(body) || !!flash;
console.log("JoinPage requests:", requests.join(", "));
console.log("reloads after the tap:", loads, "| app now:", entryNow);
console.log(broken ? `FAIL error screen shown:\n${(flash ?? body).slice(0, 300)}` : "PASS recovered on the new version without an error screen");
await browser.close();
server.close();
process.exit(broken ? 1 : 0);
