import { useState } from "react";
import { Time, type CalendarDate } from "@internationalized/date";
import { addDays, differenceInCalendarDays, startOfDay } from "date-fns";
import type { Booking } from "@/lib/supabase";
import { HOUR, MINUTE, calendarToDate, ceilToStep, combine, toCalendarDate, toTime } from "@/lib/time";
import { MAX_SERIES_DAYS, seriesSlots } from "../series";

/** "now" = start the moment you tap Book; "later" = pick a start date and time. */
export type StartMode = "now" | "later";
export type Duration = "1h" | "2h" | "4h" | "tonight" | "custom";

export interface FormValues {
  mode: StartMode;
  duration: Duration;
  /** Return time for mode "now" + duration "custom". */
  returnBy: Time;
  startDay: CalendarDate;
  startTime: Time;
  endDay: CalendarDate;
  endTime: Time;
  /** "Later": show an exact end instead of the length chips. */
  customEnd: boolean;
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
const TONIGHT = new Time(22, 0);

export function initialValues(opts: { booking?: Booking; car?: string; start?: string; end?: string }): FormValues {
  const start = opts.booking ? new Date(opts.booking.start_at) : opts.start ? new Date(opts.start) : ceilToStep(new Date());
  const end = opts.booking ? new Date(opts.booking.end_at) : opts.end ? new Date(opts.end) : new Date(start.getTime() + 2 * HOUR);
  const startDay = toCalendarDate(start);
  const hours = (end.getTime() - start.getTime()) / HOUR;
  return {
    // A chosen start (schedule slot, Book again, editing) means "later".
    mode: opts.booking || opts.start ? "later" : "now",
    duration: "2h",
    returnBy: toTime(ceilToStep(new Date(Date.now() + 3 * HOUR))),
    startDay,
    startTime: toTime(start),
    endDay: toCalendarDate(end),
    endTime: toTime(end),
    // An edited booking of odd length opens with its exact end showing.
    customEnd: ![1, 2, 4].includes(hours) && !(end.getHours() === 22 && end.getMinutes() === 0),
    repeat: false,
    weekdays: [0, 1, 2, 3, 4], // Sun–Thu, the Israeli work week
    untilDay: startDay.add({ months: 1 }),
    carId: opts.booking?.car_id ?? opts.car ?? null,
    note: opts.booking?.note ?? "",
  };
}

/** End of a "start now" booking. A return time earlier than now means tomorrow. */
export function nowEnd(values: FormValues, now: Date): Date {
  const today = toCalendarDate(now);
  switch (values.duration) {
    case "tonight":
      return combine(today, TONIGHT);
    case "custom": {
      const end = combine(today, values.returnBy);
      return end <= now ? addDays(end, 1) : end;
    }
    default:
      return ceilToStep(new Date(now.getTime() + { "1h": 1, "2h": 2, "4h": 4 }[values.duration] * HOUR));
  }
}

/** Form state plus everything derived from it: the time window(s) and the first validation error. */
export function useBookingForm(initial: FormValues, editing: Booking | undefined, now: Date) {
  const [values, setValues] = useState(initial);
  const set = (patch: Partial<FormValues>) => setValues((v) => ({ ...v, ...patch }));

  const repeat = values.mode === "later" && values.repeat;
  const start = values.mode === "now" ? now : combine(values.startDay, values.startTime);
  const end = values.mode === "now" ? nowEnd(values, now) : combine(values.endDay, values.endTime);

  // Days in the past (e.g. earlier today) are left out.
  const slots = repeat
    ? seriesSlots({
        weekdays: values.weekdays,
        startTime: values.startTime,
        endTime: values.endTime,
        startsOn: values.startDay,
        endsOn: values.untilDay,
      }).filter((s) => s.start > now)
    : [];

  let error: FormError | null = null;
  if (repeat) {
    const days = differenceInCalendarDays(calendarToDate(values.untilDay), calendarToDate(values.startDay));
    if (days < 0) error = "untilBeforeStart";
    else if (days > MAX_SERIES_DAYS) error = "seriesTooLong";
    else if (slots.length === 0) error = "pickDays";
  } else if (values.mode === "later") {
    const startChanged = !editing || new Date(editing.start_at).getTime() !== start.getTime();
    if (end <= start) error = "endBeforeStart";
    else if (startChanged && start.getTime() < now.getTime() - 5 * MINUTE) error = "inPast";
    else if (end.getTime() - start.getTime() > MAX_BOOKING_MS) error = "tooLong";
  } else if (end <= start) {
    error = "endBeforeStart";
  }

  // Bookings to check for conflicts: whole days around the chosen window.
  const lastDay = values.mode === "now" ? toCalendarDate(end) : repeat ? values.untilDay : values.endDay;
  const range = [startOfDay(values.mode === "now" ? now : calendarToDate(values.startDay)), addDays(calendarToDate(lastDay), 2)] as const;

  return { values, set, start, end, slots, repeat, error, range };
}
