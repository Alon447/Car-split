import { useTranslation } from "react-i18next";
import { addDays, isSameDay, startOfDay } from "date-fns";
import { UserAvatar } from "@/components/app/UserAvatar";
import { useLang } from "@/i18n/useLang";
import { colorClasses } from "@/lib/colors";
import type { Booking, Car, Profile } from "@/lib/supabase";
import { HOUR, formatTime } from "@/lib/time";
import { cx } from "@/utils/cx";
import { endOf, overlaps, startOf } from "@/features/bookings/availability";
import { useSheet } from "@/features/bookings/sheets";

interface WeekGridProps {
  weekStart: Date;
  cars: Car[];
  bookings: Booking[];
  people: Map<string, Profile>;
  now: Date;
}

/** 7 days (rows) × cars (columns). Each cell lists that day's bookings. */
export function WeekGrid({ weekStart, cars, bookings, people, now }: WeekGridProps) {
  const { t } = useTranslation();
  const { locale } = useLang();
  const { open } = useSheet();
  const days = Array.from({ length: 7 }, (_, i) => addDays(weekStart, i));
  const cols = { gridTemplateColumns: `3.5rem repeat(${cars.length}, minmax(0, 1fr))` };

  const bookDay = (car: Car, day: Date) => {
    let start = new Date(startOfDay(day).getTime() + 8 * HOUR);
    if (start < now) start = new Date(Math.ceil(now.getTime() / (15 * 60_000)) * 15 * 60_000);
    open({ kind: "book", car: car.id, start: start.toISOString(), end: new Date(start.getTime() + 2 * HOUR).toISOString() });
  };

  return (
    <div className="overflow-hidden rounded-3xl border border-border-button-default bg-background-primary-default shadow-card">
      <div className="grid border-b border-separator-border" style={cols}>
        <span />
        {cars.map((car) => (
          <span key={car.id} className="flex min-w-0 items-center gap-1.5 border-s border-separator-border px-2 py-2">
            <span className={cx("size-2.5 shrink-0 rounded-full", colorClasses(car.color).solid)} aria-hidden />
            <span className="truncate text-body-2-medium text-text-primary">{car.name}</span>
          </span>
        ))}
      </div>
      {days.map((day) => {
        const dayEnd = addDays(day, 1);
        const today = isSameDay(day, now);
        return (
          <div key={day.toISOString()} className="grid border-b border-separator-border last:border-b-0" style={cols}>
            <div className={cx("flex flex-col items-center justify-start py-2", today && "text-text-accent")}>
              <span className="text-caption-1-medium text-text-tertiary">{t(`weekday.${day.getDay()}` as "weekday.0")}</span>
              <span className={cx("text-headline-semibold tabular-nums", today ? "text-text-accent" : "text-text-primary")}>{day.getDate()}</span>
            </div>
            {cars.map((car) => {
              const items = bookings.filter((b) => b.car_id === car.id && overlaps(b, day, dayEnd));
              return (
                <div
                  key={car.id}
                  className="flex min-h-16 min-w-0 cursor-pointer flex-col gap-1 border-s border-separator-border p-1"
                  onClick={() => dayEnd > now && bookDay(car, day)}
                >
                  {items.map((b) => {
                    const person = people.get(b.user_id);
                    const s = startOf(b) < day ? day : startOf(b);
                    const e = endOf(b) > dayEnd ? dayEnd : endOf(b);
                    return (
                      <button
                        key={b.id}
                        type="button"
                        onClick={(ev) => {
                          ev.stopPropagation();
                          open({ kind: "booking", id: b.id });
                        }}
                        className={cx(
                          "flex min-w-0 items-center gap-1 rounded-md border-s-2 px-1 py-0.5 text-start outline-none focus-visible:ring-2 focus-visible:ring-border-focus-ring",
                          colorClasses(person?.color).soft,
                        )}
                      >
                        {person ? <UserAvatar name={person.name} color={person.color} size="xs" className="max-sm:hidden" /> : null}
                        <bdi dir="ltr" className="truncate text-caption-2-medium text-text-primary tabular-nums">
                          {formatTime(s, locale)}–{e.getTime() === dayEnd.getTime() ? "24:00" : formatTime(e, locale)}
                        </bdi>
                      </button>
                    );
                  })}
                </div>
              );
            })}
          </div>
        );
      })}
    </div>
  );
}
