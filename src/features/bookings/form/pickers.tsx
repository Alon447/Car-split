import { useEffect, useRef, useState } from "react";
import { useTranslation } from "react-i18next";
import { Time, type CalendarDate } from "@internationalized/date";
import { addDays, isSameDay, startOfDay } from "date-fns";
import { DatePicker } from "@/components/base/date-picker/date-picker";
import { ChoiceChip } from "@/components/app/ChoiceChip";
import { useLang } from "@/i18n/useLang";
import { calendarToDate, combine, formatDay, formatShortDate, formatWeekdayShort, toCalendarDate, timeToSql } from "@/lib/time";

const SLOT_MINUTES = 30;
const DAY_CHIPS = 7;

/** A horizontally scrolling row of chips, under a label. */
function ChipRow({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className="flex flex-col gap-1.5">
      <span className="text-body-medium text-text-primary">{label}</span>
      <div className="-mx-4 flex gap-2 overflow-x-auto px-4 pb-1" role="group" aria-label={label}>
        {children}
      </div>
    </div>
  );
}

/** Today … +6 days as chips, plus "Other date" for anything further. */
export function DayChips({ label, value, onChange, now }: { label: string; value: CalendarDate; onChange: (d: CalendarDate) => void; now: Date }) {
  const { t } = useTranslation();
  const { locale, dayLabels } = useLang();
  const otherRef = useRef<HTMLButtonElement>(null);
  const [open, setOpen] = useState(false);
  const today = startOfDay(now);
  const days = Array.from({ length: DAY_CHIPS }, (_, i) => addDays(today, i));
  const picked = calendarToDate(value);
  const inChips = days.some((d) => isSameDay(d, picked));

  return (
    <ChipRow label={label}>
      {days.map((d, i) => (
        <ChoiceChip key={d.getTime()} active={isSameDay(d, picked)} onClick={() => onChange(toCalendarDate(d))}>
          {i < 2 ? formatDay(d, locale, dayLabels, now) : formatWeekdayShort(d, locale)}
        </ChoiceChip>
      ))}
      <button
        ref={otherRef}
        type="button"
        aria-pressed={!inChips}
        onClick={() => setOpen(true)}
        className={
          "tap flex h-8 shrink-0 items-center rounded-full border px-3 text-body-medium outline-none focus-visible:ring-2 focus-visible:ring-border-focus-ring " +
          (inChips
            ? "border-border-button-default bg-background-primary-default text-text-secondary"
            : "border-accent-500 bg-pill-tab-blue-selected-background text-text-accent")
        }
      >
        {inChips ? t("book.otherDate") : formatShortDate(picked, locale)}
      </button>
      <DatePicker
        aria-label={label}
        value={value}
        minValue={toCalendarDate(today)}
        onChange={(d) => d && onChange(d)}
        triggerRef={otherRef}
        isOpen={open}
        onOpenChange={setOpen}
      />
    </ChipRow>
  );
}

/**
 * Start times every 30 minutes. On today, times already past are hidden.
 * The selected chip scrolls into view, so 09:00 isn't buried at the end of a 48-chip row.
 */
export function TimeChips({ label, day, value, onChange, now }: { label: string; day: CalendarDate; value: Time; onChange: (t: Time) => void; now: Date }) {
  const rowRef = useRef<HTMLDivElement>(null);
  const slots: Time[] = [];
  for (let m = 0; m < 24 * 60; m += SLOT_MINUTES) slots.push(new Time(Math.floor(m / 60), m % 60));
  // Keep an off-grid value (e.g. 09:15 from "Book again") selectable.
  if (!slots.some((s) => s.compare(value) === 0)) slots.push(value);
  slots.sort((a, b) => a.compare(b));
  const visible = slots.filter((s) => combine(day, s) > now || s.compare(value) === 0);

  const key = timeToSql(value);
  useEffect(() => {
    // The wrapper is display: contents, so scroll its button.
    rowRef.current?.querySelector(`[data-time="${key}"]`)?.firstElementChild?.scrollIntoView({ inline: "center", block: "nearest" });
  }, [key, day]);

  return (
    <div ref={rowRef}>
      <ChipRow label={label}>
        {visible.map((s) => (
          <span key={timeToSql(s)} data-time={timeToSql(s)} className="contents">
            <ChoiceChip active={s.compare(value) === 0} onClick={() => onChange(s)}>
              <span className="tabular-nums">{timeToSql(s)}</span>
            </ChoiceChip>
          </span>
        ))}
      </ChipRow>
    </div>
  );
}
