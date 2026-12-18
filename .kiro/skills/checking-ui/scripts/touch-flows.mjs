// Runs the main booking flows with touch only (no mouse) and prints PASS/FAIL per flow,
// popups that leave the screen (OFFSCREEN) and tap targets under 44px.
// Usage (repo root, dev server + local DB running):
//   node .kiro/skills/checking-ui/scripts/touch-flows.mjs <width> <en|he>
//   e.g. node .kiro/skills/checking-ui/scripts/touch-flows.mjs 360 he
// Output: PASS/FAIL lines on stdout, screenshots in .dev/shots/m-<lang>-<width>-*.png
// WARNING: deletes all bookings in the LOCAL Docker database before starting.
import { chromium } from "playwright-core";
import { execSync } from "node:child_process";
import { mkdirSync } from "node:fs";

const width = Number(process.argv[2] ?? 360);
const lang = process.argv[3] ?? "en";
const L = lang === "he";
mkdirSync(".dev/shots", { recursive: true });
const db = execSync('docker ps --format "{{.Names}}"').toString().split("\n").find((n) => n.includes("supabase_db")).trim();
execSync(`docker exec -i ${db} psql -U postgres`, { input: "delete from bookings; delete from booking_series;" });

const browser = await chromium.launch({ channel: process.env.BROWSER ?? "msedge", headless: true });
const ctx = await browser.newContext({
  viewport: { width, height: 740 }, isMobile: true, hasTouch: true, deviceScaleFactor: 2,
  timezoneId: "Asia/Jerusalem", locale: L ? "he-IL" : "en-GB",
});
const page = await ctx.newPage();
const errors = [];
page.on("pageerror", (e) => errors.push(String(e)));
const base = "http://localhost:5173";
let n = 0;
const shot = async (name) => {
  await page.waitForTimeout(500);
  await page.screenshot({ path: `.dev/shots/m-${lang}-${width}-${String(++n).padStart(2, "0")}-${name}.png` });
};
const offscreen = async (label) => {
  const out = await page.evaluate(() =>
    [...document.querySelectorAll("[role=dialog], [data-trigger], .react-aria-Popover, [role=grid]")]
      .map((el) => el.getBoundingClientRect())
      .filter((r) => r.width && (r.left < -1 || r.right > window.innerWidth + 1 || r.bottom > window.innerHeight + 1 || r.top < -1))
      .map((r) => `${Math.round(r.left)}..${Math.round(r.right)} x ${Math.round(r.top)}..${Math.round(r.bottom)}`),
  );
  console.log(out.length ? `OFFSCREEN at ${label}: ${out.join("; ")}` : `ok ${label}`);
};
const small = new Map();
const measure = async (label) => {
  const items = await page.evaluate(() =>
    [...document.querySelectorAll("button, a[href], [role=radio], [role=switch], input, [role=spinbutton]")]
      .filter((el) => el.offsetParent !== null)
      .map((el) => {
        const r = el.getBoundingClientRect();
        const name = (el.getAttribute("aria-label") || el.textContent || el.getAttribute("placeholder") || el.tagName).trim().slice(0, 24);
        return { name, w: Math.round(r.width), h: Math.round(r.height) };
      })
      .filter((x) => x.w > 0 && (x.w < 44 || x.h < 44)),
  );
  for (const i of items) small.set(`${label}: ${i.name}`, `${i.w}x${i.h}`);
};
const tapText = (re) => page.getByText(re).first().tap();

await page.goto(base + "/welcome");
await page.evaluate((l) => { localStorage.clear(); localStorage.setItem("i18nextLng", l); }, lang);
await page.goto(base + "/welcome");
await measure("welcome");
await page.getByRole("button", { name: /Alon/ }).tap();
await page.waitForURL(base + "/");
await measure("now");

// 1. Take now, 1 hour
await page.getByRole("listitem").getByRole("button", { name: L ? /^להזמין$/ : /^Book$/ }).first().tap();
await measure("take");
await tapText(L ? /^שעה$/ : /^1 hour$/);
await offscreen("take sheet");
await shot("take");
await page.getByRole("dialog").getByRole("button", { name: L ? /^לקחת עכשיו$/ : /^Take now$/ }).tap();
await page.waitForTimeout(800);
console.log("take now:", (await page.getByText(L ? /את\/ה, עד/ : /You, until/).count()) ? "PASS" : "FAIL");

