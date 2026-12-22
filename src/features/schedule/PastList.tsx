import { useState } from "react";
import { useTranslation } from "react-i18next";
import { addDays, startOfDay } from "date-fns";
import { Button } from "@/components/base/buttons/button";
import { Card } from "@/components/app/Section";
import { useLang } from "@/i18n/useLang";
import { formatDay, formatShortDate, HOUR } from "@/lib/time";
import { useNow } from "@/lib/useNow";
import { endOf } from "@/features/bookings/availability";
import { usePastBookings } from "@/features/bookings/queries";
import { useCars } from "@/features/cars/queries";
import { useMe } from "@/features/groups/CurrentGroup";
import { useProfileMap } from "@/features/people/queries";
import { groupByDay } from "./agendaDays";
import { AgendaRow } from "./AgendaRow";

const PAGE_DAYS = 30;

/**
 * Schedule → List → Past: bookings that have ended, most recent day first, the last
 * 30 days at a time ("Show earlier" adds 30). Same rows as the upcoming list; there is
 * nothing to book here, so day headers have no "Book" button.
 */
export function PastList({ person }: { person: string | null }) {
  const { t } = useTranslation();
  const { locale, dayLabels } = useLang();
  const now = useNow();
  const me = useMe();
  const people = useProfileMap();
  const { data: cars = [] } = useCars();
  const carById = new Map(cars.map((c) => [c.id, c]));
  const [days, setDays] = useState(PAGE_DAYS);
  const tomorrow = addDays(startOfDay(now), 1);
  const from = addDays(tomorrow, -days);
  const { data: all = [], isFetching } = usePastBookings(from, tomorrow);

  // Finished only (in-progress ones are in the upcoming list); like there, only the group's current cars.
  const bookings = all.filter((b) => endOf(b) <= now && (!person || b.user_id === person) && carById.has(b.car_id));
  const byDay = groupByDay(bookings, from, tomorrow).reverse();

  return (
    <div className="flex w-full max-w-3xl flex-col gap-5">
      {byDay.length ? null : (
        <Card className="text-center text-body-regular text-text-secondary">{t("schedule.nothingPast", { count: days })}</Card>
      )}

      {byDay.map(([day, items]) => (
        <section key={day.getTime()} className="flex flex-col gap-2" aria-label={formatShortDate(day, locale)}>
          <div className="sticky top-0 z-10 -mx-1 flex min-h-11 items-center gap-2 bg-background-secondary-default px-2 py-1">
            <h2 className="text-headline-semibold text-text-primary">
              {formatDay(day, locale, dayLabels, now)}
              {startOfDay(now).getTime() - day.getTime() >= 2 * 24 * HOUR ? null : (
                <span className="ms-2 text-body-regular text-text-tertiary">{formatShortDate(day, locale)}</span>
              )}
            </h2>
          </div>
          <Card className="flex flex-col p-2">
            {items.map((b) => (
              <AgendaRow key={b.id} booking={b} car={carById.get(b.car_id)} person={people.get(b.user_id)} meId={me.id} day={day} now={now} />
            ))}
          </Card>
        </section>
      ))}

      <Button className="tap self-center" variant="secondary" disabled={isFetching} onClick={() => setDays((d) => d + PAGE_DAYS)}>
        {t("schedule.showEarlier", { date: formatShortDate(addDays(from, -PAGE_DAYS), locale) })}
      </Button>
    </div>
  );
}
