// A family week: 5 people on their own phones sharing 3 cars at the same time. Touch only.
// Checks live updates between phones, two people booking the same slot, who may change what,
// a weekly booking blocking others, admin cancel + Undo, and a busy fortnight of bookings.
// Usage (repo root, `npm run db:start` + `npm run dev:local` running):
//   node .kiro/skills/checking-ui/scripts/family-flows.mjs <width> <en|he>
// Output: PASS/FAIL lines, screenshots in .dev/shots/f-<lang>-<width>-*.png
// WARNING: replaces all bookings of the sample "Family" group in the LOCAL database.
import { chromium } from "playwright-core";
import { execSync } from "node:child_process";
import { mkdirSync } from "node:fs";

const width = Number(process.argv[2] ?? 390);
const lang = process.argv[3] ?? "he";
const L = lang === "he";
const T = (en, he) => (L ? he : en);
const base = "http://localhost:5174"; // `npm run dev:local` (local database), never the hosted project
mkdirSync(".dev/shots", { recursive: true });

// Sample data from supabase/local.sql.
const FAMILY = "bbbbbbbb-0000-4000-8000-000000000001";
const ID = { Alon: 1, Dana: 2, Yossi: 3, Noa: 4, Itay: 5 };
const uid = (name) => `aaaaaaaa-0000-4000-8000-00000000000${ID[name]}`;
const CAR = { mazda: "cccccccc-0000-4000-8000-000000000001", toyota: "cccccccc-0000-4000-8000-000000000002", kia: "cccccccc-0000-4000-8000-000000000003" };

const db = execSync('docker ps --format "{{.Names}}"').toString().split("\n").find((n) => n.includes("supabase_db")).trim();
const sql = (q) => execSync(`docker exec -i ${db} psql -U postgres -tA -v ON_ERROR_STOP=1`, { input: q }).toString().trim();
/** Run SQL as a signed-in app user, so RLS and triggers apply exactly as in the app. */
const sqlAs = (name, q) =>
  sql(`begin; select set_config('role','authenticated',true), set_config('request.jwt.claims','{"sub":"${uid(name)}","role":"authenticated"}',true) \\g /dev/null
${q}
commit;`);

/** A wall-clock time in Israel, `days` from today. */
function il(days, hhmm) {
  const ymd = new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Jerusalem" }).format(new Date(Date.now() + days * 864e5));
  const guess = new Date(`${ymd}T${hhmm}:00Z`);
  const offset = new Date(guess.toLocaleString("en-US", { timeZone: "Asia/Jerusalem" })) - new Date(guess.toLocaleString("en-US", { timeZone: "UTC" }));
  return new Date(guess.getTime() - offset);
}
const weekdayIL = (days) => new Date(il(days, "12:00").toLocaleString("en-US", { timeZone: "Asia/Jerusalem" })).getDay();

sql(`delete from public.bookings where group_id = '${FAMILY}'; delete from public.booking_series where group_id = '${FAMILY}';`);

const browser = await chromium.launch({ channel: process.env.BROWSER ?? "msedge", headless: true });
const errors = [];
let n = 0;
async function phone(name) {
  const ctx = await browser.newContext({
    viewport: { width, height: 760 }, isMobile: true, hasTouch: true, deviceScaleFactor: 2,
    timezoneId: "Asia/Jerusalem", locale: L ? "he-IL" : "en-GB",
  });
  const page = await ctx.newPage();
  page.on("pageerror", (e) => errors.push(`${name}: ${e}`));
  await page.goto(base + "/login");
  await page.evaluate((l) => { localStorage.clear(); localStorage.setItem("i18nextLng", l); localStorage.setItem("car-split.group", "bbbbbbbb-0000-4000-8000-000000000001"); }, lang);
  await page.reload();
  await page.getByRole("button", { name, exact: true }).tap();
  await page.waitForURL(base + "/");
  await page.getByText("Mazda 3").first().waitFor();
  return page;
}
const shot = async (page, name) => {
  await page.waitForTimeout(400);
  await page.screenshot({ path: `.dev/shots/f-${lang}-${width}-${String(++n).padStart(2, "0")}-${name}.png` });
};
const pass = (label, ok, detail = "") => console.log(`${label}: ${ok ? "PASS" : "FAIL"}${detail ? ` (${detail})` : ""}`);
const appears = (page, text, timeout = 6000) => page.getByText(text).first().waitFor({ timeout }).then(() => true, () => false);
const carRow = (page, car) => page.getByRole("listitem").filter({ hasText: car });
const openSheet = (page, params) => page.goto(`${base}/?${new URLSearchParams(params)}`);

const [alon, dana, yossi, noa] = await Promise.all(["Alon", "Dana", "Yossi", "Noa"].map(phone));

