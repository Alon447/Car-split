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
const base = "http://localhost:5174"; // `npm run dev:local` (local database), never the hosted project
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

await page.goto(base + "/login");
await page.evaluate((l) => { localStorage.clear(); localStorage.setItem("i18nextLng", l); }, lang);
// 0. Signed out, the app only shows the login page.
await page.goto(base + "/my");
await page.waitForURL(base + "/login");
// The login page is a lazy route: wait for it instead of counting right away.
const googleShown = await page.getByRole("button", { name: L ? /Google/ : /Continue with Google/ }).waitFor({ timeout: 8000 }).then(() => true, () => false);
console.log("signed out goes to login:", googleShown ? "PASS" : "FAIL");
await measure("login");
await page.getByRole("button", { name: "Alon", exact: true }).tap(); // local test sign-in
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

// 2. Book tomorrow 09:00 for 4 hours with chips only: Tomorrow → 09:00 → 4 hours → car
await page.getByRole("button", { name: L ? /^הזמנה חדשה$/ : /^New booking$/ }).tap();
await measure("book");
const dialog = page.getByRole("dialog");
await dialog.getByRole("button", { name: L ? /^מחר$/ : /^Tomorrow$/ }).tap();
// The start-time row must not scroll by itself after a tap (no jumping under the finger).
const timeRow = dialog.getByRole("group", { name: L ? "שעת התחלה" : "Start time" });
await dialog.getByRole("button", { name: /^09:00$/ }).scrollIntoViewIfNeeded();
const before = await timeRow.evaluate((el) => el.scrollLeft);
await dialog.getByRole("button", { name: /^09:00$/ }).tap();
await page.waitForTimeout(400);
const after = await timeRow.evaluate((el) => el.scrollLeft);
console.log("time row stays still after tap:", before === after ? "PASS" : `FAIL (${before} -> ${after})`);
// "Other" shows an exact end with the same day + time chips.
await dialog.getByRole("button", { name: L ? /^אחר$/ : /^Custom$/ }).tap();
const endChips = await dialog.getByRole("group", { name: L ? "שעת סיום" : "End time" }).count();
console.log("custom end uses time chips:", endChips === 1 && (await dialog.locator('input[type="time"]').count()) === 0 ? "PASS" : "FAIL");
await dialog.getByRole("button", { name: L ? /^4 שעות$/ : /^4 hours$/ }).tap();
await offscreen("later form");
await shot("later-chips");
// "Other date" opens the calendar and it must fit on screen.
await dialog.getByRole("button", { name: L ? /^תאריך אחר$/ : /^Other date$/ }).tap();
await offscreen("date picker open");
await shot("datepicker");
await page.getByRole("button", { name: L ? /^ביטול$/ : /^Cancel$/ }).last().tap(); // the calendar's, not the sheet's
await dialog.getByText("Kia Picanto").tap();
await shot("book-filled");
await dialog.getByRole("button", { name: L ? /^להזמין$/ : /^Book$/ }).tap();
await page.waitForTimeout(800);
const booked = execSync(`docker exec ${db} psql -U postgres -tAc "select to_char(start_at at time zone 'Asia/Jerusalem','DD HH24:MI') || '-' || to_char(end_at at time zone 'Asia/Jerusalem','HH24:MI') from bookings b join cars c on c.id=b.car_id where c.name='Kia Picanto'"`).toString().trim();
const tomorrowDay = String(new Date(Date.now() + 86400000).getDate()).padStart(2, "0");
console.log("book tomorrow 09:00-13:00 with chips:", booked === `${tomorrowDay} 09:00-13:00` ? `PASS (${booked})` : `FAIL (${booked || "nothing"})`);

