import { useState } from "react";
import { useTranslation } from "react-i18next";
import { Link } from "react-router";
import { RiArrowRightSLine } from "@remixicon/react";
import { addDays, isSameDay, startOfDay } from "date-fns";
import { Skeleton } from "@/components/base/skeleton/skeleton";
import { ChoiceChip } from "@/components/app/ChoiceChip";
import { Page } from "@/components/app/Page";
import { PageHeader } from "@/components/app/PageHeader";
import { Card, Section } from "@/components/app/Section";
import { useLang } from "@/i18n/useLang";
import { useNow } from "@/lib/useNow";
import { formatDay, formatLongDate, formatShortDate } from "@/lib/time";
import { getCarStatus, startOf } from "@/features/bookings/availability";
import { BookingRow } from "@/features/bookings/BookingRow";
import { useBookingsInRange } from "@/features/bookings/queries";
import { useCars } from "@/features/cars/queries";
import { useMe } from "@/features/groups/CurrentGroup";
import { GroupSwitcher } from "@/features/groups/GroupSwitcher";
import { useProfileMap } from "@/features/people/queries";
import { DayTimeline } from "@/features/schedule/DayTimeline";
import { carLanes } from "@/features/schedule/lanes";
import { CarRow } from "./CarRow";
import { NoCars } from "./NoCars";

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
    <Page width="wide">
      <PageHeader
        title={t("now.greeting", { name: me.name })}
        subtitle={
          <>
            {/* Desktop shows the switcher in the sidebar. */}
            <GroupSwitcher className="lg:hidden" />
            <span>{formatLongDate(now, locale)}</span>
          </>
        }
      />

      <div className="flex flex-col gap-6">
        {/* Phones: one column. Desktop: cars and your next booking side by side, the week below at full width. */}
        {/* minmax(0, …): grid columns otherwise refuse to shrink below their text, and long status lines push the page sideways. */}
        <div className="grid grid-cols-[minmax(0,1fr)] gap-6 lg:grid-cols-[minmax(0,3fr)_minmax(0,2fr)] lg:items-start">
          <Section title={t("now.cars")} bare>
            {isLoading ? (
              <Skeleton className="h-56 rounded-3xl" />
            ) : cars?.length ? (
              <Card>
                <ul className="flex flex-col divide-y divide-separator-border">
                  {cars.map((car) => (
                    <CarRow key={car.id} car={car} status={getCarStatus(car.id, bookings, now)} people={people} meId={me.id} now={now} />
                  ))}
                </ul>
              </Card>
            ) : (
              <NoCars isAdmin={me.role === "admin"} />
            )}
          </Section>

          {/* On phones the empty state is skipped: the car list already says everything. */}
          <Section title={t("now.myNext")} bare className={myNext ? undefined : "hidden lg:flex"}>
            <Card className="p-2">
              {myNext ? (
                <BookingRow booking={myNext} car={carById.get(myNext.car_id)} now={now} />
              ) : (
                <p className="p-2 text-body-regular text-text-secondary">{t("now.noNext")}</p>
              )}
            </Card>
          </Section>
        </div>

        {cars?.length ? (
          <Section
            title={t("now.thisWeek")}
            bare
            action={
              <Link
                to="/schedule?view=list"
                className="tap inline-flex items-center gap-1 rounded-lg px-1 text-body-medium text-text-accent outline-none hover:underline focus-visible:ring-2 focus-visible:ring-border-focus-ring"
              >
                {t("now.seeAll")}
                <RiArrowRightSLine className="size-5 rtl:-scale-x-100" aria-hidden />
              </Link>
            }
          >
            <div className="-mx-4 flex gap-2 overflow-x-auto px-4 pb-1" role="group" aria-label={t("now.thisWeek")}>
              {days.map((d, i) => (
                <ChoiceChip key={d.getTime()} active={isSameDay(d, day)} onClick={() => setDay(d)}>
                  {i < 2 ? formatDay(d, locale, dayLabels, now) : formatShortDate(d, locale)}
                </ChoiceChip>
              ))}
            </div>
            <DayTimeline day={day} lanes={carLanes(cars)} cars={cars} bookings={bookings} people={people} now={now} />
          </Section>
        ) : null}
      </div>
    </Page>
  );
}
