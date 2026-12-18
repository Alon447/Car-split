import { useState } from "react";
import { Time, type CalendarDate } from "@internationalized/date";
import { addDays, differenceInCalendarDays, startOfDay } from "date-fns";
import type { Booking } from "@/lib/supabase";
import { HOUR, MINUTE, calendarToDate, ceilToStep, combine, toCalendarDate, toTime } from "@/lib/time";
import { MAX_SERIES_DAYS, seriesSlots } from "../series";

/** "now" = start the moment you tap; "later" = pick a day and start time. */
export type StartMode = "now" | "later";
/** How long, the same choices everywhere. "custom" = an exact end picked with chips. */
export type Length = 1 | 2 | 4 | "evening" | "custom";
export const LENGTH_HOURS = [1, 2, 4] as const;
export const EVENING = new Time(22, 0);

export interface FormValues {
  mode: StartMode;
  length: Length;
  startDay: CalendarDate;
  startTime: Time;
  /** Used only when length is "custom". */
  endDay: CalendarDate;
  endTime: Time;
  repeat: boolean;
  weekdays: number[];
  untilDay: CalendarDate;
  carId: string | null;
  note: string;
}

export type FormError =
  | "endBeforeStart"
  | "inPast"
  | "tooLong"
  | "pickDays"
  | "untilBeforeStart"
  | "seriesTooLong";

const MAX_BOOKING_MS = 14 * 24 * HOUR;

/** The end a length means for a given start. */
export function endFor(start: Date, length: Exclude<Length, "custom">): Date {
  if (length === "evening") return combine(toCalendarDate(start), EVENING);
  return new Date(start.getTime() + length * HOUR);
}

function lengthOf(start: Date, end: Date): Length {
  const hours = (end.getTime() - start.getTime()) / HOUR;
  const preset = LENGTH_HOURS.find((h) => h === hours);
  if (preset) return preset;
  return end.getTime() === endFor(start, "evening").getTime() ? "evening" : "custom";
}

export function initialValues(opts: { booking?: Booking; car?: string; start?: string; end?: string }): FormValues {
  const start = opts.booking ? new Date(opts.booking.start_at) : opts.start ? new Date(opts.start) : ceilToStep(new Date());
  const end = opts.booking ? new Date(opts.booking.end_at) : opts.end ? new Date(opts.end) : new Date(start.getTime() + 2 * HOUR);
  const startDay = toCalendarDate(start);
  return {
    // A chosen start (schedule slot, Book again, editing) means "later".
    mode: opts.booking || opts.start ? "later" : "now",
    length: lengthOf(start, end),
    startDay,
    startTime: toTime(start),
    endDay: toCalendarDate(end),
    endTime: toTime(end),
    repeat: false,
    weekdays: [0, 1, 2, 3, 4], // Sun–Thu, the Israeli work week
    untilDay: startDay.add({ months: 1 }),
    carId: opts.booking?.car_id ?? opts.car ?? null,
    note: opts.booking?.note ?? "",
  };
}

/** Form state plus everything derived from it: the time window(s) and the first validation error. */
export function useBookingForm(initial: FormValues, editing: Booking | undefined, now: Date) {
  const [values, setValues] = useState(initial);
  const set = (patch: Partial<FormValues>) => setValues((v) => ({ ...v, ...patch }));

  const repeat = values.mode === "later" && values.repeat;
  const start = values.mode === "now" ? now : combine(values.startDay, values.startTime);
  // "Now + 2 hours" counts from the next 15-minute mark, so it ends on a round time.
  const lengthFrom = values.mode === "now" ? ceilToStep(now) : start;
  const end = values.length === "custom" ? combine(values.endDay, values.endTime) : endFor(lengthFrom, values.length);
  // A repeating booking's end time; earlier than the start means the next morning.
  const endTime = toTime(end);

  // Days in the past (e.g. earlier today) are left out.
  const slots = repeat
    ? seriesSlots({ weekdays: values.weekdays, startTime: values.startTime, endTime, startsOn: values.startDay, endsOn: values.untilDay }).filter(
        (s) => s.start > now,
      )
    : [];

  let error: FormError | null = null;
  if (repeat) {
    const days = differenceInCalendarDays(calendarToDate(values.untilDay), calendarToDate(values.startDay));
    if (days < 0) error = "untilBeforeStart";
    else if (days > MAX_SERIES_DAYS) error = "seriesTooLong";
    else if (slots.length === 0) error = "pickDays";
  } else {
    const startChanged = values.mode === "later" && (!editing || new Date(editing.start_at).getTime() !== start.getTime());
    if (end <= start) error = "endBeforeStart";
    else if (startChanged && start.getTime() < now.getTime() - 5 * MINUTE) error = "inPast";
    else if (end.getTime() - start.getTime() > MAX_BOOKING_MS) error = "tooLong";
  }

  // Bookings to check for conflicts: whole days around the chosen window.
  const lastDay = repeat ? calendarToDate(values.untilDay) : end;
  const range = [startOfDay(start), addDays(startOfDay(lastDay), 2)] as const;

  return { values, set, start, end, endTime, slots, repeat, error, range };
}