// 3. Repeating booking, touch only
await page.getByRole("button", { name: L ? /^הזמנה חדשה$/ : /^New booking$/ }).tap();
// "Repeat every week" appears once a day is chosen (not for "Now").
await dialog.getByRole("button", { name: L ? /^מחר$/ : /^Tomorrow$/ }).tap();
await dialog.getByText(L ? /חוזר כל שבוע/ : /Repeat every week/).tap();
await measure("repeat");
await offscreen("repeat form");
await shot("repeat");
await dialog.getByText("Toyota Corolla").tap();
await dialog.getByRole("button", { name: L ? /^להזמין$/ : /^Book$/ }).tap();
await page.waitForTimeout(1000);
const series = execSync(`docker exec ${db} psql -U postgres -tAc "select count(*) from bookings where series_id is not null"`).toString().trim();
console.log("repeating booking:", Number(series) > 0 ? `PASS (${series} days)` : "FAIL");
await shot("after-series");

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
await page.goto(base + "/schedule?view=day");
await measure("schedule");
const row = page.locator("div.relative.h-14").nth(2);
const box = await row.boundingBox();
// Tap inside the visible part of the row (it is wider than the screen).
await page.touchscreen.tap(L ? 150 : width - 60, box.y + box.height / 2);
await page.waitForTimeout(600);
console.log("tap empty slot opens booking:", (await page.getByRole("dialog").count()) ? "PASS" : "FAIL");
await shot("slot-tap");
await page.keyboard.press("Escape");

// 6. Schedule → List: the group's upcoming bookings, from the Now page's "See all upcoming"
await page.goto(base + "/");
await page.getByRole("link", { name: L ? /כל ההזמנות הקרובות/ : /See all upcoming/ }).tap();
await page.waitForURL(/\/schedule/);
const main = page.locator("main");
await main.getByRole("heading", { name: L ? /^מחר/ : /^Tomorrow/ }).waitFor({ timeout: 8000 }).catch(() => {});
await measure("list");
await shot("list");
const kiaTomorrow = await main.getByRole("button", { name: /Kia Picanto/ }).count();
const repeating = await main.getByRole("heading", { name: L ? /^חוזרות$/ : /^Repeating$/ }).count();
const seriesDays = Number(execSync(`docker exec ${db} psql -U postgres -tAc "select count(*) from bookings where series_id is not null"`).toString().trim());
const listedSeriesDays = await main.getByRole("button", { name: /Toyota Corolla/ }).count();
console.log(
  "list shows upcoming bookings, repeating ones once:",
  kiaTomorrow >= 1 && repeating === 1 && listedSeriesDays <= 7 && seriesDays > listedSeriesDays
    ? `PASS (${listedSeriesDays} of ${seriesDays} series days listed)`
    : `FAIL (kia ${kiaTomorrow}, repeating ${repeating}, series days ${listedSeriesDays}/${seriesDays})`,
);
// The person filter is kept in the URL, so a reload keeps the view and the filter.
await page.getByRole("button", { name: "Dana" }).first().tap();
await page.waitForURL(/person=/);
await page.reload();
await page.getByText(L ? /אין הזמנות ב-30 הימים הקרובים/ : /Nothing booked in the next 30 days/).waitFor({ timeout: 8000 }).catch(() => {});
const kept = (await page.getByText(L ? /אין הזמנות ב-30 הימים הקרובים/ : /Nothing booked in the next 30 days/).count()) === 1;
console.log("list filter survives a reload:", kept && page.url().includes("person=") ? "PASS" : `FAIL (${page.url()})`);
await page.getByRole("button", { name: L ? /^כולם$/ : /^Everyone$/ }).tap();
// "Show more" reaches further ahead; "Book" on a day opens the sheet on that day.
const moreBefore = await main.getByRole("button", { name: L ? /להציג עוד/ : /Show more/ }).textContent();
await main.getByRole("button", { name: L ? /להציג עוד/ : /Show more/ }).tap();
await page.waitForTimeout(800);
const moreAfter = await main.getByRole("button", { name: L ? /להציג עוד/ : /Show more/ }).textContent();
console.log("show more extends the list:", moreBefore !== moreAfter ? "PASS" : "FAIL");
await main.getByRole("heading", { name: L ? /^מחר/ : /^Tomorrow/ }).locator("..").getByRole("button", { name: L ? /^להזמין$/ : /^Book$/ }).tap();
const tomorrowChip = page.getByRole("dialog").getByRole("button", { name: L ? /^מחר$/ : /^Tomorrow$/ });
await tomorrowChip.waitFor({ timeout: 8000 }).catch(() => {});
console.log("book from a day in the list:", (await tomorrowChip.getAttribute("aria-pressed")) === "true" ? "PASS" : "FAIL");
await offscreen("book from list");
await page.keyboard.press("Escape");

