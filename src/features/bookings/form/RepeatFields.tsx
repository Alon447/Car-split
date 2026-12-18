import { useTranslation } from "react-i18next";
import { ChoiceChip } from "@/components/app/ChoiceChip";
import { DayChips } from "./pickers";
import type { FormValues } from "./useBookingForm";

const WEEKDAYS = [0, 1, 2, 3, 4, 5, 6] as const;

/**
 * Weekly repeat, under "Repeat every week": which weekdays, and the last day.
 * The first day, start time and length are the ones chosen above.
 */
export function RepeatFields({ values, set, now }: { values: FormValues; set: (patch: Partial<FormValues>) => void; now: Date }) {
  const { t } = useTranslation();
  const toggleDay = (d: number) =>
    set({ weekdays: values.weekdays.includes(d) ? values.weekdays.filter((x) => x !== d) : [...values.weekdays, d].sort() });

  return (
    <div className="flex flex-col gap-4 rounded-2xl border border-border-button-default p-3">
      <div className="flex flex-col gap-1.5">
        <span className="text-body-medium text-text-primary">{t("book.repeatOn")}</span>
        <div className="flex flex-wrap gap-1.5" role="group" aria-label={t("book.repeatOn")}>
          {WEEKDAYS.map((d) => (
            <ChoiceChip key={d} active={values.weekdays.includes(d)} onClick={() => toggleDay(d)}>
              {t(`weekday.${d}`)}
            </ChoiceChip>
          ))}
        </div>
      </div>
      <DayChips label={t("book.repeatUntil")} value={values.untilDay} onChange={(untilDay) => set({ untilDay })} now={now} from={values.startDay} />
    </div>
  );
}
