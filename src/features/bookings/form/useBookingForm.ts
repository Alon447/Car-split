import { useState } from "react";
import type { CalendarDate, Time } from "@internationalized/date";
import { addDays, differenceInCalendarDays, startOfDay } from "date-fns";
import type { Booking } from "@/lib/supabase";
import { HOUR, MINUTE, calendarToDate, ceilToStep, combine, toCalendarDate, toTime } from "@/lib/time";
import { MAX_SERIES_DAYS, seriesSlots } from "../series";

export interface FormValues {
  startDay: CalendarDate;
  startTime: Time;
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

export function initialValues(opts: { booking?: Booking; car?: string; start?: string; end?: string }): FormValues {
  const start = opts.booking ? new Date(opts.booking.start_at) : opts.start ? new Date(opts.start) : ceilToStep(new Date());
  const end = opts.booking ? new Date(opts.booking.end_at) : opts.end ? new Date(opts.end) : new Date(start.getTime() + 2 * HOUR);
  const startDay = toCalendarDate(start);
  return {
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
export function useBookingForm(initial: FormValues, editing?: Booking) {
  const [values, setValues] = useState(initial);
  const set = (patch: Partial<FormValues>) => setValues((v) => ({ ...v, ...patch }));

  const start = combine(values.startDay, values.startTime);
  const end = combine(values.endDay, values.endTime);

  const now = new Date();
  // Days in the past (e.g. earlier today) are left out.
  const slots = values.repeat
    ? seriesSlots({
        weekdays: values.weekdays,
        startTime: values.startTime,
        endTime: values.endTime,
        startsOn: values.startDay,
        endsOn: values.untilDay,
      }).filter((s) => s.start > now)
    : [];

  let error: FormError | null = null;
  if (values.repeat) {
    const days = differenceInCalendarDays(calendarToDate(values.untilDay), calendarToDate(values.startDay));
    if (days < 0) error = "untilBeforeStart";
    else if (days > MAX_SERIES_DAYS) error = "seriesTooLong";
    else if (slots.length === 0) error = "pickDays";
  } else {
    const startChanged = !editing || new Date(editing.start_at).getTime() !== start.getTime();
    if (end <= start) error = "endBeforeStart";
    else if (startChanged && start.getTime() < now.getTime() - 5 * MINUTE) error = "inPast";
    else if (end.getTime() - start.getTime() > MAX_BOOKING_MS) error = "tooLong";
  }

  // Bookings to check for conflicts: whole days around the chosen window.
  const range = [
    startOfDay(calendarToDate(values.startDay)),
    addDays(calendarToDate(values.repeat ? values.untilDay : values.endDay), 2),
  ] as const;

  return { values, set, start, end, slots, error, range };
}
