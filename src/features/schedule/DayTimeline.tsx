import { useEffect, useRef, type MouseEvent } from "react";
import { useTranslation } from "react-i18next";
import { addDays, startOfDay } from "date-fns";
import { CarAvatar } from "@/components/app/CarAvatar";
import { UserAvatar } from "@/components/app/UserAvatar";
import { useDirection } from "@/components/foundations/direction/direction";
import { useLang } from "@/i18n/useLang";
import { colorClasses } from "@/lib/colors";
import type { Booking, Car, Profile } from "@/lib/supabase";
import { HOUR, MINUTE, formatDayMonth, formatTime, ltr } from "@/lib/time";
import { cx } from "@/utils/cx";
import { endOf, overlaps, startOf } from "@/features/bookings/availability";
import { useSheet } from "@/features/bookings/sheets";
import type { By, Lane } from "./lanes";

const HOUR_WIDTH = 56; // px
const DAY_WIDTH = HOUR_WIDTH * 24;
const SLOT_MINUTES = 30;

interface DayTimelineProps {
  day: Date;
  /** The rows: one per car (default) or one per person. */
  lanes: Lane[];
  by?: By;
  cars: Car[];
  bookings: Booking[];
  people: Map<string, Profile>;
  now: Date;
}

/**
 * One row per car (or per person), hours along the inline axis. Positions use
 * inset-inline-start, so in Hebrew the day runs right to left.
 * Tap a booking to open it, or an empty spot to book from there.
 */
export function DayTimeline({ day, lanes, by = "car", cars, bookings, people, now }: DayTimelineProps) {
  const { t } = useTranslation();
  const { locale } = useLang();
  const direction = useDirection();
  const { open } = useSheet();
  const anchorRef = useRef<HTMLSpanElement>(null);
  const carById = new Map(cars.map((c) => [c.id, c]));
  const dayStart = startOfDay(day);
  const dayEnd = addDays(dayStart, 1);
  const isToday = now >= dayStart && now < dayEnd;
  const pct = (date: Date) => ((date.getTime() - dayStart.getTime()) / (24 * HOUR)) * 100;
  // A time on another day carries its date, so a multi-day booking reads "21/12 19:00–24/12 19:00",
  // not "19:00–19:00".
  const stamp = (date: Date) =>
    date >= dayStart && date <= dayEnd ? formatTime(date, locale) : `${formatDayMonth(date)} ${formatTime(date, locale)}`;

  // Open scrolled to an hour before now (today) or to 07:00.
  const anchorHour = isToday ? Math.max(0, now.getHours() - 1) : 7;
  const dayMs = dayStart.getTime();
  useEffect(() => {
    anchorRef.current?.scrollIntoView({ inline: "start", block: "nearest" });
  }, [anchorHour, dayMs]);

  const bookFromClick = (lane: Lane, e: MouseEvent<HTMLDivElement>) => {
    if (!lane.canBook) return;
    const rect = e.currentTarget.getBoundingClientRect();
    const offset = direction === "rtl" ? rect.right - e.clientX : e.clientX - rect.left;
    const minutes = Math.floor(((offset / rect.width) * 24 * 60) / SLOT_MINUTES) * SLOT_MINUTES;
    let start = new Date(dayStart.getTime() + minutes * MINUTE);
    if (start < now) start = new Date(Math.ceil(now.getTime() / (15 * MINUTE)) * 15 * MINUTE);
    const end = new Date(start.getTime() + 2 * HOUR);
    open({ kind: "book", car: lane.carId, start: start.toISOString(), end: end.toISOString() });
  };

  return (
    <div className="flex overflow-hidden rounded-3xl border border-border-button-default bg-background-primary-default shadow-card">
      {/* Row names stay put while the hours scroll. */}
      <div className="w-24 shrink-0 border-e border-separator-border">
        <div className="h-8 border-b border-separator-border" />
        {lanes.map((lane) => (
          <div key={lane.id} className="flex h-14 items-center gap-1.5 border-b border-separator-border px-2 last:border-b-0">
            {lane.label}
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

          {lanes.map((lane) => (
            <div
              key={lane.id}
              className={cx("relative h-14 border-b border-separator-border last:border-b-0", lane.canBook ? "cursor-pointer" : "cursor-default")}
              onClick={(e) => bookFromClick(lane, e)}
            >
              {Array.from({ length: 23 }, (_, h) => (
                <span
                  key={h}
                  aria-hidden
                  className="absolute inset-y-0 border-s border-separator-border"
                  style={{ insetInlineStart: (h + 1) * HOUR_WIDTH }}
                />
              ))}
              {/* Only this day's bookings: the list covers the whole week, and a booking on another
                  day would clamp to a negative width and show as a sliver at the day's edge. */}
              {bookings.filter((b) => lane.has(b) && overlaps(b, dayStart, dayEnd)).map((b) => {
                const start = startOf(b) < dayStart ? dayStart : startOf(b);
                const end = endOf(b) > dayEnd ? dayEnd : endOf(b);
                const person = people.get(b.user_id);
                const car = carById.get(b.car_id);
                // By car the block names the person; by person it names the car.
                const title = by === "car" ? person?.name : car?.name;
                const times = `${stamp(startOf(b))}–${stamp(endOf(b))}`;
                return (
                  <button
                    key={b.id}
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      open({ kind: "booking", id: b.id });
                    }}
                    aria-label={t("schedule.blockLabel", {
                      name: person?.name ?? "",
                      car: car?.name ?? "",
                      time: times,
                    })}
                    title={`${title ?? ""} ${ltr(times)}`}
                    className={cx(
                      // overflow-clip (not hidden) so the label inside can stick to the visible edge.
                      "absolute inset-y-1.5 flex items-center overflow-clip rounded-lg border-s-4 px-1.5 text-start outline-none",
                      "focus-visible:ring-2 focus-visible:ring-border-focus-ring",
                      colorClasses(person?.color).soft,
                    )}
                    style={{ insetInlineStart: `${pct(start)}%`, width: `max(${pct(end) - pct(start)}%, 6px)` }}
                  >
                    {/* Sticky: when the block starts before the scrolled-to hour, who and when stay in view. */}
                    <span className="sticky start-2 flex min-w-0 items-center gap-1.5">
                      {by === "car" ? (
                        person ? <UserAvatar name={person.name} color={person.color} photo={person.avatarPath} emoji={person.emoji} size="xs" /> : null
                      ) : car ? (
                        <CarAvatar name={car.name} photo={car.avatar_path} emoji={car.emoji} color={car.emoji_color} size="sm" />
                      ) : null}
                      <span className="flex min-w-0 flex-col leading-none">
                        <span className="truncate text-caption-1-semibold text-text-primary">{title}</span>
                        {/* LTR box so a short block cuts the end ("16:34–18:…"), not the start, in Hebrew too. */}
                        <span dir="ltr" className="max-w-full self-start truncate text-caption-2-regular text-text-secondary tabular-nums">
                          {times}
                        </span>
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
