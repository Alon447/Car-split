import { CalendarDate, Time } from "@internationalized/date";
import { addDays, differenceInCalendarDays, startOfDay } from "date-fns";

export const MINUTE = 60_000;
export const HOUR = 60 * MINUTE;
export const STEP_MINUTES = 15;

/** Round up to the next 15-minute mark. */
export function ceilToStep(date: Date): Date {
  const step = STEP_MINUTES * MINUTE;
  return new Date(Math.ceil(date.getTime() / step) * step);
}

/** Round down to the previous 15-minute mark. */
export function floorToStep(date: Date): Date {
  const step = STEP_MINUTES * MINUTE;
  return new Date(Math.floor(date.getTime() / step) * step);
}

export function toCalendarDate(date: Date): CalendarDate {
  return new CalendarDate(date.getFullYear(), date.getMonth() + 1, date.getDate());
}

export function toTime(date: Date): Time {
  return new Time(date.getHours(), date.getMinutes());
}

/** Combine a calendar day and a time of day into a local Date. */
export function combine(day: CalendarDate, time: Time): Date {
  return new Date(day.year, day.month - 1, day.day, time.hour, time.minute);
}

export function calendarToDate(day: CalendarDate): Date {
  return new Date(day.year, day.month - 1, day.day);
}

/** "HH:mm" for SQL `time` columns, and back. */
export function timeToSql(time: Time): string {
  return `${String(time.hour).padStart(2, "0")}:${String(time.minute).padStart(2, "0")}`;
}

export function sqlToTime(value: string): Time {
  const [h, m] = value.split(":").map(Number);
  return new Time(h, m);
}

export function dateToSql(day: CalendarDate): string {
  return day.toString(); // YYYY-MM-DD
}

export function formatTime(date: Date, locale: string): string {
  return new Intl.DateTimeFormat(locale, { hour: "2-digit", minute: "2-digit", hourCycle: "h23" }).format(date);
}

/** Wrap in Unicode LTR isolates so "08:00–12:00" keeps its order inside Hebrew text. */
export function ltr(text: string): string {
  return `\u2066${text}\u2069`;
}

/** "08:00–12:00", safe inside right-to-left text. */
export function formatTimeRange(start: Date, end: Date, locale: string): string {
  return ltr(`${formatTime(start, locale)}–${formatTime(end, locale)}`);
}

/**
 * A day, everywhere in the app: "יום ראשון 20/12" in Hebrew, "Sun 20/12" in English.
 * Day/month as numbers (not "20 בדצמ׳"), as the family reads dates. Kept LTR inside RTL text.
 */
/** "20/12": day and month as numbers (no isolate; wrap it when it sits inside a sentence). */
export function formatDayMonth(date: Date): string {
  return `${date.getDate()}/${date.getMonth() + 1}`;
}

export function formatShortDate(date: Date, locale: string): string {
  const weekday = new Intl.DateTimeFormat(locale, { weekday: locale.startsWith("he") ? "long" : "short" }).format(date);
  return `${weekday} ${ltr(formatDayMonth(date))}`;
}

export function formatLongDate(date: Date, locale: string): string {
  return new Intl.DateTimeFormat(locale, { weekday: "long", day: "numeric", month: "long" }).format(date);
}

/** "Today" / "Tomorrow" / "Yesterday" or a short date. `labels` comes from i18n. */
export function formatDay(
  date: Date,
  locale: string,
  labels: { today: string; tomorrow: string; yesterday: string },
  now = new Date(),
): string {
  const diff = differenceInCalendarDays(date, now);
  if (diff === 0) return labels.today;
  if (diff === 1) return labels.tomorrow;
  if (diff === -1) return labels.yesterday;
  return formatShortDate(date, locale);
}

/** "Today 08:00–12:00", "Tomorrow 22:00 – Fri 08:00". */
export function formatRange(
  start: Date,
  end: Date,
  locale: string,
  labels: { today: string; tomorrow: string; yesterday: string },
  now = new Date(),
): string {
  const startDay = formatDay(start, locale, labels, now);
  const sameDay = differenceInCalendarDays(end, start) === 0 || (end.getTime() === addDays(startOfDay(start), 1).getTime());
  if (sameDay) return `${startDay} ${formatTimeRange(start, end, locale)}`;
  return `${startDay} ${ltr(formatTime(start, locale))} – ${formatDay(end, locale, labels, now)} ${ltr(formatTime(end, locale))}`;
}
