import type { ReactNode } from "react";
import { useTranslation } from "react-i18next";
import { useLang } from "@/i18n/useLang";
import type { CalendarDate, Time } from "@internationalized/date";
import { MINUTE, combine, formatRange, toTime } from "@/lib/time";
import { DayChips, LengthPicker, TimeChips } from "./pickers";
import type { FormValues } from "./useBookingForm";

type Set = (patch: Partial<FormValues>) => void;

/** "Later", one-off: day → start time → how long, with a one-line summary. */
export function WhenFields({ values, set, start, end, now }: { values: FormValues; set: Set; start: Date; end: Date; now: Date }) {
  const { t } = useTranslation();
  const { locale, dayLabels } = useLang();
  return (
    <div className="flex flex-col gap-4">
      <DayChips label={t("book.day")} value={values.startDay} onChange={(startDay) => set(keepEndAfterStart(values, startDay, values.startTime, now))} now={now} />
      <TimeChips
        label={t("book.startTime")}
        day={values.startDay}
        value={values.startTime}
        onChange={(startTime) => set(keepEndAfterStart(values, values.startDay, startTime, now))}
        after={now}
      />
      <LengthPicker values={values} set={set} from={start} end={end} multiDay now={now} />
      <Summary>{formatRange(start, end, locale, dayLabels, now)}</Summary>
    </div>
  );
}

/**
 * Moving the start never leaves an exact ("Other") end before it: the booking
 * falls back to 2 hours instead of becoming invalid (WCAG 3.3.4, prevent errors).
 */
function keepEndAfterStart(values: FormValues, startDay: CalendarDate, startTime: Time, now: Date): Partial<FormValues> {
  // Choosing "Today" with a start that already passed moves it to the next half hour.
  if (combine(startDay, startTime) < now) startTime = toTime(new Date(Math.ceil(now.getTime() / (30 * MINUTE)) * 30 * MINUTE));
  const endsBefore = values.length === "custom" && combine(values.endDay, values.endTime) <= combine(startDay, startTime);
  return { startDay, startTime, ...(endsBefore ? { length: 2 } : {}) };
}

/** The resulting time range in one line, so you see what you book before you book it. */
export function Summary({ children }: { children: ReactNode }) {
  return <p className="text-headline-medium text-text-primary">{children}</p>;
}
