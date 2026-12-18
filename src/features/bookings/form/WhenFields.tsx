import type { ReactNode } from "react";
import { useTranslation } from "react-i18next";
import { today, getLocalTimeZone, type CalendarDate, type Time } from "@internationalized/date";
import { Button } from "@/components/base/buttons/button";
import { DatePicker } from "@/components/base/date-picker/date-picker";
import { TimeInput } from "@/components/app/TimeInput";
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
  const duration = combine(values.endDay, values.endTime).getTime() - start.getTime();

  const endAt = (newStart: Date, ms: number) => {
    const end = new Date(newStart.getTime() + ms);
    return { endDay: toCalendarDate(end), endTime: toTime(end) };
  };
  // Moving the start keeps the booking's length, so 9:00 → 11:00 becomes 10:00 → 12:00.
  const moveStart = (day: CalendarDate, time: Time) =>
    set({ startDay: day, startTime: time, ...endAt(combine(day, time), duration > 0 ? duration : 2 * HOUR) });

  return (
    <div className="flex flex-col gap-3">
      <Row label={t("book.starts")}>
        <DatePicker
          aria-label={t("book.starts")}
          value={values.startDay}
          minValue={minDay}
          onChange={(day) => day && moveStart(day, values.startTime)}
          className="tap w-full"
        />
        <TimeInput aria-label={t("book.from")} value={values.startTime} onChange={(time) => moveStart(values.startDay, time)} />
      </Row>
      <Row label={t("book.ends")}>
        <DatePicker
          aria-label={t("book.ends")}
          value={values.endDay}
          minValue={values.startDay}
          onChange={(day) => day && set({ endDay: day })}
          className="tap w-full"
        />
        <TimeInput aria-label={t("book.to")} value={values.endTime} onChange={(endTime) => set({ endTime })} />
      </Row>
      <div className="flex flex-wrap gap-2">
        {[1, 2, 4].map((h) => (
          <Button key={h} size="small" variant="secondary" className="tap" onClick={() => set(endAt(start, h * HOUR))}>
            <bdi dir="ltr">+{h}h</bdi>
          </Button>
        ))}
      </div>
    </div>
  );
}

export function Row({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div className="flex flex-col gap-1.5">
      <span className="text-body-medium text-text-primary">{label}</span>
      <div className="grid grid-cols-2 gap-2">{children}</div>
    </div>
  );
}
