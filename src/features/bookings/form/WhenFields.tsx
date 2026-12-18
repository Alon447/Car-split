import { useTranslation } from "react-i18next";
import type { CalendarDate, Time } from "@internationalized/date";
import { Switch } from "@/components/base/switch/switch";
import { MINUTE, ceilToStep, combine, toTime } from "@/lib/time";
import { DayChips, LengthPicker, TimeChips } from "./pickers";
import { RepeatFields } from "./RepeatFields";
import type { FormValues } from "./useBookingForm";

type Set = (patch: Partial<FormValues>) => void;

interface WhenFieldsProps {
  values: FormValues;
  set: Set;
  start: Date;
  end: Date;
  now: Date;
  /** Editing an existing booking: no "Now" and no weekly repeat. */
  editing: boolean;
}

/**
 * The booking's time, as three questions top to bottom (each one a row of chips):
 *   When?        Now · Today · Tomorrow · Sun 20/12 … · Other date
 *   Start time   only for a chosen day
 *   Until when?  1h · 2h · 4h · until 22:00 · Other
 * and, for a chosen day, "Repeat every week" (weekdays + last day).
 */
export function WhenFields({ values, set, start, end, now, editing }: WhenFieldsProps) {
  const { t } = useTranslation();
  const isNow = values.mode === "now";
  const repeat = !isNow && values.repeat;

  return (
    <div className="flex flex-col gap-4">
      <DayChips
        label={t("book.when")}
        value={values.startDay}
        onChange={(startDay) => set({ mode: "later", ...keepEndAfterStart(values, startDay, values.startTime, now) })}
        now={now}
        nowChip={editing ? undefined : { active: isNow, onSelect: () => set({ mode: "now", repeat: false }) }}
      />
      {!isNow ? (
        <TimeChips
          label={t("book.startTime")}
          day={values.startDay}
          value={values.startTime}
          onChange={(startTime) => set(keepEndAfterStart(values, values.startDay, startTime, now))}
          // Repeating times are every week, so none is hidden as "already past".
          after={repeat ? null : now}
        />
      ) : null}
      <LengthPicker values={values} set={set} from={isNow ? ceilToStep(now) : start} end={end} multiDay={!repeat} now={now} />

      {!isNow && !editing ? (
        <Switch isSelected={values.repeat} onChange={(on) => set({ repeat: on })} className="tap">
          {t("book.repeat")}
        </Switch>
      ) : null}
      {repeat ? <RepeatFields values={values} set={set} now={now} /> : null}
    </div>
  );
}

/**
 * Moving the start never leaves an exact ("Other") end before it: the booking
 * falls back to 2 hours instead of becoming invalid (WCAG 3.3.4, prevent errors).
 * The last day of a weekly booking follows when the first day moves past it.
 */
function keepEndAfterStart(values: FormValues, startDay: CalendarDate, startTime: Time, now: Date): Partial<FormValues> {
  // Choosing "Today" with a start that already passed moves it to the next half hour.
  if (combine(startDay, startTime) < now) startTime = toTime(new Date(Math.ceil(now.getTime() / (30 * MINUTE)) * 30 * MINUTE));
  const endsBefore = values.length === "custom" && combine(values.endDay, values.endTime) <= combine(startDay, startTime);
  const untilBefore = values.untilDay.compare(startDay) < 0;
  return {
    startDay,
    startTime,
    ...(endsBefore ? { length: 2 } : {}),
    ...(untilBefore ? { untilDay: startDay.add({ months: 1 }) } : {}),
  };
}
