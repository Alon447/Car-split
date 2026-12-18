// Notification texts in English and Hebrew. Times are shown in Israel time.

export type Lang = "en" | "he";
const TZ = "Asia/Jerusalem";
const LOCALE: Record<Lang, string> = { en: "en-GB", he: "he-IL" };
const LRI = "\u2066";
const PDI = "\u2069";

const WEEKDAYS: Record<Lang, string[]> = {
  en: ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"],
  he: ["א׳", "ב׳", "ג׳", "ד׳", "ה׳", "ו׳", "ש׳"],
};

function time(d: Date, lang: Lang) {
  const t = new Intl.DateTimeFormat(LOCALE[lang], { timeZone: TZ, hour: "2-digit", minute: "2-digit", hourCycle: "h23" }).format(d);
  return `${LRI}${t}${PDI}`;
}

function dayKey(d: Date) {
  return new Intl.DateTimeFormat("en-CA", { timeZone: TZ }).format(d); // YYYY-MM-DD
}

function day(d: Date, lang: Lang, now = new Date()) {
  const diff = Math.round((Date.parse(dayKey(d)) - Date.parse(dayKey(now))) / 86_400_000);
  if (diff === 0) return lang === "he" ? "היום" : "Today";
  if (diff === 1) return lang === "he" ? "מחר" : "Tomorrow";
  return new Intl.DateTimeFormat(LOCALE[lang], { timeZone: TZ, weekday: "short", day: "numeric", month: "short" }).format(d);
}

function range(start: Date, end: Date, lang: Lang) {
  return `${day(start, lang)} ${time(start, lang)}–${time(end, lang)}`;
}

export const messages = {
  took: (lang: Lang, who: string, end: Date) =>
    lang === "he" ? `${who} לקח/ה את הרכב עד ${time(end, lang)}` : `${who} took it until ${time(end, lang)}`,

  booked: (lang: Lang, who: string, start: Date, end: Date) =>
    lang === "he" ? `${who} הזמין/ה: ${range(start, end, lang)}` : `${who} booked it: ${range(start, end, lang)}`,

  series: (lang: Lang, who: string, weekdays: number[], from: string, to: string, until: Date) => {
    const days = weekdays.map((d) => WEEKDAYS[lang][d]).join(" ");
    const hours = `${LRI}${from.slice(0, 5)}–${to.slice(0, 5)}${PDI}`;
    const untilText = new Intl.DateTimeFormat(LOCALE[lang], { timeZone: TZ, day: "numeric", month: "short" }).format(until);
    return lang === "he"
      ? `${who} הזמין/ה כל שבוע: ${days} ${hours}, עד ${untilText}`
      : `${who} booked it every week: ${days} ${hours}, until ${untilText}`;
  },

  startsSoon: (lang: Lang, start: Date) =>
    lang === "he" ? `ההזמנה שלך מתחילה ב-${time(start, lang)}` : `Your booking starts at ${time(start, lang)}`,

  endsSoon: (lang: Lang, end: Date) =>
    lang === "he"
      ? `ההזמנה שלך מסתיימת ב-${time(end, lang)}. להחזיר או להאריך?`
      : `Your booking ends at ${time(end, lang)}. Return the car or extend.`,
};
