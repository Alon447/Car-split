// Screenshots the main screens at phone widths and reports horizontal overflow.
// Usage (repo root, dev server + local DB running):
//   node .kiro/skills/checking-ui/scripts/screens.mjs <light|dark> <widths,comma> <en|he>
//   e.g. node .kiro/skills/checking-ui/scripts/screens.mjs dark 360,390 he
// Output: .dev/shots/phone-<theme>-<lang>-<width>-<screen>.png
// WARNING: replaces all bookings in the LOCAL Docker database with 3 sample ones.
// Browser: installed Edge by default; set BROWSER=chrome to use Chrome.
import { chromium } from "playwright-core";
import { execSync } from "node:child_process";
import { mkdirSync } from "node:fs";

const theme = process.argv[2] ?? "dark";
const widths = (process.argv[3] ?? "360").split(",").map(Number);
const lang = process.argv[4] ?? "en";
mkdirSync(".dev/shots", { recursive: true });

const db = execSync('docker ps --format "{{.Names}}"').toString().split("\n").find((n) => n.includes("supabase_db")).trim();
// Seeding in-progress bookings needs to skip the "no start in the past" trigger (local test DB only).
const sql = `set session_replication_role = replica; delete from bookings; delete from booking_series;
insert into bookings (car_id,user_id,start_at,end_at,note)
select (select id from cars where name='Mazda 3'), (select id from profiles where name='Alon'), now() - interval '30 minutes', now() + interval '90 minutes', null
union all select (select id from cars where name='Toyota Corolla'), (select id from profiles where name='Dana'), now() + interval '1 hour', now() + interval '4 hours', 'Gym'
union all select (select id from cars where name='Kia Picanto'), (select id from profiles where name='Yossi'), now() - interval '2 hours', now() + interval '2 hours', null;`;
execSync(`docker exec -i ${db} psql -U postgres`, { input: sql });

const browser = await chromium.launch({ channel: process.env.BROWSER ?? "msedge", headless: true });
for (const width of widths) {
  const ctx = await browser.newContext({ viewport: { width, height: width < 360 ? 568 : 780 }, hasTouch: true, isMobile: true, deviceScaleFactor: 2, timezoneId: "Asia/Jerusalem" });
  const page = await ctx.newPage();
  const base = "http://localhost:5173";
  await page.goto(base + "/login");
  await page.evaluate(([t, l]) => {
    localStorage.clear();
    localStorage.setItem("boardui:theme", t);
    localStorage.setItem("i18nextLng", l);
  }, [theme, lang]);
  await page.goto(base + "/login");
  await page.getByRole("button", { name: "Alon", exact: true }).click(); // local test sign-in
  await page.waitForURL(base + "/");

  const check = async (name) => {
    await page.waitForTimeout(700);
    const overflow = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
    const file = `.dev/shots/phone-${theme}-${lang}-${width}-${name}.png`;
    await page.screenshot({ path: file });
    console.log(`${width}px ${name}: ${overflow > 0 ? `OVERFLOW ${overflow}px` : "fits"}  (${file})`);
  };

  await check("now");
  await page.goto(base + "/schedule");
  await check("schedule");
  await page.goto(base + "/?sheet=book");
  await check("book");
  await page.goto(base + "/settings");
  await check("settings");
  await ctx.close();
}
await browser.close();
