import { useEffect, useRef, type MouseEvent } from "react";
import { addDays, startOfDay } from "date-fns";
import { UserAvatar } from "@/components/app/UserAvatar";
import { useDirection } from "@/components/foundations/direction/direction";
import { useLang } from "@/i18n/useLang";
import { colorClasses } from "@/lib/colors";
import type { Booking, Car, Profile } from "@/lib/supabase";
import { HOUR, MINUTE, formatTime, formatTimeRange } from "@/lib/time";
import { cx } from "@/utils/cx";
import { endOf, startOf } from "@/features/bookings/availability";
import { useSheet } from "@/features/bookings/sheets";

const HOUR_WIDTH = 56; // px
const DAY_WIDTH = HOUR_WIDTH * 24;
const SLOT_MINUTES = 30;

interface DayTimelineProps {
  day: Date;
  cars: Car[];
  bookings: Booking[];
  people: Map<string, Profile>;
  now: Date;
}

/**
 * One row per car, hours along the inline axis. Positions use
 * inset-inline-start, so in Hebrew the day runs right to left.
 * Tap a booking to open it, or an empty spot to book from there.
 */
export function DayTimeline({ day, cars, bookings, people, now }: DayTimelineProps) {
  const { locale } = useLang();
  const direction = useDirection();
  const { open } = useSheet();
  const anchorRef = useRef<HTMLSpanElement>(null);
  const dayStart = startOfDay(day);
  const dayEnd = addDays(dayStart, 1);
  const isToday = now >= dayStart && now < dayEnd;
  const pct = (date: Date) => ((date.getTime() - dayStart.getTime()) / (24 * HOUR)) * 100;

  // Open scrolled to an hour before now (today) or to 07:00.
  const anchorHour = isToday ? Math.max(0, now.getHours() - 1) : 7;
  const dayMs = dayStart.getTime();
  useEffect(() => {
    anchorRef.current?.scrollIntoView({ inline: "start", block: "nearest" });
  }, [anchorHour, dayMs]);

  const bookFromClick = (car: Car, e: MouseEvent<HTMLDivElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    const offset = direction === "rtl" ? rect.right - e.clientX : e.clientX - rect.left;
    const minutes = Math.floor(((offset / rect.width) * 24 * 60) / SLOT_MINUTES) * SLOT_MINUTES;
    let start = new Date(dayStart.getTime() + minutes * MINUTE);
    if (start < now) start = new Date(Math.ceil(now.getTime() / (15 * MINUTE)) * 15 * MINUTE);
    const end = new Date(start.getTime() + 2 * HOUR);
    open({ kind: "book", car: car.id, start: start.toISOString(), end: end.toISOString() });
  };

  return (
    <div className="flex overflow-hidden rounded-3xl border border-border-button-default bg-background-primary-default shadow-card">
      {/* Car names stay put while the hours scroll. */}
      <div className="w-24 shrink-0 border-e border-separator-border">
        <div className="h-8 border-b border-separator-border" />
        {cars.map((car) => (
          <div key={car.id} className="flex h-14 items-center gap-1.5 border-b border-separator-border px-2 last:border-b-0">
            <span className={cx("size-2.5 shrink-0 rounded-full", colorClasses(car.color).solid)} aria-hidden />
            <span className="line-clamp-2 text-caption-1-medium text-text-primary">{car.name}</span>
          </div>
        ))}
      </div>

      <div className="min-w-0 flex-1 overflow-x-auto overscroll-x-contain">
        <div className="relative" style={{ width: DAY_WIDTH }}>
          <span
            ref={anchorRef}
            aria-hidden
            className="absolute top-0 h-px w-px"
            style={{ insetInlineStart: anchorHour * HOUR_WIDTH }}
          />
          {/* Hour labels */}
          <div className="flex h-8 border-b border-separator-border">
            {Array.from({ length: 24 }, (_, h) => (
              <span
                key={h}
                className="shrink-0 border-s border-separator-border ps-1 pt-1.5 text-caption-2-medium text-text-tertiary tabular-nums first:border-s-0"
                style={{ width: HOUR_WIDTH }}
              >
                {String(h).padStart(2, "0")}
              </span>
            ))}
          </div>

          {cars.map((car) => (
            <div
              key={car.id}
              className="relative h-14 cursor-pointer border-b border-separator-border last:border-b-0"
              onClick={(e) => bookFromClick(car, e)}
            >
              {Array.from({ length: 23 }, (_, h) => (
                <span
                  key={h}
                  aria-hidden
                  className="absolute inset-y-0 border-s border-separator-border"
                  style={{ insetInlineStart: (h + 1) * HOUR_WIDTH }}
                />
              ))}
              {bookings
                .filter((b) => b.car_id === car.id)
                .map((b) => {
                  const start = startOf(b) < dayStart ? dayStart : startOf(b);
                  const end = endOf(b) > dayEnd ? dayEnd : endOf(b);
                  const person = people.get(b.user_id);
                  return (
                    <button
                      key={b.id}
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        open({ kind: "booking", id: b.id });
                      }}
                      title={`${person?.name ?? ""} ${formatTimeRange(startOf(b), endOf(b), locale)}`}
                      className={cx(
                        "absolute inset-y-1.5 flex items-center gap-1.5 overflow-hidden rounded-lg border-s-4 px-1.5 text-start outline-none",
                        "focus-visible:ring-2 focus-visible:ring-border-focus-ring",
                        colorClasses(person?.color).soft,
                      )}
                      style={{ insetInlineStart: `${pct(start)}%`, width: `max(${pct(end) - pct(start)}%, 6px)` }}
                    >
                      {person ? <UserAvatar name={person.name} color={person.color} size="xs" /> : null}
                      <span className="flex min-w-0 flex-col leading-none">
                        <span className="truncate text-caption-1-semibold text-text-primary">{person?.name}</span>
                        {/* LTR box so a short block cuts the end ("16:34–18:…"), not the start, in Hebrew too. */}
                        <span dir="ltr" className="max-w-full self-start truncate text-caption-2-regular text-text-secondary tabular-nums">
                          {formatTime(startOf(b), locale)}–{formatTime(endOf(b), locale)}
                        </span>
                      </span>
                    </button>
                  );
                })}
            </div>
          ))}

          {isToday ? (
            <span
              aria-hidden
              className="pointer-events-none absolute bottom-0 top-8 w-0.5 -translate-x-1/2 bg-accent-500 rtl:translate-x-1/2"
              style={{ insetInlineStart: `${pct(now)}%` }}
            />
          ) : null}
        </div>
      </div>
    </div>
  );
}
