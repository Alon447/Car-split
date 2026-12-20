// Makes the app logo and PWA icons from assets/logo-source.png (a rounded square on white).
// Usage: node scripts/make-icons.mjs   (needs Microsoft Edge, or BROWSER=chrome)
//   public/logo.png, pwa-192.png, pwa-512.png   the rounded square, transparent corners
//   public/pwa-maskable-512.png, apple-touch-icon.png   full-bleed (the OS rounds them)
import { readFileSync, writeFileSync } from "node:fs";
import { chromium } from "playwright-core";

const source = "data:image/png;base64," + readFileSync("assets/logo-source.png").toString("base64");
const browser = await chromium.launch({ channel: process.env.BROWSER ?? "msedge", headless: true });
const page = await browser.newPage();

const outputs = await page.evaluate(async (src) => {
  const img = new Image();
  img.src = src;
  await img.decode();
  const c = document.createElement("canvas");
  c.width = img.width;
  c.height = img.height;
  const g = c.getContext("2d");
  g.drawImage(img, 0, 0);
  const { data } = g.getImageData(0, 0, c.width, c.height);

  // Bounds of the square: pixels clearly darker than the white background.
  let left = c.width, right = 0, top = c.height, bottom = 0;
  for (let y = 0; y < c.height; y++) {
    for (let x = 0; x < c.width; x++) {
      const i = (y * c.width + x) * 4;
      if (data[i] + data[i + 1] + data[i + 2] < 600) {
        if (x < left) left = x;
        if (x > right) right = x;
        if (y < top) top = y;
        if (y > bottom) bottom = y;
      }
    }
  }
  const side = Math.max(right - left, bottom - top) + 1;
  const cx = (left + right) / 2, cy = (top + bottom) / 2;
  const sx = cx - side / 2, sy = cy - side / 2;

  const render = (size, fullBleed, scale = 1) => {
    const o = document.createElement("canvas");
    o.width = o.height = size;
    const og = o.getContext("2d");
    og.imageSmoothingQuality = "high";
    if (fullBleed) {
      // Crop inside the rounded corners so the background reaches every edge.
      const inset = side * 0.075;
      const crop = [sx + inset, sy + inset, side - 2 * inset, side - 2 * inset];
      if (scale < 1) {
        // Maskable: the artwork must fit Android's safe circle (80% of the width).
        // The artwork smaller in the middle; its edge pixels (plain background) are
        // stretched out to the icon's edges, so the colors continue without a seam.
        const s = size * scale, m = (size - s) / 2;
        const [x0, y0, w, h] = crop;
        const x1 = x0 + w - 2, y1 = y0 + h - 2;
        og.drawImage(img, x0, y0, 2, h, 0, m, m, s); // left
        og.drawImage(img, x1, y0, 2, h, m + s, m, m, s); // right
        og.drawImage(img, x0, y0, w, 2, m, 0, s, m); // top
        og.drawImage(img, x0, y1, w, 2, m, m + s, s, m); // bottom
        og.drawImage(img, x0, y0, 2, 2, 0, 0, m, m); // corners
        og.drawImage(img, x1, y0, 2, 2, m + s, 0, m, m);
        og.drawImage(img, x0, y1, 2, 2, 0, m + s, m, m);
        og.drawImage(img, x1, y1, 2, 2, m + s, m + s, m, m);
        og.drawImage(img, ...crop, m, m, s, s);
      } else {
        og.drawImage(img, ...crop, 0, 0, size, size);
      }
    } else {
      // Clip just inside the drawn corners so no white fringe is left.
      const pad = size * 0.01, r = size * 0.22;
      og.beginPath();
      og.roundRect(pad, pad, size - 2 * pad, size - 2 * pad, r);
      og.clip();
      og.drawImage(img, sx, sy, side, side, 0, 0, size, size);
    }
    return o.toDataURL("image/png").split(",")[1];
  };

  return {
    "logo.png": render(128, false), // favicon and in-app logo (64 px at 2x at most)
    "pwa-192.png": render(192, false),
    "pwa-512.png": render(512, false),
    "pwa-maskable-512.png": render(512, true, 0.84),
    "apple-touch-icon.png": render(180, true),
  };
}, source);

for (const [name, b64] of Object.entries(outputs)) {
  writeFileSync(`public/${name}`, Buffer.from(b64, "base64"));
  console.log(`public/${name}`);
}
await browser.close();
