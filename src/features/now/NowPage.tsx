import { useTranslation } from "react-i18next";
import { addDays, startOfDay } from "date-fns";
import { Skeleton } from "@/components/base/skeleton/skeleton";
import { PageHeader } from "@/components/app/PageHeader";
import { Card, Section } from "@/components/app/Section";
import { useLang } from "@/i18n/useLang";
import { useNow } from "@/lib/useNow";
import { formatLongDate } from "@/lib/time";
import { getCarStatus, startOf } from "@/features/bookings/availability";
import { BookingRow } from "@/features/bookings/BookingRow";
import { useBookingsInRange } from "@/features/bookings/queries";
import { useCars } from "@/features/cars/queries";
import { useMe } from "@/features/people/CurrentUser";
import { useProfileMap } from "@/features/people/queries";
import { DayTimeline } from "@/features/schedule/DayTimeline";
import { CarCard } from "./CarCard";

export function NowPage() {
  const { t } = useTranslation();
  const { locale } = useLang();
  const me = useMe();
  const now = useNow();
  const people = useProfileMap();
  const { data: cars, isLoading } = useCars();

  // Today through a week ahead: enough to know each car's next booking.
  const today = startOfDay(now);
  const { data: bookings = [] } = useBookingsInRange(today, addDays(today, 8));

  // In-progress bookings already show on their car card.
  const myNext = bookings.find((b) => b.user_id === me.id && startOf(b) > now);
  const carById = new Map((cars ?? []).map((c) => [c.id, c]));

  return (
    <>
      <PageHeader title={t("now.greeting", { name: me.name })} />
      <p className="-mt-2 mb-4 px-0.5 text-body-regular text-text-secondary">{formatLongDate(now, locale)}</p>

      <div className="flex flex-col gap-6">
        {isLoading ? (
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {[0, 1, 2].map((i) => (
              <Skeleton key={i} className="h-44 rounded-3xl" />
            ))}
          </div>
        ) : cars?.length ? (
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {cars.map((car) => (
              <CarCard key={car.id} car={car} status={getCarStatus(car.id, bookings, now)} people={people} meId={me.id} now={now} />
            ))}
          </div>
        ) : (
          <Card className="text-center text-body-regular text-text-secondary">{t("now.noCars")}</Card>
        )}

        {myNext ? (
          <Section title={t("now.myNext")} bare>
            <Card className="p-2">
              <BookingRow booking={myNext} car={carById.get(myNext.car_id)} now={now} />
            </Card>
          </Section>
        ) : null}

        {cars?.length ? (
          <Section title={t("now.todayTimeline")} bare>
            <DayTimeline day={now} cars={cars} bookings={bookings} people={people} now={now} />
          </Section>
        ) : null}
      </div>
    </>
  );
}