// 1. Dana takes the Mazda for 2 hours; Alon's phone shows it without a reload.
await carRow(dana, "Mazda 3").getByRole("button", { name: T(/^Book$/, /^להזמין$/) }).tap();
await dana.getByText(T(/^2 hours$/, /^שעתיים$/)).first().tap();
await dana.getByRole("dialog").getByRole("button", { name: T(/^Take now$/, /^לקחת עכשיו$/) }).tap();
pass("others see a taken car live", await appears(carRow(alon, "Mazda 3"), T(/Dana, until/, /Dana, עד/), 8000));
await shot(alon, "alon-sees-dana");
const danaMazda = sql(`select id from bookings where car_id = '${CAR.mazda}' and user_id = '${uid("Dana")}' limit 1;`);

// 2. Yossi and Noa both try the Toyota tomorrow 09:00-13:00. Only one booking may exist.
const slot = { sheet: "book", car: CAR.toyota, start: il(1, "09:00").toISOString(), end: il(1, "13:00").toISOString() };
await Promise.all([openSheet(yossi, slot), openSheet(noa, slot)]);
await Promise.all([yossi, noa].map((p) => p.getByRole("dialog").getByRole("button", { name: T(/^Book$/, /^להזמין$/) }).waitFor()));
await yossi.getByRole("dialog").getByRole("button", { name: T(/^Book$/, /^להזמין$/) }).tap();
await noa.getByRole("dialog").getByRole("button", { name: T(/^Book$/, /^להזמין$/) }).tap({ timeout: 3000 }).catch(() => {});
await noa.waitForTimeout(1500);
const toyota = sql(`select p.name from bookings b join profiles p on p.id = b.user_id where b.car_id = '${CAR.toyota}' and b.start_at = '${slot.start}';`).split("\n").filter(Boolean);
const noaTold = (await noa.getByText(T(/Someone just booked|Taken by Yossi/, /מישהו הזמין|תפוס על ידי Yossi/)).count()) > 0;
pass("two people, same car and time: one booking, the other is told", toyota.length === 1 && noaTold, toyota.join(",") || "none");
await shot(noa, "noa-conflict");
const yossiToyota = sql(`select id from bookings where car_id = '${CAR.toyota}' and start_at = '${slot.start}' limit 1;`);

// 3. Who may change Dana's booking: not Yossi (member), yes Alon (admin).
await openSheet(yossi, { sheet: "booking", id: danaMazda });
const yossiReadOnly = await appears(yossi, T(/Only Dana can change/, /רק Dana יכול\/ה לשנות/));
const yossiReturn = await yossi.getByRole("button", { name: T(/Return now/, /להחזיר עכשיו/) }).count();
pass("a member can't change someone else's booking", yossiReadOnly && yossiReturn === 0);
await shot(yossi, "yossi-readonly");
await openSheet(alon, { sheet: "booking", id: danaMazda });
pass("the admin can change anyone's booking", await appears(alon, T(/Return now/, /להחזיר עכשיו/)));
await alon.goto(base + "/");

// 4. Dana returns the Mazda; it shows as free on Alon's phone without a reload.
await openSheet(dana, { sheet: "booking", id: danaMazda });
await dana.getByRole("button", { name: T(/Return now/, /להחזיר עכשיו/) }).tap();
await carRow(alon, "Mazda 3").getByText(T(/^Free/, /^פנוי/)).first().waitFor({ timeout: 8000 }).catch(() => {});
pass("a returned car is free for everyone right away", (await carRow(alon, "Mazda 3").getByText(T(/^Free/, /^פנוי/)).count()) > 0);

// 5. Itay has the Kia every Sun-Thu 07:30-17:00 for two weeks; Dana can't book over it.
const days = Array.from({ length: 14 }, (_, i) => i + 2).filter((d) => weekdayIL(d) <= 4);
const slots = days.map((d) => ({ start_at: il(d, "07:30").toISOString(), end_at: il(d, "17:00").toISOString() }));
sqlAs("Itay", `select public.create_series('${CAR.kia}', '${uid("Itay")}', '{0,1,2,3,4}', '07:30', '17:00',
  '${days[0]}'::int + current_date, '${days.at(-1)}'::int + current_date, '', '${JSON.stringify(slots)}'::jsonb);`);
const seriesDays = Number(sql(`select count(*) from bookings where car_id = '${CAR.kia}' and series_id is not null;`));
pass("weekly booking creates one booking per day", seriesDays === days.length, `${seriesDays} of ${days.length}`);
await openSheet(dana, { sheet: "book", car: CAR.kia, start: il(days[0], "08:00").toISOString(), end: il(days[0], "10:00").toISOString() });
pass("the weekly booking blocks others, by name", await appears(dana.getByRole("dialog"), T(/Taken by Itay/, /תפוס על ידי Itay/)));
await shot(dana, "dana-kia-taken");
await dana.goto(base + "/");

