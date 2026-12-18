import type { CalendarDate, Time } from "@internationalized/date";
import { addDays } from "date-fns";
import { calendarToDate, combine, toCalendarDate } from "@/lib/time";

export interface WeeklyRule {
  /** 0 = Sunday … 6 = Saturday. */
  weekdays: number[];
  startTime: Time;
  endTime: Time;
  startsOn: CalendarDate;
  endsOn: CalendarDate;
}

export const MAX_SERIES_DAYS = 183;

/**
 * Group weekdays into runs for display: [0,1,2,3,4] → [[0,4]], [0,2] → [[0,0],[2,2]].
 * Runs of 3+ days read as a range ("Sun–Thu").
 */
export function weekdayRuns(weekdays: number[]): [number, number][] {
  const sorted = [...weekdays].sort((a, b) => a - b);
  const runs: [number, number][] = [];
  for (const d of sorted) {
    const last = runs[runs.length - 1];
    if (last && d === last[1] + 1) last[1] = d;
    else runs.push([d, d]);
  }
  return runs;
}

/** True when the end time is on the following day (e.g. 22:00 → 07:00). */
export function endsNextDay(start: Time, end: Time): boolean {
  return end.compare(start) <= 0;
}

/**
 * Every day the rule covers, in local time. Daylight-saving changes are
 * handled by building each day from its local date and time.
 */
export function seriesSlots(rule: WeeklyRule): { start: Date; end: Date }[] {
  const slots: { start: Date; end: Date }[] = [];
  const last = calendarToDate(rule.endsOn);
  const overnight = endsNextDay(rule.startTime, rule.endTime);
  for (let day = calendarToDate(rule.startsOn); day <= last; day = addDays(day, 1)) {
    if (!rule.weekdays.includes(day.getDay())) continue;
    const cal = toCalendarDate(day);
    const start = combine(cal, rule.startTime);
    const end = combine(overnight ? cal.add({ days: 1 }) : cal, rule.endTime);
    slots.push({ start, end });
  }
  return slots;
}
