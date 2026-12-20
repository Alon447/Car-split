import { useTranslation } from "react-i18next";
import { addDays, endOfMonth, endOfWeek, isSameDay, isSameMonth, startOfDay, startOfMonth, startOfWeek } from "date-fns";
import { useLang } from "@/i18n/useLang";
import { colorClasses } from "@/lib/colors";
import type { Booking, Car, Profile } from "@/lib/supabase";
import { formatTime } from "@/lib/time";
import { cx } from "@/utils/cx";
import { overlaps, startOf } from "@/features/bookings/availability";

/** Weeks start on Sunday, as in Israel. */
export function monthRange(anchor: Date): [Date, Date] {
  const from = startOfWeek(startOfMonth(anchor), { weekStartsOn: 0 });
  // endOfWeek is Saturday 23:59:59.999; the range ends at the start of the next Sunday.
  const to = startOfDay(addDays(endOfWeek(endOfMonth(anchor), { weekStartsOn: 0 }), 1));
  return [from, to];
}

interface MonthGridProps {
  month: Date;
  cars: Car[];
  bookings: Booking[];
  people: Map<string, Profile>;
  now: Date;
  /** Tapping a day opens its bookings in a sheet. */
  onPickDay: (day: Date) => void;
}

/**
 * A month calendar. Each day lists its bookings (start time + person) on wider screens,
 * and colored dots on phones; the label always says how many, in words (WCAG 1.4.1).
 */
export function MonthGrid({ month, cars, bookings, people, now, onPickDay }: MonthGridProps) {
  const { t } = useTranslation();
  const { locale } = useLang();
  const [from, to] = monthRange(month);
  const days: Date[] = [];
  for (let d = from; d < to; d = addDays(d, 1)) days.push(d);
  const carName = new Map(cars.map((c) => [c.id, c.name]));

  return (
    <div className="overflow-hidden rounded-3xl border border-border-button-default bg-background-primary-default shadow-card">
      <div className="grid grid-cols-[repeat(7,minmax(0,1fr))] border-b border-separator-border">
        {[0, 1, 2, 3, 4, 5, 6].map((d) => (
          <span key={d} className="py-2 text-center text-caption-1-medium text-text-tertiary">
            {t(`weekday.${d}` as "weekday.0")}
          </span>
        ))}
      </div>
      <div className="grid grid-cols-[repeat(7,minmax(0,1fr))]">
        {days.map((day) => {
          const items = bookings.filter((b) => overlaps(b, day, addDays(day, 1))).sort((a, b) => startOf(a).getTime() - startOf(b).getTime());
          const inMonth = isSameMonth(day, month);
          const today = isSameDay(day, now);
          return (
            <button
              key={day.toISOString()}
              type="button"
              onClick={() => onPickDay(day)}
              aria-label={`${day.getDate()}/${day.getMonth() + 1}, ${t("schedule.bookingsCount", { count: items.length })}`}
              className={cx(
                "tap flex min-h-16 min-w-0 flex-col items-stretch gap-1 border-b border-e border-separator-border p-1 text-start outline-none sm:min-h-24",
                "hover:bg-background-primary-hover focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-border-focus-ring",
                "[&:nth-child(7n)]:border-e-0",
                !inMonth && "bg-background-secondary-default",
              )}
            >
              <span
                className={cx(
                  "grid size-6 place-items-center self-center rounded-full text-body-2-medium tabular-nums sm:self-start",
                  today ? "bg-accent-600 text-text-white" : inMonth ? "text-text-primary" : "text-text-tertiary",
                )}
              >
                {day.getDate()}
              </span>
              {/* Phones: a dot per booking in the person's color. */}
              <span className="flex flex-wrap justify-center gap-0.5 sm:hidden" aria-hidden>
                {items.slice(0, 6).map((b) => (
                  <span key={b.id} className={cx("size-1.5 rounded-full", colorClasses(people.get(b.user_id)?.color).solid)} />
                ))}
              </span>
              {/* Wider screens: start time and who, up to three, then "+2". */}
              <span className="hidden min-w-0 flex-col gap-0.5 sm:flex" aria-hidden>
                {items.slice(0, 3).map((b) => (
                  <span key={b.id} className={cx("truncate rounded border-s-2 px-1 text-caption-2-medium text-text-primary", colorClasses(people.get(b.user_id)?.color).soft)}>
                    <bdi dir="ltr" className="tabular-nums">{formatTime(startOf(b) < day ? day : startOf(b), locale)}</bdi> {people.get(b.user_id)?.name}
                    <span className="text-text-tertiary"> {carName.get(b.car_id)}</span>
                  </span>
                ))}
                {items.length > 3 ? <span className="px-1 text-caption-2-medium text-text-tertiary">+{items.length - 3}</span> : null}
              </span>
            </button>
          );
        })}
      </div>
    </div>
  );
}