// 6. Alon (admin) cancels Yossi's Toyota booking, then taps Undo: it comes back.
await openSheet(alon, { sheet: "booking", id: yossiToyota });
await alon.getByRole("button", { name: T(/^Cancel booking$/, /^ביטול הזמנה$/) }).tap();
await alon.getByRole("alertdialog").getByRole("button", { name: T(/^Cancel booking$/, /^ביטול הזמנה$/) }).tap();
const gone = await appears(alon, T(/Booking cancelled/, /ההזמנה בוטלה/));
await alon.getByRole("button", { name: T(/^Undo$/, /^ביטול הפעולה$/) }).tap();
await alon.waitForTimeout(1500);
const back = sql(`select p.name from bookings b join profiles p on p.id = b.user_id where b.car_id = '${CAR.toyota}' and b.start_at = '${slot.start}';`);
pass("admin cancels for someone, Undo brings it back", gone && back === "Yossi", back || "missing");

// 7. Only the family's cars: Dana isn't in the Work group and never sees its van.
await dana.reload();
await dana.getByText("Mazda 3").first().waitFor();
pass("other groups' cars stay hidden", (await dana.getByText("Work van").count()) === 0);

// 8. A busy fortnight: ~2 bookings per car per day for everyone, then open the app.
const people = Object.keys(ID);
const rows = [];
for (let d = 1; d <= 14; d++)
  for (const [i, car] of [CAR.mazda, CAR.toyota, CAR.kia].entries())
    for (const [j, [s, e]] of [["06:00", "07:15"], ["17:30", "21:00"]].entries())
      rows.push(`('${car}', '${uid(people[(d + i + j) % people.length])}', '${il(d, s).toISOString()}', '${il(d, e).toISOString()}')`);
sql(`insert into public.bookings (car_id, user_id, start_at, end_at) values ${rows.join(",\n")} on conflict do nothing;`);
const total = Number(sql(`select count(*) from bookings where group_id = '${FAMILY}';`));
const t0 = Date.now();
await alon.goto(base + "/");
await carRow(alon, "Kia Picanto").first().waitFor();
const loadMs = Date.now() - t0;
pass("busy family: the Now page opens fast", loadMs < 3000, `${total} bookings, ${loadMs} ms`);
await shot(alon, "busy-now");
await alon.goto(base + "/schedule");
await alon.getByText(T(/^Week$/, /^שבוע$/)).first().tap();
await alon.waitForTimeout(1200);
const fits = await alon.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth);
pass("busy week view fits the screen", fits);
await shot(alon, "busy-week");
// Month view: a calendar of days; tapping a day opens it in the day view.
await alon.getByText(T(/^Month$/, /^חודש$/)).first().tap();
await alon.waitForTimeout(1000);
const dayCells = alon.getByRole("button", { name: T(/\d+\/\d+, ([1-9]\d* bookings|1 booking)$/, /\d+\/\d+, ([1-9]\d* הזמנות|הזמנה אחת)$/) });
const busyDays = await dayCells.count();
const monthFits = await alon.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth);
pass("month view shows booked days and fits", busyDays >= 10 && monthFits, `${busyDays} days with bookings`);
await shot(alon, "busy-month");
await dayCells.first().tap();
await alon.waitForTimeout(800);
// The day's bookings open in a sheet over the month; a booking opens from there and Back returns.
const daySheet = alon.getByRole("dialog");
const dayRows = await daySheet.getByRole("button", { name: /Mazda 3|Toyota Corolla|Kia Picanto/ }).count();
const monthLabel = (await dayCells.first().getAttribute("aria-label")) ?? "";
const expected = Number(monthLabel.match(/(\d+) (bookings|הזמנות)$/)?.[1] ?? (/(1 booking|הזמנה אחת)$/.test(monthLabel) ? 1 : 0));
await shot(alon, "month-day-sheet");
pass("tapping a day in the month lists its bookings in a sheet", dayRows > 0 && dayRows === expected && alon.url().includes("sheet=day"), `${dayRows} of ${expected}`);
await daySheet.getByRole("button", { name: /Mazda 3|Toyota Corolla|Kia Picanto/ }).first().tap();
await alon.waitForURL(/sheet=booking/);
await alon.goBack();
await alon.waitForURL(/sheet=day/);
pass("Back from a booking returns to the day sheet", (await alon.getByRole("dialog").count()) === 1);
await alon.keyboard.press("Escape");
await alon.goto(base + "/my");
await alon.waitForTimeout(1000);
const mine = Number(sql(`select count(*) from bookings where user_id = '${uid("Alon")}' and end_at > now() and group_id = '${FAMILY}';`));
pass("My bookings lists Alon's upcoming bookings", (await alon.getByRole("main").getByRole("button").count()) >= Math.min(mine, 5), `${mine} upcoming`);

pass("no page errors on any phone", errors.length === 0, errors.slice(0, 3).join(" | "));
await browser.close();