// 2. Book tomorrow with the date picker, type a time, pick a car
await page.getByRole("button", { name: L ? /^הזמנה חדשה$/ : /^New booking$/ }).tap();
await page.getByRole("dialog").getByRole("radio", { name: L ? /מאוחר יותר/ : /Later/ }).tap();
await measure("book");
const dialog = page.getByRole("dialog");
await dialog.getByRole("button").filter({ hasText: /20\d\d/ }).first().tap();
await offscreen("date picker open");
await shot("datepicker");
const tomorrow = new Date(Date.now() + 86400000).getDate();
await page.getByRole("gridcell").getByText(String(tomorrow), { exact: true }).first().tap();
await page.getByRole("button", { name: L ? /^אישור$/ : /^Apply$/ }).tap();
// Touch screens get the phone's native time picker; set it like the wheel does.
const startTime = dialog.locator('input[type="time"]').first();
const endBefore = await dialog.locator('input[type="time"]').nth(1).inputValue();
await startTime.fill("09:00");
const endAfter = await dialog.locator('input[type="time"]').nth(1).inputValue();
console.log(`native time picker: ${(await dialog.locator('input[type="time"]').count()) === 2 ? "PASS" : "FAIL"}; end moved with start: ${endBefore} -> ${endAfter}`);
await shot("time-set");
await dialog.getByText("Kia Picanto").tap();
await shot("book-filled");
await dialog.getByRole("button", { name: L ? /^להזמין$/ : /^Book$/ }).tap();
await page.waitForTimeout(800);
const booked = execSync(`docker exec ${db} psql -U postgres -tAc "select to_char(start_at at time zone 'Asia/Jerusalem','DD HH24:MI') from bookings b join cars c on c.id=b.car_id where c.name='Kia Picanto'"`).toString().trim();
console.log("book tomorrow 09:00:", booked ? `PASS (${booked})` : "FAIL");

// 3. Repeating booking, touch only
await page.getByRole("button", { name: L ? /^הזמנה חדשה$/ : /^New booking$/ }).tap();
await page.getByRole("dialog").getByRole("radio", { name: L ? /מאוחר יותר/ : /Later/ }).tap();
await dialog.getByText(L ? /חוזר כל שבוע/ : /Repeat weekly/).tap();
await measure("repeat");
await offscreen("repeat form");
await shot("repeat");
await dialog.getByText("Toyota Corolla").tap();
await dialog.getByRole("button", { name: L ? /^להזמין$/ : /^Book$/ }).tap();
await page.waitForTimeout(1000);
const series = execSync(`docker exec ${db} psql -U postgres -tAc "select count(*) from bookings where series_id is not null"`).toString().trim();
console.log("repeating booking:", Number(series) > 0 ? `PASS (${series} days)` : "FAIL");

// 4. Booking details from My bookings, extend
await page.getByRole("link", { name: L ? /ההזמנות שלי/ : /My bookings/ }).tap();
await page.getByRole("button", { name: /Mazda 3/ }).first().tap();
await measure("details");
await offscreen("details");
await shot("details");
await page.getByRole("button", { name: L ? /שעה/ : /\+1 hour/ }).tap();
await page.waitForTimeout(800);
console.log("extend:", (await page.getByText(L ? /הוארך/ : /Extended until/).count()) ? "PASS" : "FAIL");

// 5. Schedule: tap an empty slot opens a prefilled booking
await page.goto(base + "/schedule");
await measure("schedule");
const row = page.locator("div.relative.h-14").nth(2);
const box = await row.boundingBox();
// Tap inside the visible part of the row (it is wider than the screen).
await page.touchscreen.tap(L ? 150 : width - 60, box.y + box.height / 2);
await page.waitForTimeout(600);
console.log("tap empty slot opens booking:", (await page.getByRole("dialog").count()) ? "PASS" : "FAIL");
await shot("slot-tap");

console.log(`\nTap targets under 44px (${small.size}):`);
for (const [k, v] of small) console.log(`  ${v}  ${k}`);
if (errors.length) console.log("PAGE ERRORS:\n" + errors.join("\n"));
await browser.close();
