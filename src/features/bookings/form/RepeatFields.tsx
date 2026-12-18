import { useTranslation } from "react-i18next";
import { today, getLocalTimeZone } from "@internationalized/date";
import { Button } from "@/components/base/buttons/button";
import { DatePicker } from "@/components/base/date-picker/date-picker";
import { TimeField } from "@/components/base/time-field/time-field";
import { endsNextDay } from "../series";
import type { FormValues } from "./useBookingForm";
import { Row } from "./WhenFields";

const WEEKDAYS = [0, 1, 2, 3, 4, 5, 6] as const;

interface RepeatFieldsProps {
  values: FormValues;
  set: (patch: Partial<FormValues>) => void;
  count: number;
}

/** Weekly rule: which weekdays, what hours, from which day until which day. */
export function RepeatFields({ values, set, count }: RepeatFieldsProps) {
  const { t } = useTranslation();
  const toggleDay = (d: number) =>
    set({ weekdays: values.weekdays.includes(d) ? values.weekdays.filter((x) => x !== d) : [...values.weekdays, d].sort() });

  return (
    <div className="flex flex-col gap-3">
      <div className="flex flex-col gap-1.5">
        <span className="text-body-medium text-text-primary">{t("book.repeatOn")}</span>
        <div className="flex flex-wrap gap-1.5" role="group" aria-label={t("book.repeatOn")}>
          {WEEKDAYS.map((d) => {
            const on = values.weekdays.includes(d);
            return (
              <Button
                key={d}
                size="small"
                variant={on ? "primary" : "secondary"}
                aria-pressed={on}
                onClick={() => toggleDay(d)}
                className="min-w-10 rounded-full"
              >
                {t(`weekday.${d}`)}
              </Button>
            );
          })}
        </div>
      </div>

      <Row label={`${t("book.from")} / ${t("book.to")}`}>
        <TimeField aria-label={t("book.from")} value={values.startTime} onChange={(v) => v && set({ startTime: v })} hourCycle={24} />
        <TimeField
          aria-label={t("book.to")}
          value={values.endTime}
          onChange={(v) => v && set({ endTime: v })}
          hourCycle={24}
          hint={endsNextDay(values.startTime, values.endTime) ? t("common.nextDay") : undefined}
        />
      </Row>

      <Row label={`${t("book.firstDay")} / ${t("book.repeatUntil")}`}>
        <DatePicker
          aria-label={t("book.firstDay")}
          value={values.startDay}
          minValue={today(getLocalTimeZone())}
          onChange={(day) => day && set({ startDay: day })}
          className="w-full"
        />
        <DatePicker
          aria-label={t("book.repeatUntil")}
          value={values.untilDay}
          minValue={values.startDay}
          onChange={(day) => day && set({ untilDay: day })}
          className="w-full"
        />
      </Row>
      <p className="text-body-regular text-text-secondary">{t("book.occurrences", { count })}</p>
    </div>
  );
}
