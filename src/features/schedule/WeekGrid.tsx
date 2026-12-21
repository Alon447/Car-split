import { useTranslation } from "react-i18next";
import { addDays, isSameDay, startOfDay } from "date-fns";
import { UserAvatar } from "@/components/app/UserAvatar";
import { carInitials } from "@/components/app/CarAvatar";
import { useLang } from "@/i18n/useLang";
import { colorClasses } from "@/lib/colors";
import type { Booking, Car, Profile } from "@/lib/supabase";
import { HOUR, formatShortDate, formatTime } from "@/lib/time";
import { cx } from "@/utils/cx";
import { endOf, overlaps, startOf } from "@/features/bookings/availability";
import { useSheet } from "@/features/bookings/sheets";
import type { By, Lane } from "./lanes";

interface WeekGridProps {
  weekStart: Date;
  /** The columns: one per car (default) or one per person. */
  lanes: Lane[];
  by?: By;
  cars: Car[];
  bookings: Booking[];
  people: Map<string, Profile>;
  now: Date;
}

/**
 * 7 days (rows) × cars or people (columns). Each cell lists that day's bookings.
 * Phones first: every block says who (avatar) or which car (initials) and when, with the
 * time wrapping after the dash; wider screens show full names. The column names stay at
 * the top while the week scrolls.
 */
export function WeekGrid({ weekStart, lanes, by = "car", cars, bookings, people, now }: WeekGridProps) {
  const { t } = useTranslation();
  const { locale } = useLang();
  const { open } = useSheet();
  const carById = new Map(cars.map((c) => [c.id, c]));
  const days = Array.from({ length: 7 }, (_, i) => addDays(weekStart, i));
  const cols = { gridTemplateColumns: `3.5rem repeat(${lanes.length}, minmax(0, 1fr))` };

  const bookDay = (lane: Lane, day: Date) => {
    let start = new Date(startOfDay(day).getTime() + 8 * HOUR);
    if (start < now) start = new Date(Math.ceil(now.getTime() / (15 * 60_000)) * 15 * 60_000);
    open({ kind: "book", car: lane.carId, start: start.toISOString(), end: new Date(start.getTime() + 2 * HOUR).toISOString() });
  };

  return (
    // overflow-clip (not hidden) rounds the corners without breaking the sticky header.
    <div className="overflow-clip rounded-3xl border border-border-button-default bg-background-primary-default shadow-card">
      <div className="sticky top-0 z-10 grid border-b border-separator-border bg-background-primary-default" style={cols}>
        <span />
        {lanes.map((lane) => (
          <span
            key={lane.id}
            // Five people don't fit by name on a phone: there the column shows just their avatar.
            className={cx(
              "flex min-w-0 items-center gap-1.5 border-s border-separator-border px-2 py-2",
              by === "person" && "max-sm:justify-center max-sm:[&_[data-lane-name]]:hidden",
            )}
          >
            {lane.label}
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
            {lanes.map((lane) => {
              const items = bookings.filter((b) => lane.has(b) && overlaps(b, day, dayEnd));
              const bookable = lane.canBook && dayEnd > now;
              return (
                <div
                  key={lane.id}
                  role="group"
                  aria-label={t("schedule.cellLabel", { day: formatShortDate(day, locale), lane: lane.name })}
                  className={cx("flex min-h-16 min-w-0 flex-col gap-1 border-s border-separator-border p-1", bookable ? "cursor-pointer" : "cursor-default")}
                  onClick={() => bookable && bookDay(lane, day)}
                >
                  {items.map((b) => {
                    const person = people.get(b.user_id);
                    const car = carById.get(b.car_id);
                    const s = startOf(b) < day ? day : startOf(b);
                    const e = endOf(b) > dayEnd ? dayEnd : endOf(b);
                    const end = e.getTime() === dayEnd.getTime() ? "24:00" : formatTime(e, locale);
                    return (
                      <button
                        key={b.id}
                        type="button"
                        onClick={(ev) => {
                          ev.stopPropagation();
                          open({ kind: "booking", id: b.id });
                        }}
                        aria-label={t("schedule.blockLabel", {
                          name: person?.name ?? "",
                          car: car?.name ?? "",
                          time: `${formatTime(s, locale)}–${end}`,
                        })}
                        className={cx(
                          "flex min-w-0 flex-col items-start rounded-md border-s-2 px-1 py-0.5 text-start outline-none focus-visible:ring-2 focus-visible:ring-border-focus-ring",
                          colorClasses(person?.color).soft,
                        )}
                      >
                        {by === "car" ? (
                          <span className="flex min-w-0 max-w-full items-center gap-1">
                            {person ? <UserAvatar name={person.name} color={person.color} photo={person.avatarPath} emoji={person.emoji} size="xs" /> : null}
                            <span className="truncate text-caption-2-semibold text-text-primary max-sm:hidden">{person?.name}</span>
                          </span>
                        ) : (
                          // Which car: its initials on phones ("M3"), the name when there's room.
                          <span className="max-w-full truncate text-caption-2-semibold text-text-primary">
                            <bdi className="sm:hidden">{car?.emoji || carInitials(car?.name ?? "")}</bdi>
                            <span className="max-sm:hidden">{car?.name}</span>
                          </span>
                        )}
                        {/* Narrow columns: the time may wrap after the dash ("06:00–" / "07:15"). */}
                        <bdi dir="ltr" className="max-w-full break-words text-caption-2-medium text-text-primary tabular-nums">
                          <span className="inline-block">{formatTime(s, locale)}–</span>
                          <span className="inline-block">{end}</span>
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
