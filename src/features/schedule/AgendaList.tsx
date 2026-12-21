import { useState } from "react";
import { useTranslation } from "react-i18next";
import { RiAddLine, RiRepeatLine } from "@remixicon/react";
import { addDays, startOfDay } from "date-fns";
import { Button } from "@/components/base/buttons/button";
import { CarAvatar } from "@/components/app/CarAvatar";
import { Card } from "@/components/app/Section";
import { UserAvatar } from "@/components/app/UserAvatar";
import { useLang } from "@/i18n/useLang";
import type { Booking, Car, Profile, Series } from "@/lib/supabase";
import { ceilToStep, formatDay, formatShortDate, HOUR } from "@/lib/time";
import { useNow } from "@/lib/useNow";
import { endOf, startOf } from "@/features/bookings/availability";
import { useSeriesList, useUpcomingBookings } from "@/features/bookings/queries";
import { useSeriesSummary } from "@/features/bookings/SeriesSummary";
import { useSheet } from "@/features/bookings/sheets";
import { useCars } from "@/features/cars/queries";
import { useMe } from "@/features/groups/CurrentGroup";
import { useProfileMap } from "@/features/people/queries";
import { AgendaRow } from "./AgendaRow";

const PAGE_DAYS = 30;

/**
 * Schedule → List: everything booked in the group from today on, by day, so you can see
 * what's taken before booking your own. Days with no bookings are left out (every car is
 * free then). Repeating bookings are summarized once at the top; their days are listed
 * only for the coming week. 30 days at a time, "Show more" adds 30.
 */
export function AgendaList({ person }: { person: string | null }) {
  const { t } = useTranslation();
  const { locale, dayLabels } = useLang();
  const now = useNow();
  const me = useMe();
  const people = useProfileMap();
  const { open } = useSheet();
  const { data: cars = [] } = useCars();
  const carById = new Map(cars.map((c) => [c.id, c]));
  const [days, setDays] = useState(PAGE_DAYS);
  const today = startOfDay(now);
  const until = addDays(today, days);
  const { data: all = [], isFetching } = useUpcomingBookings(today, until);
  const { data: allSeries = [] } = useSeriesList();

  // Only what's still ahead or in progress: a car returned this morning doesn't matter for planning.
  const bookings = all.filter((b) => endOf(b) > now && (!person || b.user_id === person) && carById.has(b.car_id));
  const series = allSeries.filter(
    (s) => (!person || s.user_id === person) && carById.has(s.car_id) && new Date(`${s.ends_on}T23:59`) > now,
  );
  const byDay = groupByDay(bookings, today, until);

  // Booking from a day: 08:00 that day, or the next free quarter hour today.
  const bookOn = (day: Date) => {
    let start = new Date(day.getTime() + 8 * HOUR);
    if (start < now) start = ceilToStep(now);
    open({ kind: "book", start: start.toISOString(), end: new Date(start.getTime() + 2 * HOUR).toISOString() });
  };

  return (
    // A list reads best at list width, even on the wide Schedule page (guidelines.md → Layout).
    <div className="flex w-full max-w-3xl flex-col gap-5">
      {series.length ? (
        <section className="flex flex-col gap-2" aria-labelledby="agenda-repeating">
          <h2 id="agenda-repeating" className="px-1 text-body-medium text-text-secondary">
            {t("my.repeating")}
          </h2>
          <Card className="flex flex-col p-2">
            {series.map((s) => (
              <SeriesLine key={s.id} series={s} car={carById.get(s.car_id)} person={people.get(s.user_id)} meId={me.id} />
            ))}
          </Card>
        </section>
      ) : null}

      {byDay.length ? (
        <p className="px-1 text-body-2-regular text-text-tertiary">{t("schedule.listHint")}</p>
      ) : (
        <Card className="text-center text-body-regular text-text-secondary">{t("schedule.nothingAhead", { count: days })}</Card>
      )}

      {byDay.map(([day, items]) => (
        <section key={day.getTime()} className="flex flex-col gap-2" aria-label={formatShortDate(day, locale)}>
          {/* Stays at the top while its day scrolls by, so you always know which day you're reading. */}
          <div className="sticky top-0 z-10 -mx-1 flex min-h-11 items-center justify-between gap-2 bg-background-secondary-default px-2 py-1">
            <h2 className="text-headline-semibold text-text-primary">
              {formatDay(day, locale, dayLabels, now)}
              {day.getTime() - today.getTime() >= 2 * 24 * HOUR ? null : (
                <span className="ms-2 text-body-regular text-text-tertiary">{formatShortDate(day, locale)}</span>
              )}
            </h2>
            <Button className="tap" variant="secondary" size="small" leadingIcon={RiAddLine} onClick={() => bookOn(day)}>
              {t("now.book")}
            </Button>
          </div>
          <Card className="flex flex-col p-2">
            {items.map((b) => (
              <AgendaRow key={b.id} booking={b} car={carById.get(b.car_id)} person={people.get(b.user_id)} meId={me.id} day={day} now={now} />
            ))}
          </Card>
        </section>
      ))}

      <Button className="tap self-center" variant="secondary" disabled={isFetching} onClick={() => setDays((d) => d + PAGE_DAYS)}>
        {t("schedule.showMore", { date: formatShortDate(addDays(until, PAGE_DAYS - 1), locale) })}
      </Button>
    </div>
  );
}

/**
 * Each booking is listed under every day it covers, from today until the end of the loaded
 * range, so a Sunday–Thursday booking shows on all five days. A booking that ends exactly
 * at midnight doesn't appear on the next day.
 */
function groupByDay(bookings: Booking[], today: Date, until: Date): [Date, Booking[]][] {
  const map = new Map<number, Booking[]>();
  for (const b of bookings) {
    const end = endOf(b);
    for (let day = startOfDay(startOf(b) < today ? today : startOf(b)); day < end && day < until; day = addDays(day, 1)) {
      map.set(day.getTime(), [...(map.get(day.getTime()) ?? []), b]);
    }
  }
  return [...map.entries()]
    .sort(([a], [b]) => a - b)
    .map(([d, items]) => [new Date(d), items.sort((x, y) => startOf(x).getTime() - startOf(y).getTime())]);
}

function SeriesLine({ series, car, person, meId }: { series: Series; car?: Car; person?: Profile; meId: string }) {
  const { t } = useTranslation();
  const { days, hours, until } = useSeriesSummary()(series);
  return (
    <div className="flex items-center gap-3 p-2">
      <CarAvatar name={car?.name ?? ""} photo={car?.avatar_path} emoji={car?.emoji} color={car?.emoji_color} />
      <div className="flex min-w-0 flex-1 flex-col gap-0.5">
        <span className="flex items-center gap-1 truncate text-body-medium text-text-primary">
          {car?.name}
          <RiRepeatLine className="size-4 shrink-0 text-foreground-icon-tertiary" aria-hidden />
        </span>
        <span className="flex min-w-0 items-center gap-1.5 text-body-regular text-text-secondary">
          {person ? <UserAvatar name={person.name} color={person.color} photo={person.avatarPath} emoji={person.emoji} size="xs" /> : null}
          <span className="truncate">
            {person?.id === meId ? t("common.you") : person?.name}, {days}, <bdi dir="ltr">{hours}</bdi>
          </span>
        </span>
        <span className="text-body-2-regular text-text-tertiary">{until}</span>
      </div>
    </div>
  );
}
