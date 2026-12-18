import { useTranslation } from "react-i18next";
import { today, getLocalTimeZone } from "@internationalized/date";
import { Button } from "@/components/base/buttons/button";
import { DatePicker } from "@/components/base/date-picker/date-picker";
import { TimeField } from "@/components/base/time-field/time-field";
import { HOUR, combine, toCalendarDate, toTime } from "@/lib/time";
import type { FormValues } from "./useBookingForm";

interface WhenFieldsProps {
  values: FormValues;
  set: (patch: Partial<FormValues>) => void;
}

/** Start and end, each a date + time, with quick duration chips. */
export function WhenFields({ values, set }: WhenFieldsProps) {
  const { t } = useTranslation();
  const minDay = today(getLocalTimeZone());
  const start = combine(values.startDay, values.startTime);

  const setEndAfter = (hours: number) => {
    const end = new Date(start.getTime() + hours * HOUR);
    set({ endDay: toCalendarDate(end), endTime: toTime(end) });
  };

  return (
    <div className="flex flex-col gap-3">
      <Row label={t("book.starts")}>
        <DatePicker
          aria-label={t("book.starts")}
          value={values.startDay}
          minValue={minDay}
          onChange={(day) => {
            if (!day) return;
            // Move the end by the same number of days, keeping the duration.
            const shift = day.compare(values.startDay);
            set({ startDay: day, endDay: values.endDay.add({ days: shift }) });
          }}
          className="w-full"
        />
        <TimeField aria-label={t("book.from")} value={values.startTime} onChange={(v) => v && set({ startTime: v })} hourCycle={24} />
      </Row>
      <Row label={t("book.ends")}>
        <DatePicker
          aria-label={t("book.ends")}
          value={values.endDay}
          minValue={values.startDay}
          onChange={(day) => day && set({ endDay: day })}
          className="w-full"
        />
        <TimeField aria-label={t("book.to")} value={values.endTime} onChange={(v) => v && set({ endTime: v })} hourCycle={24} />
      </Row>
      <div className="flex flex-wrap gap-2">
        {[1, 2, 4].map((h) => (
          <Button key={h} size="small" variant="secondary" onClick={() => setEndAfter(h)}>
            <bdi dir="ltr">+{h}h</bdi>
          </Button>
        ))}
      </div>
    </div>
  );
}

export function Row({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className="flex flex-col gap-1.5">
      <span className="text-body-medium text-text-primary">{label}</span>
      <div className="grid grid-cols-2 gap-2">{children}</div>
    </div>
  );
}
