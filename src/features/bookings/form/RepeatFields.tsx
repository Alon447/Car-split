import { useTranslation } from "react-i18next";
import { ChoiceChip } from "@/components/app/ChoiceChip";
import { useLang } from "@/i18n/useLang";
import { formatTimeRange, toTime } from "@/lib/time";
import { endsNextDay } from "../series";
import { DayChips, LengthPicker, TimeChips } from "./pickers";
import type { FormValues } from "./useBookingForm";
import { Summary } from "./WhenFields";

const WEEKDAYS = [0, 1, 2, 3, 4, 5, 6] as const;

interface RepeatFieldsProps {
  values: FormValues;
  set: (patch: Partial<FormValues>) => void;
  start: Date;
  end: Date;
  count: number;
  now: Date;
}

/** Weekly rule: weekdays, start time + how long (same pickers as a one-off), first and last day. */
export function RepeatFields({ values, set, start, end, count, now }: RepeatFieldsProps) {
  const { t } = useTranslation();
  const { locale } = useLang();
  const toggleDay = (d: number) =>
    set({ weekdays: values.weekdays.includes(d) ? values.weekdays.filter((x) => x !== d) : [...values.weekdays, d].sort() });
  const overnight = endsNextDay(values.startTime, toTime(end));

  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-col gap-1.5">
        <span className="text-body-medium text-text-primary">{t("book.repeatOn")}</span>
        {/* Same chip as every other choice in the form: selected = accent tint, not a filled button. */}
        <div className="flex flex-wrap gap-1.5" role="group" aria-label={t("book.repeatOn")}>
          {WEEKDAYS.map((d) => (
            <ChoiceChip key={d} active={values.weekdays.includes(d)} onClick={() => toggleDay(d)}>
              {t(`weekday.${d}`)}
            </ChoiceChip>
          ))}
        </div>
      </div>

      {/* Times repeat every week, so no start time is hidden as "already past". */}
      <TimeChips label={t("book.startTime")} day={values.startDay} value={values.startTime} onChange={(startTime) => set({ startTime })} after={null} />
      <LengthPicker values={values} set={set} from={start} end={end} multiDay={false} now={now} />

      <DayChips
        label={t("book.firstDay")}
        value={values.startDay}
        // The last day follows when the first day moves past it.
        onChange={(startDay) => set(values.untilDay.compare(startDay) < 0 ? { startDay, untilDay: startDay.add({ months: 1 }) } : { startDay })}
        now={now}
      />
      <DayChips label={t("book.repeatUntil")} value={values.untilDay} onChange={(untilDay) => set({ untilDay })} now={now} from={values.startDay} />

      <Summary>
        {formatTimeRange(start, end, locale)}
        {overnight ? ` (${t("common.nextDay")})` : ""}
      </Summary>
      <p className="-mt-2 text-body-regular text-text-secondary">{t("book.occurrences", { count })}</p>
    </div>
  );
}