// 7. Schedule by person: who takes which car, and when. Rows (Day) / columns (Week) are people.
const tomorrowIso = new Date(Date.now() + 86400000).toISOString().slice(0, 10);
await page.goto(`${base}/schedule?view=week`);
await page.waitForTimeout(800);
// Phones first: content starts high on the screen (it was 312 px with four control rows).
const contentTop = await main.locator("[role=group][aria-label]").filter({ has: page.locator("button") }).first().evaluate((el) => {
  let n = el;
  while (n && !(n.className?.includes?.("rounded-3xl"))) n = n.parentElement;
  return Math.round((n ?? el).getBoundingClientRect().top + window.scrollY);
}).catch(() => 9999);
console.log("week content starts high on the screen:", contentTop < 290 ? `PASS (${contentTop}px)` : `FAIL (${contentTop}px)`);
// Swipe (forward in time: left in English, right in Hebrew) moves to the next week.
const weekLabel = () => main.locator("[aria-live=polite]").textContent();
const weekBefore = await weekLabel();
await page.evaluate((rtl) => {
  const el = document.querySelector("main .rounded-3xl");
  const fire = (type, x) => {
    const touch = new Touch({ identifier: 1, target: el, clientX: x, clientY: 400 });
    el.dispatchEvent(new TouchEvent(type, { bubbles: true, touches: type === "touchend" ? [] : [touch], changedTouches: [touch] }));
  };
  fire("touchstart", rtl ? 60 : 300);
  fire("touchend", rtl ? 300 : 60);
}, L);
await page.waitForTimeout(600);
const weekAfter = await weekLabel();
console.log("swipe moves to the next week:", weekBefore !== weekAfter ? `PASS (${weekAfter})` : "FAIL");
await page.getByRole("button", { name: L ? /^היום$/ : /^Today$/ }).tap();
await page.getByRole("button", { name: L ? /^לפי אדם$/ : /^By person$/ }).tap();
await page.waitForURL(/by=person/);
await page.waitForTimeout(800);
await measure("week by person");
await shot("week-by-person");
const kiaBlocks = await main.getByRole("button", { name: /Kia Picanto/ }).count();
console.log("week by person names the car:", kiaBlocks >= 1 ? `PASS (${kiaBlocks})` : "FAIL");
await page.goto(`${base}/schedule?view=day&by=person&date=${tomorrowIso}`);
await page.waitForTimeout(800);
const rowsByPerson = page.locator("div.relative.h-14");
const tapRow = async (i) => {
  const b = await rowsByPerson.nth(i).boundingBox();
  await page.touchscreen.tap(L ? 150 : width - 60, b.y + b.height / 2);
  await page.waitForTimeout(600);
  return page.getByRole("dialog").count();
};
const otherRow = await tapRow(1); // someone else's row: tapping a gap books nothing
const ownRow = await tapRow(0); // your own row, first
console.log("day by person: only your own row books on tap:", otherRow === 0 && ownRow === 1 ? "PASS" : `FAIL (other ${otherRow}, own ${ownRow})`);
await shot("day-by-person");
await page.keyboard.press("Escape");

// Sign out returns to the login page; signing back in keeps the bookings.
await page.goto(base + "/settings");
await page.getByRole("button", { name: L ? /^התנתקות$/ : /^Sign out$/ }).tap();
await page.waitForURL(base + "/login");
await page.getByRole("button", { name: "Alon", exact: true }).tap();
await page.waitForURL(base + "/");
await page.getByRole("listitem").nth(2).waitFor({ timeout: 8000 }).catch(() => {});
const rows = await page.getByRole("listitem").count();
console.log("sign out and back in:", rows >= 3 ? "PASS" : `FAIL (${rows} car rows)`);
await shot("signed-back-in");

// WCAG 1.4.10 Reflow with real data on screen: the page itself must never scroll sideways.
await page.goto(base + "/");
await page.waitForTimeout(800);
const overflow = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
console.log("page fits the screen with real bookings:", overflow <= 0 ? "PASS" : `FAIL (${overflow}px too wide)`);

console.log(`\nTap targets under 44px (${small.size}):`);
for (const [k, v] of small) console.log(`  ${v}  ${k}`);
if (errors.length) console.log("PAGE ERRORS:\n" + errors.join("\n"));
await browser.close();
