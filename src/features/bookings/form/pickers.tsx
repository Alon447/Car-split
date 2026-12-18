import { useEffect, useRef, useState, type ReactNode, type Ref } from "react";
import { useTranslation } from "react-i18next";
import { Time, type CalendarDate } from "@internationalized/date";
import { addDays, differenceInCalendarDays, isSameDay, startOfDay } from "date-fns";
import { DatePicker } from "@/components/base/date-picker/date-picker";
import { ChoiceChip } from "@/components/app/ChoiceChip";
import { useLang } from "@/i18n/useLang";
import { HOUR, calendarToDate, combine, formatDay, formatShortDate, toCalendarDate, timeToSql, toTime } from "@/lib/time";
import { EVENING, LENGTH_HOURS, type FormValues, type Length } from "./useBookingForm";

// The only time pickers in the app: days, times and lengths are all chips.

const SLOT_MINUTES = 30;
const DAY_CHIPS = 7;

/** A horizontally scrolling row of chips, under a label. */
function ChipRow({ label, children, rowRef }: { label: string; children: ReactNode; rowRef?: Ref<HTMLDivElement> }) {
  return (
    <div className="flex flex-col gap-1.5">
      <span className="text-body-medium text-text-primary">{label}</span>
      <div ref={rowRef} className="-mx-4 flex gap-2 overflow-x-auto px-4 pb-1" role="group" aria-label={label}>
        {children}
      </div>
    </div>
  );
}

/**
 * `from` … +6 days as chips, plus "Other date" for anything further.
 * `nowChip` puts "Now" first, so "when?" is one question (the booking sheet).
 */
export function DayChips({ label, value, onChange, now, from, nowChip }: {
  label: string;
  value: CalendarDate;
  onChange: (d: CalendarDate) => void;
  now: Date;
  from?: CalendarDate;
  nowChip?: { active: boolean; onSelect: () => void };
}) {
  const { t } = useTranslation();
  const { locale, dayLabels } = useLang();
  const otherRef = useRef<HTMLSpanElement>(null);
  const [open, setOpen] = useState(false);
  const first = from ? calendarToDate(from) : startOfDay(now);
  const days = Array.from({ length: DAY_CHIPS }, (_, i) => addDays(first, i));
  const picked = calendarToDate(value);
  const nowActive = !!nowChip?.active;
  const inChips = days.some((d) => isSameDay(d, picked));

  return (
    <ChipRow label={label}>
      {nowChip ? (
        <ChoiceChip active={nowActive} onClick={nowChip.onSelect}>
          {t("book.startNow")}
        </ChoiceChip>
      ) : null}
      {days.map((d) => (
        <ChoiceChip key={d.getTime()} active={!nowActive && isSameDay(d, picked)} onClick={() => onChange(toCalendarDate(d))}>
          {[0, 1].includes(differenceInCalendarDays(d, now)) ? formatDay(d, locale, dayLabels, now) : formatShortDate(d, locale)}
        </ChoiceChip>
      ))}
      {/* The calendar anchors to this wrapper; the chip inside looks like every other chip. */}
      <span ref={otherRef} className="flex shrink-0">
        <ChoiceChip active={!nowActive && !inChips} onClick={() => setOpen(true)}>
          {inChips || nowActive ? t("book.otherDate") : formatShortDate(picked, locale)}
        </ChoiceChip>
      </span>
      <DatePicker
        aria-label={label}
        value={value}
        minValue={toCalendarDate(first)}
        onChange={(d) => d && onChange(d)}
        triggerRef={otherRef}
        isOpen={open}
        onOpenChange={setOpen}
      />
    </ChipRow>
  );
}

/**
 * Times every 30 minutes after `after` (pass `null` to show the whole day).
 * The row scrolls to the chosen time once, when it appears, and then stays
 * still: moving chips after a tap would move them under the user's finger.
 */
export function TimeChips({ label, day, value, onChange, after }: { label: string; day: CalendarDate; value: Time; onChange: (t: Time) => void; after: Date | null }) {
  const rowRef = useRef<HTMLDivElement>(null);
  const slots: Time[] = [];
  for (let m = 0; m < 24 * 60; m += SLOT_MINUTES) slots.push(new Time(Math.floor(m / 60), m % 60));
  // Keep an off-grid value (e.g. 09:15 from "Book again") selectable.
  if (!slots.some((s) => s.compare(value) === 0)) slots.push(value);
  slots.sort((a, b) => a.compare(b));
  const visible = slots.filter((s) => !after || combine(day, s) > after || s.compare(value) === 0);

  useEffect(() => {
    // Scroll only this row. scrollIntoView() would also scroll the sheet around it sideways.
    // Works in RTL too: a positive delta always moves the view toward the chip.
    const row = rowRef.current;
    const chip = row?.querySelector('[aria-pressed="true"]');
    if (!row || !chip) return;
    const r = row.getBoundingClientRect();
    const c = chip.getBoundingClientRect();
    row.scrollLeft += c.left + c.width / 2 - (r.left + r.width / 2);
  }, []); // once, when the row appears

  return (
    <ChipRow label={label} rowRef={rowRef}>
      {visible.map((s) => (
        <ChoiceChip key={timeToSql(s)} active={s.compare(value) === 0} onClick={() => onChange(s)}>
          <span className="tabular-nums">{timeToSql(s)}</span>
        </ChoiceChip>
      ))}
    </ChipRow>
  );
}

/**
 * "How long?" — the same choices for Now, Later and Repeat. "Other" reveals an
 * exact end made of the same day and time chips. `from` is what the lengths count from.
 */
export function LengthPicker({ values, set, from, end, multiDay, now }: {
  values: FormValues;
  set: (patch: Partial<FormValues>) => void;
  from: Date;
  end: Date;
  multiDay: boolean;
  now: Date;
}) {
  const { t } = useTranslation();
  const evening = combine(toCalendarDate(from), EVENING);
  const pick = (length: Length) =>
    // Switching to "Other" starts from the current end, so nothing jumps.
    set(length === "custom" ? { length, endDay: toCalendarDate(end), endTime: toTime(end) } : { length });

  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-col gap-1.5">
        <span className="text-body-medium text-text-primary">{t("take.howLong")}</span>
        <div className="grid grid-cols-3 gap-2">
          {LENGTH_HOURS.map((h) => (
            <LengthButton key={h} active={values.length === h} onClick={() => pick(h)}>
              {t(`take.h${h}`)}
            </LengthButton>
          ))}
          {from.getTime() < evening.getTime() - HOUR || values.length === "evening" ? (
            <LengthButton active={values.length === "evening"} onClick={() => pick("evening")}>
              {t("take.tonight")}
            </LengthButton>
          ) : null}
          <LengthButton active={values.length === "custom"} onClick={() => pick("custom")}>
            {t("take.custom")}
          </LengthButton>
        </div>
      </div>

      {values.length === "custom" ? (
        <>
          {multiDay ? <DayChips label={t("book.endDay")} value={values.endDay} onChange={(endDay) => set({ endDay })} now={now} from={toCalendarDate(from)} /> : null}
          <TimeChips
            label={t("book.endTime")}
            day={multiDay ? values.endDay : values.startDay}
            value={values.endTime}
            onChange={(endTime) => set({ endTime })}
            after={multiDay ? from : null}
          />
        </>
      ) : null}
    </div>
  );
}

function LengthButton({ active, onClick, children }: { active: boolean; onClick: () => void; children: ReactNode }) {
  return (
    <ChoiceChip active={active} onClick={onClick} className="w-full">
      {children}
    </ChoiceChip>
  );
}
