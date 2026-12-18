import type { ReactNode } from "react";
import { useTranslation } from "react-i18next";
import { Time, type CalendarDate } from "@internationalized/date";
import { Button } from "@/components/base/buttons/button";
import { DatePicker } from "@/components/base/date-picker/date-picker";
import { TimeInput } from "@/components/app/TimeInput";
import { useLang } from "@/i18n/useLang";
import { HOUR, combine, formatRange, toCalendarDate, toTime } from "@/lib/time";
import { DayChips, TimeChips } from "./pickers";
import type { FormValues } from "./useBookingForm";

type Set = (patch: Partial<FormValues>) => void;

const LENGTHS = [1, 2, 4] as const;
const EVENING = new Time(22, 0);

/** End fields for a new start, keeping the booking's current length. */
function endAfter(day: CalendarDate, time: Time, ms: number) {
  const end = new Date(combine(day, time).getTime() + ms);
  return { endDay: toCalendarDate(end), endTime: toTime(end) };
}

/**
 * Start time + length, the way people think about it ("at 9, for 2 hours").
 * The end is derived; "Other" reveals an exact end for longer or odd bookings.
 * `multiDay` (one-off bookings) lets the end be on another date.
 */
export function StartAndLength({ values, set, now, multiDay }: { values: FormValues; set: Set; now: Date; multiDay: boolean }) {
  const { t } = useTranslation();
  const start = combine(values.startDay, values.startTime);
  const end = combine(values.endDay, values.endTime);
  const length = end.getTime() - start.getTime();
  const evening = combine(values.startDay, EVENING);
  const isEvening = end.getTime() === evening.getTime();
  const active = values.customEnd ? "custom" : isEvening ? "evening" : LENGTHS.find((h) => h * HOUR === length);

  const moveStart = (time: Time) => set({ startTime: time, ...endAfter(values.startDay, time, length > 0 ? length : 2 * HOUR) });

  return (
    <div className="flex flex-col gap-4">
      <TimeChips label={t("book.startTime")} day={values.startDay} value={values.startTime} onChange={moveStart} now={now} />

      <div className="flex flex-col gap-1.5">
        <span className="text-body-medium text-text-primary">{t("take.howLong")}</span>
        <div className="grid grid-cols-3 gap-2">
          {LENGTHS.map((h) => (
            <LengthButton key={h} active={active === h} onClick={() => set({ customEnd: false, ...endAfter(values.startDay, values.startTime, h * HOUR) })}>
              {t(`take.h${h}`)}
            </LengthButton>
          ))}
          {start.getTime() < evening.getTime() - HOUR ? (
            <LengthButton active={active === "evening"} onClick={() => set({ customEnd: false, endDay: values.startDay, endTime: EVENING })}>
              {t("take.tonight")}
            </LengthButton>
          ) : null}
          <LengthButton active={active === "custom" || active === undefined} onClick={() => set({ customEnd: true })}>
            {t("take.custom")}
          </LengthButton>
        </div>
      </div>

      {values.customEnd || active === undefined ? (
        <Row label={t("book.ends")}>
          {multiDay ? (
            <DatePicker
              aria-label={t("book.ends")}
              value={values.endDay}
              minValue={values.startDay}
              onChange={(day) => day && set({ endDay: day })}
              className="tap w-full"
            />
          ) : null}
          <TimeInput aria-label={t("book.ends")} value={values.endTime} onChange={(endTime) => set({ endTime })} />
        </Row>
      ) : null}
    </div>
  );
}

function LengthButton({ active, onClick, children }: { active: boolean; onClick: () => void; children: ReactNode }) {
  return (
    <Button size="small" className="tap" variant={active ? "ghost" : "secondary"} aria-pressed={active} onClick={onClick}>
      {children}
    </Button>
  );
}

/** "Later", one-off: day → start time → length, with a one-line summary. */
export function WhenFields({ values, set, now }: { values: FormValues; set: Set; now: Date }) {
  const { t } = useTranslation();
  const { locale, dayLabels } = useLang();
  const length = combine(values.endDay, values.endTime).getTime() - combine(values.startDay, values.startTime).getTime();

  return (
    <div className="flex flex-col gap-4">
      <DayChips
        label={t("book.day")}
        value={values.startDay}
        now={now}
        onChange={(day) => set({ startDay: day, ...endAfter(day, values.startTime, length > 0 ? length : 2 * HOUR) })}
      />
      <StartAndLength values={values} set={set} now={now} multiDay />
      <p className="text-headline-medium text-text-primary">
        {formatRange(combine(values.startDay, values.startTime), combine(values.endDay, values.endTime), locale, dayLabels, now)}
      </p>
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

