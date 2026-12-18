import { useState } from "react";
import { useTranslation } from "react-i18next";
import { addDays, isSameDay, startOfDay } from "date-fns";
import { Skeleton } from "@/components/base/skeleton/skeleton";
import { ChoiceChip } from "@/components/app/ChoiceChip";
import { PageHeader } from "@/components/app/PageHeader";
import { Card, Section } from "@/components/app/Section";
import { useLang } from "@/i18n/useLang";
import { useNow } from "@/lib/useNow";
import { formatDay, formatLongDate, formatWeekdayShort } from "@/lib/time";
import { getCarStatus, startOf } from "@/features/bookings/availability";
import { BookingRow } from "@/features/bookings/BookingRow";
import { useBookingsInRange } from "@/features/bookings/queries";
import { useCars } from "@/features/cars/queries";
import { useMe } from "@/features/people/CurrentUser";
import { useProfileMap } from "@/features/people/queries";
import { DayTimeline } from "@/features/schedule/DayTimeline";
import { CarRow } from "./CarRow";

const DAYS_AHEAD = 7;

/**
 * Home: who has which car right now, your next booking, and a day-by-day
 * timeline for the coming week (pick a day to see it, tap a gap to book).
 */
export function NowPage() {
  const { t } = useTranslation();
  const { locale, dayLabels } = useLang();
  const me = useMe();
  const now = useNow();
  const people = useProfileMap();
  const { data: cars, isLoading } = useCars();
  const today = startOfDay(now);
  const [day, setDay] = useState(today);
  const { data: bookings = [] } = useBookingsInRange(today, addDays(today, DAYS_AHEAD + 1));

  // In-progress bookings already show on their car row.
  const myNext = bookings.find((b) => b.user_id === me.id && startOf(b) > now);
  const carById = new Map((cars ?? []).map((c) => [c.id, c]));
  const days = Array.from({ length: DAYS_AHEAD }, (_, i) => addDays(today, i));

  return (
    <>
      <PageHeader title={t("now.greeting", { name: me.name })} />
      <p className="-mt-2 mb-5 px-0.5 text-body-regular text-text-secondary">{formatLongDate(now, locale)}</p>

      <div className="flex flex-col gap-6">
        {isLoading ? (
          <Skeleton className="h-56 rounded-3xl" />
        ) : cars?.length ? (
          // Capped on desktop so each car's button stays next to its name.
          <Card className="lg:max-w-2xl">
            <ul className="flex flex-col divide-y divide-separator-border">
              {cars.map((car) => (
                <CarRow key={car.id} car={car} status={getCarStatus(car.id, bookings, now)} people={people} meId={me.id} now={now} />
              ))}
            </ul>
          </Card>
        ) : (
          <Card className="text-center text-body-regular text-text-secondary">{t("now.noCars")}</Card>
        )}

        {myNext ? (
          <Section title={t("now.myNext")} bare>
            <Card className="p-2 lg:max-w-2xl">
              <BookingRow booking={myNext} car={carById.get(myNext.car_id)} now={now} />
            </Card>
          </Section>
        ) : null}

        {cars?.length ? (
          <Section title={t("now.thisWeek")} bare>
            <div className="-mx-4 flex gap-2 overflow-x-auto px-4 pb-1" role="group" aria-label={t("now.thisWeek")}>
              {days.map((d, i) => (
                <ChoiceChip key={d.getTime()} active={isSameDay(d, day)} onClick={() => setDay(d)}>
                  {i < 2 ? formatDay(d, locale, dayLabels, now) : formatWeekdayShort(d, locale)}
                </ChoiceChip>
              ))}
            </div>
            <DayTimeline day={day} cars={cars} bookings={bookings} people={people} now={now} />
          </Section>
        ) : null}
      </div>
    </>
  );
}
