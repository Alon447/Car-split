// Groups and sign-in, touch only, with several accounts at once. Prints PASS/FAIL per flow.
// Usage (repo root, dev server + local DB running, Mailpit on :54324 for the email code):
//   node .kiro/skills/checking-ui/scripts/group-flows.mjs <width> <en|he>
// Output: PASS/FAIL lines, screenshots in .dev/shots/g-<lang>-<width>-*.png
// WARNING: removes groups, invites and accounts created by earlier runs from the LOCAL database.
import { chromium } from "playwright-core";
import { execSync } from "node:child_process";
import { mkdirSync } from "node:fs";

const width = Number(process.argv[2] ?? 360);
const lang = process.argv[3] ?? "en";
const L = lang === "he";
const T = (en, he) => (L ? he : en);
const base = "http://localhost:5174"; // `npm run dev:local` (local database), never the hosted project
mkdirSync(".dev/shots", { recursive: true });

const db = execSync('docker ps --format "{{.Names}}"').toString().split("\n").find((n) => n.includes("supabase_db")).trim();
const sql = (q) => execSync(`docker exec -i ${db} psql -U postgres -tA`, { input: q }).toString().trim();
// Back to the sample data: Family + Work, the five sample people, no invites.
sql(`delete from public.groups where id not in ('bbbbbbbb-0000-4000-8000-000000000001', 'bbbbbbbb-0000-4000-8000-000000000002');
     delete from public.group_invites;
     delete from auth.users where email not like '%@family.test' or email like 'new-%';`);

const browser = await chromium.launch({ channel: process.env.BROWSER ?? "msedge", headless: true });
const errors = [];
let n = 0;
async function person() {
  const ctx = await browser.newContext({
    viewport: { width, height: 740 }, isMobile: true, hasTouch: true, deviceScaleFactor: 2,
    timezoneId: "Asia/Jerusalem", locale: L ? "he-IL" : "en-GB",
  });
  const page = await ctx.newPage();
  page.on("pageerror", (e) => errors.push(String(e)));
  await page.goto(base + "/login");
  await page.evaluate((l) => { localStorage.clear(); localStorage.setItem("i18nextLng", l); }, lang);
  await page.reload();
  return page;
}
const shot = async (page, name) => {
  await page.waitForTimeout(500);
  await page.screenshot({ path: `.dev/shots/g-${lang}-${width}-${String(++n).padStart(2, "0")}-${name}.png` });
};
const pass = (label, ok, detail = "") => console.log(`${label}: ${ok ? "PASS" : "FAIL"}${detail ? ` (${detail})` : ""}`);
const has = async (page, re) => (await page.getByText(re).count()) > 0;

// 1. Alon (in Family and Work) switches groups: only that group's cars show.
const alon = await person();
await alon.getByRole("button", { name: "Alon", exact: true }).tap();
await alon.waitForURL(base + "/");
await alon.getByText("Mazda 3").first().waitFor();
await alon.getByRole("button", { name: T(/Switch group/, /החלפת קבוצה/) }).first().tap();
await alon.getByRole("dialog").getByText("Work", { exact: true }).tap();
await alon.getByText("Work van").first().waitFor({ timeout: 5000 }).catch(() => {});
pass("switch group shows only its cars", (await has(alon, "Work van")) && !(await has(alon, "Mazda 3")));
await shot(alon, "work-group");
await alon.getByRole("button", { name: T(/Switch group/, /החלפת קבוצה/) }).first().tap();
await alon.getByRole("dialog").getByText("Family", { exact: true }).tap();
await alon.getByText("Mazda 3").first().waitFor();

// 2. Alon (Family admin) makes an invite link on the Group page.
await alon.getByRole("link", { name: T(/^Group$/, /^קבוצה$/) }).tap();
await alon.getByRole("button", { name: T(/Create invite link/, /יצירת קישור הזמנה/) }).tap();
const link = (await alon.locator("bdi").filter({ hasText: "/join/" }).first().textContent())?.trim() ?? "";
pass("admin creates an invite link", /\/join\/[0-9a-f-]{36}$/.test(link), link.slice(-12));
await shot(alon, "invite");

// 3. A new person signs up, lands on the welcome screen, then opens the link and joins.
const newbie = await person();
await newbie.getByRole("button", { name: "New person" }).tap();
await newbie.getByRole("heading", { name: T(/Start a group/, /פתיחת קבוצה/) }).waitFor({ timeout: 8000 }).catch(() => {});
pass("no groups yet shows the welcome screen", await has(newbie, T(/Got an invite link/, /קיבלת קישור הזמנה/)));
await shot(newbie, "welcome");
await newbie.goto(link);
await newbie.getByText(T(/Alon invited you to Family/, /Alon הזמין\/ה אותך לקבוצה Family/)).waitFor({ timeout: 8000 }).catch(() => {});
pass("join page names the group and inviter", await has(newbie, T(/invited you to Family/, /אותך לקבוצה Family/)));
await shot(newbie, "join");
await newbie.getByRole("button", { name: T(/^Join$/, /^הצטרפות$/) }).tap();
await newbie.waitForURL(base + "/");
await newbie.getByText("Mazda 3").first().waitFor({ timeout: 8000 }).catch(() => {});
pass("joined: sees the group's cars", await has(newbie, "Mazda 3"));
await newbie.getByRole("link", { name: T(/^Group$/, /^קבוצה$/) }).tap();
await newbie.getByText(T(/ask an admin/, /לבקש את הקישור/)).waitFor({ timeout: 5000 }).catch(() => {});
pass("members see no invite controls", (await has(newbie, T(/ask an admin/, /לבקש את הקישור/))) && !(await has(newbie, T(/New link/, /קישור חדש/))));
await shot(newbie, "group-member");

// 4. Alon resets the link; the old one is refused for someone else.
await alon.reload();
await alon.getByRole("button", { name: T(/^New link$/, /^קישור חדש$/) }).tap();
await alon.getByRole("alertdialog").getByRole("button", { name: T(/^New link$/, /^קישור חדש$/) }).tap();
await alon.waitForTimeout(800);
const late = await person();
await late.getByRole("button", { name: "New person" }).tap();
await late.getByRole("heading", { name: T(/Start a group/, /פתיחת קבוצה/) }).waitFor({ timeout: 8000 }).catch(() => {});
await late.goto(link);
await late.getByText(T(/has expired/, /פג התוקף/)).waitFor({ timeout: 8000 }).catch(() => {});
pass("a reset link is refused", await has(late, T(/has expired/, /פג התוקף/)));
await shot(late, "expired");

// 5. The late person starts their own group and is its admin (can add a car).
await late.getByRole("button", { name: T(/Go to the app/, /מעבר לאפליקציה/) }).tap();
await late.getByRole("textbox", { name: T(/Group name/, /שם הקבוצה/) }).fill(T("Roommates", "שותפים"));
await late.getByRole("button", { name: T(/^Create group$/, /^יצירת קבוצה$/) }).tap();
await late.getByRole("button", { name: T(/Add a car/, /הוספת רכב/) }).waitFor({ timeout: 8000 }).catch(() => {});
pass("create a group, admin is offered to add a car", await has(late, T(/Add a car/, /הוספת רכב/)));
await shot(late, "new-group");

// 6. Sign in with an email code (read from Mailpit).
const coder = await person();
const email = `code-${Date.now()}@example.test`;
await coder.getByRole("textbox", { name: T(/^Email/, /^אימייל/) }).fill(email);
await coder.getByRole("button", { name: T(/Email me a code/, /שליחת קוד למייל/) }).tap();
await coder.getByRole("textbox", { name: T(/^Code/, /^קוד/) }).waitFor({ timeout: 8000 });
let code = null;
for (let i = 0; i < 20 && !code; i++) {
  await coder.waitForTimeout(500);
  const list = await (await fetch("http://127.0.0.1:54324/api/v1/messages")).json();
  const msg = list.messages?.find((m) => m.To?.some((t) => t.Address === email));
  code = msg?.Snippet?.match(/\b(\d{6})\b/)?.[1] ?? null;
}
await shot(coder, "code");
await coder.getByRole("textbox", { name: T(/^Code/, /^קוד/) }).fill(code ?? "000000");
await coder.getByRole("button", { name: T(/^Sign in$/, /^כניסה$/) }).tap();
await coder.getByRole("heading", { name: T(/Start a group/, /פתיחת קבוצה/) }).waitFor({ timeout: 8000 }).catch(() => {});
pass("email code sign-in", !!code && (await has(coder, T(/Got an invite link/, /קיבלת קישור הזמנה/))), code ? "" : "no email in Mailpit");

const overflow = await late.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
pass("pages fit the screen", overflow <= 0, overflow > 0 ? `${overflow}px too wide` : "");
if (errors.length) console.log("PAGE ERRORS:\n" + errors.join("\n"));
await browser.close();
